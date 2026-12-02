// R25: signed identity -> HTTP boundary -> real isolated SQLite.
// Synthetic identities only; never invokes Access, D1 remote or a live account.
import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {generateKeyPair,SignJWT,exportJWK,createLocalJWKSet} from "jose";
import {createHttpHandler} from "./server/http-auth.mjs";
const issuer="https://test.cloudflareaccess.com",audience="c".repeat(64),origin="https://example.invalid";
const {privateKey,publicKey}=await generateKeyPair("RS256");
const jwk=await exportJWK(publicKey);jwk.kid="r25";jwk.alg="RS256";
const resolveKey=createLocalJWKSet({keys:[jwk]});
async function signed(subject,email=subject+"@example.invalid"){
 const now=Math.floor(Date.now()/1000);
 return new SignJWT({iss:issuer,aud:[audience],sub:subject,email,type:"app",iat:now,nbf:now-1,exp:now+120}).setProtectedHeader({alg:"RS256",kid:"r25"}).sign(privateKey);
}
function setup(){
 const db=new DatabaseSync(":memory:");
 for(const name of ["0001_members","0002_invitations","0003_operations","0004_crews","0005_academy","0006_community","0007_communication"])db.exec(readFileSync(new URL("./server/migrations/"+name+".sql",import.meta.url),"utf8"));
 db.exec("INSERT INTO members(subject,role,status,callsign,bio) VALUES ('owner','administrator','active','Commandement','owner private'),('a','member','active','Aquila','a private'),('b','member','active','Boreal','b private'),('s','member','suspended','Suspendu','s private')");
 const binding={prepare(sql){return {bind(...args){const s=db.prepare(sql);return {first:async()=>s.get(...args)??null,all:async()=>({results:s.all(...args)}),run:async()=>({meta:{changes:Number(s.run(...args).changes)}})}}}},async batch(stmts){db.exec("BEGIN");try{const results=[];for(const stmt of stmts)results.push(await stmt.run());db.exec("COMMIT");return results;}catch(e){db.exec("ROLLBACK");throw e;}}};
 const handler=createHttpHandler({enabled:true,issuer,audience,origin,resolveKey,db:binding});
 async function call(subject,path,body,options={}){
  const method=body===undefined?"GET":"PUT",headers=new Headers();
  if(subject)headers.set("cf-access-jwt-assertion",await signed(subject,options.email));
  if(method==="PUT"){headers.set("origin",options.origin||origin);headers.set("content-type","application/json");}
  if(options.spoof)headers.set("cf-access-authenticated-user-email",options.spoof);
  const r=await handler(new Request(origin+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body)}));
  assert.equal(r.headers.get("cache-control"),"no-store");
  return {status:r.status,body:await r.json()};
 }
 return {db,call};
}
const check=(name,fn)=>test(name,async()=>{const s=setup();try{await fn(s);}finally{s.db.close();}});
check("signed subjects isolate profiles; spoofed email header grants no privilege",async({call})=>{
 assert.equal((await call(null,"/api/me")).status,401);
 assert.equal((await call("s","/api/me")).status,403);
 assert.equal((await call("unknown","/api/me")).status,403);
 assert.equal((await call("a","/api/admin/members",undefined,{spoof:"owner@example.invalid"})).status,403);
 assert.equal((await call("a","/api/me")).body.bio,"a private");
 assert.equal((await call("b","/api/me")).body.bio,"b private");
 assert.equal((await call("owner","/api/admin/members")).status,200);
});
check("recruitment binds signed email, one-time redemption, candidate privilege denial and admin promotion",async({call,db})=>{
 assert.equal((await call("a","/api/admin/invitations",{email:"new@example.invalid"})).status,403);
 const invite=await call("owner","/api/admin/invitations",{email:"new@example.invalid"});assert.equal(invite.status,201);
 assert.equal((await call("intruder","/api/recruitment",{code:invite.body.code},{spoof:"new@example.invalid"})).status,403);
 assert.equal((await call("new","/api/recruitment",{code:invite.body.code})).status,201);
 assert.equal((await call("other","/api/recruitment",{code:invite.body.code},{email:"new@example.invalid"})).status,403);
 assert.equal((await call("new","/api/communication")).status,403);
 assert.equal((await call("new","/api/admin/members")).status,403);
 const candidate=db.prepare("SELECT role,status FROM members WHERE subject='new'").get();assert.equal(candidate.role,"candidate");assert.equal(candidate.status,"pending");
 const promote=await call("owner","/api/admin/members",{target:"new",role:"member",status:"active",assignedDepartment:"aerospatialDepartment",rankId:"capitaine",revision:0});
 assert.equal(promote.status,200);
 assert.equal((await call("new","/api/communication")).status,200);
 assert.equal((await call("new","/api/admin/members")).status,403);
});
check("private message stays between two signed identities; admin cannot read or acknowledge",async({call,db})=>{
 const contacts=await call("a","/api/communication/contacts");assert.equal(contacts.status,200);
 const target=contacts.body.items.find(x=>x.callsign==="Boreal");assert.ok(target);
 assert.equal((await call("a","/api/communication/send",{to:target.id,body:"test",sender:"owner"})).status,400);
 const msg=await call("a","/api/communication/send",{to:target.id,body:"R25 synthetic"});assert.equal(msg.status,201);
 assert.equal((await call("b","/api/communication")).body.items[0].id,msg.body.id);
 assert.deepEqual((await call("owner","/api/communication")).body.items,[]);
 assert.equal((await call("owner","/api/communication/read",{id:msg.body.id})).status,403);
 assert.equal((await call("b","/api/communication/read",{id:msg.body.id})).status,200);
 db.exec("UPDATE members SET status='suspended' WHERE subject='b'");
 assert.equal((await call("b","/api/communication")).status,403);
});
check("operation registration uses signed subject and rejects cross-origin or impersonation",async({call,db})=>{
 const input={title:"Expedition",sector:"Civil",kind:"Exploration",location:"Stanton",description:"R25 synthetic",startsAt:Math.floor(Date.now()/1000)+3600,capacity:1};
 assert.equal((await call("a","/api/operations/create",input)).status,403);
 assert.equal((await call("owner","/api/operations/create",input,{origin:"https://other.invalid"})).status,403);
 const op=await call("owner","/api/operations/create",input);assert.equal(op.status,201);
 assert.equal((await call("a","/api/operations/join",{id:op.body.id,subject:"b"})).status,400);
 assert.equal((await call("a","/api/operations/join",{id:op.body.id})).status,200);
 assert.equal((await call("b","/api/operations/join",{id:op.body.id})).status,409);
 assert.equal((await call("b","/api/operations")).body.items[0].joined,false);
 assert.equal((await call("a","/api/operations/roster",{id:op.body.id})).status,403);
 assert.equal(db.prepare("SELECT count(*) n FROM operation_participants").get().n,1);
});
