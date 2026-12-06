/** Offline Cloudflare D1 rehearsal with Miniflare. No Cloudflare credentials or account required. */
import assert from "node:assert/strict";
import {readFileSync as file,readdirSync as ls} from "node:fs";
import {resolve,dirname} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {createRequire} from "node:module";
import {createMemberService} from "../server/member-service.mjs";
const here=dirname(fileURLToPath(import.meta.url));
const require=createRequire(pathToFileURL(resolve(process.env.PRIMARIS_QA_TOOLS||resolve(here,".."),"package.json")));
const {Miniflare}=require("miniflare");
const origin="https://primaris-test.invalid",migrationDir=resolve(here,"../server/migrations");
export async function makeFixture(){
 const mf=new Miniflare({modules:true,script:"export default { fetch(){return new Response('Local test only',{status:403});} };",d1Databases:{PRIMARIS_DB:"primaris-offline-qa"},d1Persist:false});
 try{
  const db=await mf.getD1Database("PRIMARIS_DB");
  // The pinned repository migrations contain only standard, line-terminated
  // statements and SQLite triggers closed by a standalone END;. Fail on residue.
  for(const name of ls(migrationDir).filter(x=>/^\d{4}_[\w]+\.sql$/.test(x)).sort()){
   const batch=[];let sql="",trigger=false;
   for(const line of file(resolve(migrationDir,name),"utf8").split("\n")){
    if(/^(?:\s*--|\s*$|\s*PRAGMA foreign_keys=ON;\s*$)/i.test(line))continue; // D1 enforces foreign keys itself.
    sql+=line+"\n";
    if(/^CREATE TRIGGER\b/i.test(line.trim()))trigger=true;
    if((!trigger&&/;\s*$/.test(line))||(trigger&&/^END;\s*$/i.test(line.trim()))){batch.push(db.prepare(sql));sql="";trigger=false;}
   }
   assert.equal(sql,"",name+" contains an unterminated statement");
   assert.ok(batch.length,name);
   await db.batch(batch);
  }
  for(const row of [["qa-a","member","active","Aquila"],["qa-b","member","active","Boréal"],["qa-c","administrator","active","Commandement"],["qa-d","candidate","pending","Candidat"],["qa-s","member","suspended","Suspendu"]])
   await db.prepare("INSERT INTO members(subject,role,status,callsign) VALUES (?,?,?,?)").bind(...row).run();
  const call=(who,path,body,from=origin)=>createMemberService({db,origin,verifyIdentity:async()=>who?{subject:who,email:who+"@example.invalid"}:null})({path,body,origin:from,method:body?"PUT":"GET"});
  return {mf,db,call};
 }catch(e){await mf.dispose();throw e;}
}
async function run(){
 const {mf,db,call}=await makeFixture();
 try{
  const A="qa-a",B="qa-b",C="qa-c",msg="/api/communication",room="/api/lounge";
  const contact=(r,n)=>r.body.items.find(x=>x.callsign===n).id;
  const peerB=contact(await call(A,msg+"/contacts"),"Boréal");
  const peerA=contact(await call(B,msg+"/contacts"),"Aquila");
  const {status:statusA,body:{id}}=await call(A,msg+"/send",{to:peerB,body:"MP de recette"});
  assert.equal(statusA,201);
  assert.deepEqual((await call(B,msg)).body.unreadByPeer,[{peerId:peerA,count:1}]);
  assert.equal((await call(C,msg+"/thread",{peer:peerB,before:null})).body.items.length,0);
  assert.equal((await call(C,msg+"/remove",{id})).status,403);
  const seen=(await call(B,msg+"/thread",{peer:peerA,before:null})).body;
  assert.equal(seen.items[0].body,"MP de recette");
  assert.equal((await call(A,msg+"/send",{to:peerB,body:"Deuxième, arrivé après"})).status,201);
  assert.deepEqual((await call(B,msg+"/thread/read",{peer:peerA,through:seen.readThrough})).body,{ok:true,marked:1});
  assert.equal((await call(B,msg)).body.unread,1);
  assert.equal((await call(A,msg+"/remove",{id})).status,200);
  assert.equal((await call(B,msg+"/thread",{peer:peerA,before:null})).body.items.some(x=>x.id===id),false);
  assert.equal((await db.prepare("SELECT trim(body) AS body FROM communication_messages WHERE id=?").bind(id).first()).body,"");
  const post=await call(A,room+"/send",{body:"Salon de recette"});
  assert.equal(post.status,201);
  assert.equal((await call(B,room)).body.items[0].body,"Salon de recette");
  assert.equal((await call("qa-d",room)).status,403);
  assert.equal((await call("qa-s",msg)).status,403);
  assert.equal((await call(null,room)).status,401);
  assert.equal((await call(A,room+"/send",{body:"hors origine"},"https://outside.invalid")).status,403);
  const inv=await call(C,"/api/admin/invitations",{email:"qa-new@example.invalid"});
  assert.equal(inv.status,201);
  assert.equal((await call("qa-new","/api/recruitment",{code:inv.body.code})).status,201);
  assert.equal((await call("qa-new",room)).status,403);
  const admin={target:"qa-new",status:"active",role:"member",assignedDepartment:null,rankId:null,revision:0};
  assert.equal((await call(C,"/api/admin/members",admin)).status,200);
  assert.equal((await call("qa-new",room)).status,200);
  assert.equal((await call("qa-new","/api/me",{profile:{callsign:"Indigo",rpName:"",department:"",bio:""},revision:1})).status,200);
  assert.equal((await call(C,"/api/admin/members",{...admin,status:"suspended",revision:2})).status,200);
  assert.equal((await call("qa-new",msg+"/sync",{peer:null})).status,403);
  console.log("D1 local (workerd) : MP, salon, non-lus, effacement, invitation, inscription, profil et révocation validés.");
 }finally{await mf.dispose();}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await run();
