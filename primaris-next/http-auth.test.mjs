import test from "node:test";
import assert from "node:assert/strict";
import {generateKeyPair,SignJWT,exportJWK,createLocalJWKSet} from "jose";
import {createAccessVerifier,createHttpHandler} from "./server/http-auth.mjs";
const issuer="https://test.cloudflareaccess.com",audience="a".repeat(64),origin="https://example.invalid";
const {privateKey,publicKey}=await generateKeyPair("RS256");
const jwk=await exportJWK(publicKey);jwk.kid="test";jwk.alg="RS256";
const resolveKey=createLocalJWKSet({keys:[jwk]});
const verify=createAccessVerifier({issuer,audience,resolveKey});
const now=Math.floor(Date.now()/1000);
async function token(overrides={},key=privateKey){return new SignJWT({iss:issuer,aud:[audience],sub:"member-a",email:"member@example.invalid",type:"app",iat:now,nbf:now-1,exp:now+120,...overrides}).setProtectedHeader({alg:"RS256",kid:"test"}).sign(key);}
const req=(path="/api/me",options={})=>new Request(origin+path,options);
test("valid signed human token accepted",async()=>assert.deepEqual(await verify(await token()),{subject:"member-a"}));
test("wrong audience denied",async()=>assert.equal(await verify(await token({aud:["b".repeat(64)]})),null));
test("wrong issuer denied",async()=>assert.equal(await verify(await token({iss:"https://other.cloudflareaccess.com"})),null));
test("expired token denied",async()=>assert.equal(await verify(await token({iat:now-120,nbf:now-120,exp:now-60})),null));
test("future token denied",async()=>assert.equal(await verify(await token({nbf:now+60})),null));
test("org token denied",async()=>assert.equal(await verify(await token({type:"org"})),null));
test("service identity denied",async()=>assert.equal(await verify(await token({sub:"",email:undefined,common_name:"service"})),null));
test("forged signature denied",async()=>{const {privateKey:k}=await generateKeyPair("RS256");assert.equal(await verify(await token({},k)),null);});
test("unsigned and malformed denied",async()=>{assert.equal(await verify("eyJhbGciOiJub25lIn0.e30."),null);assert.equal(await verify("broken"),null);});
test("missing token denied before DB",async()=>{const h=createHttpHandler({enabled:true,issuer,audience,origin,resolveKey,db:{prepare(){throw Error("must not query")}}});assert.equal((await h(req())).status,401);});
test("disabled service fail closed",async()=>assert.equal((await createHttpHandler({enabled:false})(req())).status,503));
test("preview origin rejected",async()=>{const h=createHttpHandler({enabled:true,issuer,audience,origin,resolveKey,db:{prepare(){throw Error("must not query")}}});assert.equal((await h(new Request("https://preview.example.invalid/api/me"))).status,403);});
test("wrong origin mutation denied before DB",async()=>{const h=createHttpHandler({enabled:true,issuer,audience,origin,resolveKey,db:{prepare(){throw Error("must not query")}}});assert.equal((await h(req("/api/me",{method:"PUT",headers:{origin:"https://other.invalid","content-type":"application/json"}}))).status,403);});
test("wrong media type denied",async()=>{const h=createHttpHandler({enabled:true,issuer,audience,origin,resolveKey,db:{prepare(){throw Error("must not query")}}});const r=await h(req("/api/me",{method:"PUT",headers:{origin,"content-type":"text/plain","cf-access-jwt-assertion":await token()},body:"{}"}));assert.equal(r.status,415);});
test("bounded body rejected",async()=>{const h=createHttpHandler({enabled:true,issuer,audience,origin,resolveKey,db:{prepare(){throw Error("must not query")}}});const r=await h(req("/api/me",{method:"PUT",headers:{origin,"content-type":"application/json","cf-access-jwt-assertion":await token()},body:JSON.stringify({bio:"x".repeat(9000)})}));assert.equal(r.status,413);});
test("malformed JSON denied",async()=>{const h=createHttpHandler({enabled:true,issuer,audience,origin,resolveKey,db:{prepare(){throw Error("must not query")}}});const r=await h(req("/api/me",{method:"PUT",headers:{origin,"content-type":"application/json","cf-access-jwt-assertion":await token()},body:"{"}));assert.equal(r.status,400);});
test("verified subject passed to service and no-store",async()=>{const db={prepare(sql){return {bind(id){assert.equal(id,"member-a");return {first:async()=>sql.includes("SELECT role,status")?{role:"member",status:"active"}:{callsign:"Aquila",role:"member",status:"active",revision:0}}}}}};const h=createHttpHandler({enabled:true,issuer,audience,origin,resolveKey,db});const r=await h(req("/api/me",{headers:{"cf-access-jwt-assertion":await token()}}));assert.equal(r.status,200);assert.equal(r.headers.get("cache-control"),"no-store");assert.equal((await r.json()).callsign,"Aquila");});
test("unregistered verified user denied",async()=>{const h=createHttpHandler({enabled:true,issuer,audience,origin,resolveKey,db:{prepare(){return {bind(){return {first:async()=>null}}}}}});assert.equal((await h(req("/api/me",{headers:{"cf-access-jwt-assertion":await token()}}))).status,403);});
test("unknown API path denied",async()=>{const h=createHttpHandler({enabled:true,issuer,audience,origin,resolveKey,db:{prepare(){throw Error("must not query")}}});assert.equal((await h(req("/api/unknown"))).status,404);});

