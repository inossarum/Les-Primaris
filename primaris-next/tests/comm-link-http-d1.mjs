/** Synthetic local HTTP + signed claims + Cloudflare D1 runtime; no real Access account. */
import assert from "node:assert/strict";
import {SignJWT,generateKeyPair} from "jose";
import {makeFixture} from "./comm-link-d1.mjs";
import {createHttpHandler} from "../server/http-auth.mjs";
const {mf,db}=await makeFixture();
try{
 const {privateKey,publicKey}=await generateKeyPair("RS256");
 const origin="https://primaris-test.invalid",issuer="https://primaris-test.cloudflareaccess.com",audience="6".repeat(64);
 const token=(id,aud=audience)=>new SignJWT({email:id+"@example.invalid",type:"app"}).setProtectedHeader({alg:"RS256"}).setIssuer(issuer).setAudience(aud).setSubject(id).setIssuedAt().setExpirationTime("10m").sign(privateKey);
 const [a,b,c,wrong]=await Promise.all([token("qa-a"),token("qa-b"),token("qa-c"),token("qa-a","7".repeat(64))]);
 const handler=createHttpHandler({enabled:true,db,issuer,audience,origin,resolveKey:async()=>publicKey});
 const call=async(who,path,body,from=origin)=>{
  const r=await handler(new Request(origin+path,{method:body?"PUT":"GET",headers:{...(who?{"cf-access-jwt-assertion":who}:{}),...(body?{origin:from,"Content-Type":"application/json"}:{})},...(body?{body:JSON.stringify(body)}:{})}));
  assert.equal(r.headers.get("cache-control"),"no-store");
  return {status:r.status,body:await r.json()};
 };
 const root="/api/communication",lounge="/api/lounge";
 const peer=async(who,name)=>(await call(who,root+"/contacts")).body.items.find(x=>x.callsign===name).id;
 const toB=await peer(a,"Boréal"),toA=await peer(b,"Aquila");
 const first=await call(a,root+"/send",{to:toB,body:"Message fictif A → B"});assert.equal(first.status,201);
 const back=await call(b,root+"/send",{to:toA,body:"Message fictif B → A"});assert.equal(back.status,201);
 const inbox=await call(b,root);
 assert.equal(inbox.body.unread,1);
 const that=await call(b,root+"/thread",{peer:toA,before:null});
 assert.ok(that.body.items.some(m=>m.id===first.body.id));
 assert.ok((await call(a,root+"/thread",{peer:toB,before:null})).body.items.some(m=>m.id===back.body.id));
 assert.deepEqual((await call(c,root+"/thread",{peer:toA,before:null})).body.items,[]);
 assert.equal((await call(c,root+"/remove",{id:first.body.id})).status,403);
 assert.equal((await call(b,root+"/remove",{id:first.body.id})).status,403);
 assert.equal((await call(a,root+"/remove",{id:first.body.id})).status,200);
 assert.equal((await call(b,root)).body.unread,0);
 assert.ok(!(await call(b,root+"/thread",{peer:toA,before:null})).body.items.some(m=>m.id===first.body.id));
 assert.equal((await call(a,lounge+"/send",{body:"Salon fictif en recette"})).status,201);
 assert.equal((await call(b,lounge)).body.items[0].body,"Salon fictif en recette");
 assert.equal((await call(wrong,root)).status,401);
 assert.equal((await call(null,root)).status,401);
 assert.equal((await call(a,root+"/send",{to:toB,body:"Hors origine"},"https://outside.invalid")).status,403);
 await db.prepare("UPDATE members SET status='suspended' WHERE subject=?").bind("qa-b").run();
 assert.equal((await call(b,root)).status,403);
 assert.equal((await call(b,lounge)).status,403);
 console.log("HTTP signé + D1 local : MP aller-retour, non-lus, isolement, retrait, salon et révocation validés.");
}finally{await mf.dispose();}
