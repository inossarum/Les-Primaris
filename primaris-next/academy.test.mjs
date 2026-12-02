import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {createMemberService} from "./server/member-service.mjs";
const origin="https://example.invalid";
function setup(){const db=new DatabaseSync(":memory:");for(const name of ["0001_members","0003_operations","0004_crews","0005_academy"])db.exec(readFileSync(new URL("./server/migrations/"+name+".sql",import.meta.url),"utf8"));db.exec("INSERT INTO members(subject,role,status,callsign) VALUES ('owner','administrator','active','Commandement'),('a','member','active','Aquila'),('b','member','active','Boreal'),('c','candidate','pending','Candidat'),('s','member','suspended','Suspendu')");
const binding={prepare(sql){return {bind(...args){const s=db.prepare(sql);return {first:async()=>s.get(...args)??null,all:async()=>({results:s.all(...args)}),run:async()=>({meta:{changes:Number(s.run(...args).changes)}})}}}}};
const call=(path,body,subject="owner",method="PUT",from=origin)=>createMemberService({db:binding,origin,verifyIdentity:async()=>subject?{subject}:null})({path,body,method,origin:from});
const input={title:"Expédition",sector:"Civil",kind:"Formation",location:"Stanton",description:"Cartographie RP",startsAt:Math.floor(Date.now()/1000)+3600,capacity:4};
const create=async()=>{const r=await call("/api/operations/create",input);assert.equal(r.status,201);return r.body.id;};
const join=(id,subject="a")=>call("/api/operations/join",{id},subject);
const list=(subject="a")=>call("/api/operations",null,subject,"GET");
return {db,call,input,create,join,list};}
const check=(name,fn)=>test(name,async()=>{const s=setup();try{await fn(s);}finally{s.db.close();}});
const configure=(s,id,subject="owner",patch={})=>s.call("/api/academy/configure",{id,instructor:"b",qualification:"Navigation RP",...patch},subject);
const assess=(s,id,subject="b",patch={})=>s.call("/api/academy/assess",{id,target:"a",result:"passed",...patch},subject);
const award=(s,id,subject="owner")=>s.call("/api/academy/award",{id,target:"a"},subject);
const history=(s,subject="a")=>s.call("/api/academy",null,subject,"GET");
function finish(s,id){s.db.prepare("UPDATE operations SET starts_at=?,status='closed' WHERE id=?").run(Math.floor(Date.now()/1000)-10,id);}
async function attended(s,id){finish(s,id);assert.equal((await s.call("/api/operations/attendance",{id,target:"a",attendance:"present",revision:0})).status,200);}
check("admin designates active instructor for training",async s=>{const id=await s.create();assert.equal((await configure(s,id)).status,201);const r=await history(s,"b");assert.equal(r.status,200);assert.equal(r.body.sessions[0].qualification,"Navigation RP");assert.equal(r.body.sessions[0].instructor,true);});
check("nonadmin and inactive instructor rejected",async s=>{const id=await s.create();assert.equal((await configure(s,id,"a")).status,403);assert.equal((await configure(s,id,"owner",{instructor:"s"})).status,409);});
check("nontraining operation cannot be configured",async s=>{const id=await s.create();s.db.prepare("UPDATE operations SET kind='Exploration' WHERE id=?").run(id);assert.equal((await configure(s,id)).status,409);});
check("no assessment before confirmed attendance",async s=>{const id=await s.create();await s.join(id);await configure(s,id);assert.equal((await assess(s,id)).status,409);finish(s,id);assert.equal((await assess(s,id)).status,409);});
check("only designated instructor may assess others",async s=>{const id=await s.create();await s.join(id);await configure(s,id);await attended(s,id);assert.equal((await assess(s,id,"a")).status,403);assert.equal((await assess(s,id)).status,201);assert.equal((await assess(s,id)).status,409);});
check("instructor cannot award qualification",async s=>{const id=await s.create();await s.join(id);await configure(s,id);await attended(s,id);await assess(s,id);assert.equal((await award(s,id,"b")).status,403);});
check("award requires completed session and passed assessment",async s=>{const id=await s.create();await s.join(id);await configure(s,id);await attended(s,id);await assess(s,id);assert.equal((await award(s,id)).status,409);assert.equal((await s.call("/api/operations/status",{id,status:"completed",revision:0})).status,200);assert.equal((await award(s,id)).status,200);assert.equal((await award(s,id)).status,409);const r=await history(s);assert.equal(r.body.qualifications[0].qualification,"Navigation RP");assert.equal(r.body.qualifications[0].status,"awarded");assert.deepEqual((await history(s,"b")).body.qualifications,[]);});
check("failed assessment cannot yield a diploma",async s=>{const id=await s.create();await s.join(id);await configure(s,id);await attended(s,id);assert.equal((await assess(s,id,"b",{result:"failed"})).status,201);await s.call("/api/operations/status",{id,status:"completed",revision:0});assert.equal((await award(s,id)).status,409);});
check("revocation is explicit and retained in history",async s=>{const id=await s.create();await s.join(id);await configure(s,id);await attended(s,id);await assess(s,id);await s.call("/api/operations/status",{id,status:"completed",revision:0});await award(s,id);assert.equal((await s.call("/api/academy/revoke",{id,target:"a"},"a")).status,403);assert.equal((await s.call("/api/academy/revoke",{id,target:"a"})).status,200);assert.equal((await history(s)).body.qualifications[0].status,"revoked");assert.equal((await award(s,id)).status,409);});
check("candidate, suspended and anonymous denied",async s=>{for(const who of ["c","s",null])assert.equal((await history(s,who)).status,who?403:401);});