test("ChatGPT link attribution preserves authenticated GET",async()=>{const db={prepare(sql){return {bind(id){assert.equal(id,"member-a");return {first:async()=>sql.includes("SELECT role,status")?{role:"administrator",status:"active"}:{role:"administrator",status:"active",revision:0}}}}}};const h=createHttpHandler({enabled:true,issuer,audience,origin,resolveKey,db});const r=await h(req("/api/me?utm_source=chatgpt.com",{headers:{"cf-access-jwt-assertion":await token()}}));assert.equal(r.status,200);assert.equal((await r.json()).role,"administrator");});
test("attributed GET without token remains denied",async()=>{const h=createHttpHandler({enabled:true,issuer,audience,origin,resolveKey,db:{prepare(){throw Error("must not query")}}});assert.equal((await h(req("/api/me?utm_source=chatgpt.com"))).status,401);});
test("arbitrary query, repeated attribution and mutation queries remain denied",async()=>{const h=createHttpHandler({enabled:true,issuer,audience,origin,resolveKey,db:{prepare(){throw Error("must not query")}}});for(const path of ["/api/me?role=administrator","/api/me?utm_source=chatgpt.com&subject=other","/api/me?utm_source=chatgpt.com&utm_source=chatgpt.com"])assert.equal((await h(req(path))).status,404);assert.equal((await h(req("/api/me?utm_source=chatgpt.com",{method:"PUT",headers:{origin}}))).status,404);});

test("admin route rejects anonymous request",async()=>{const h=createHttpHandler({enabled:true,issuer,audience,origin,resolveKey,db:{prepare(){throw Error("must not query")}}});assert.equal((await h(req("/api/admin/members"))).status,401);});
test("admin route refuses DELETE",async()=>{const h=createHttpHandler({enabled:true,issuer,audience,origin,resolveKey,db:{prepare(){throw Error("must not query")}}});assert.equal((await h(req("/api/admin/members",{method:"DELETE",headers:{origin}}))).status,405);});
test("signed ordinary member cannot list admin directory",async()=>{const h=createHttpHandler({enabled:true,issuer,audience,origin,resolveKey,db:{prepare(sql){assert.ok(sql.includes("SELECT role,status"));return {bind(){return {first:async()=>({role:"member",status:"active"})}}}}}});assert.equal((await h(req("/api/admin/members",{headers:{"cf-access-jwt-assertion":await token()}}))).status,403);});
