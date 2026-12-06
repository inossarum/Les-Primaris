import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {createMemberService} from "./server/member-service.mjs";
const origin="https://example.invalid";
function local() {
 const db=new DatabaseSync(":memory:");db.exec("PRAGMA foreign_keys=ON");
 for(const n of ["0001_members","0006_community","0007_communication","0090_lounge_chat","0091_private_message_removal","0092_comm_sync","0093_comm_read_indexes"])
  db.exec(readFileSync(new URL("./server/migrations/"+n+".sql",import.meta.url),"utf8"));
 for(const row of [["a","member","active","Aquila"],["b","member","active","Boreal"],["c","administrator","active","Commandement"],["d","candidate","pending","Candidat"],["e","member","suspended","Suspendu"]])
  db.prepare("INSERT INTO members(subject,role,status,callsign) VALUES (?,?,?,?)").run(...row);
 const binding={prepare(sql){return {bind(...args){const s=db.prepare(sql);return {first:async()=>s.get(...args)??null,all:async()=>({results:s.all(...args)}),run:async()=>({meta:{changes:Number(s.run(...args).changes)}})}}}}};
 const call=(who,path,body,from=origin)=>createMemberService({db:binding,origin,verifyIdentity:async()=>who?{subject:who}:null})({path,body,origin:from,method:body?"PUT":"GET"});
 return {db,call};
}
const check=(name,fn)=>test(name,async()=>{const {db,call}=local();try{await fn(call,db);}finally{db.close();}});
check("Salon commun distinct du fil communautaire et de la messagerie",async(call)=>{
 const msg=await call("a","/api/lounge/send",{body:"  À bord  "});assert.equal(msg.status,201);
 const read=await call("b","/api/lounge");assert.deepEqual(read.body.items.map(x=>[x.body,x.authorName,x.mine]),[["À bord","Aquila",false]]);
 assert.equal((await call("a","/api/lounge")).body.items[0].mine,true);
 assert.equal((await call("b","/api/community")).body.items.length,0);
 assert.equal((await call("b","/api/communication")).body.items.length,0);
});
check("Candidat, membre suspendu et visiteur exclus des deux canaux",async(call)=>{
 for(const [who,status] of [["d",403],["e",403],[null,401]]){
  for(const path of ["/api/lounge","/api/communication"])assert.equal((await call(who,path)).status,status);
  assert.equal((await call(who,"/api/lounge/send",{body:"non"})).status,status);
 }
 assert.equal((await call("a","/api/lounge/send",{body:"non"},"https://outside.invalid")).status,403);
 assert.equal((await call("a","/api/lounge/send",{body:"",author:"b"})).status,400);
});
check("Un autre membre ne peut pas retirer ; un modérateur le peut",async(call,db)=>{
 const {body:{id}}=await call("a","/api/lounge/send",{body:"test"});
 assert.equal((await call("b","/api/lounge/remove",{id})).status,403);
 assert.equal((await call("c","/api/lounge/remove",{id})).status,200);
 assert.equal((await call("b","/api/lounge")).body.items.length,0);
 assert.equal(db.prepare("SELECT body FROM lounge_chat WHERE id=?").get(id).body,null);
});
check("La limite d’envoi couvre aussi les messages retirés",async(call)=>{
 for(let i=0;i<12;i++){
  const {status,body:{id}}=await call("a","/api/lounge/send",{body:"texte "+i});
  assert.equal(status,201);assert.equal((await call("a","/api/lounge/remove",{id})).status,200);
 }
 assert.equal((await call("a","/api/lounge/send",{body:"limite"})).status,429);
});
check("Les conversations privées utilisent des identifiants opaques, sans accès administrateur",async(call)=>{
 const peers=await call("a","/api/communication/contacts");
 const target=peers.body.items.find(x=>x.callsign==="Boreal");
 const sent=await call("a","/api/communication/send",{to:target.id,body:"pour toi"});assert.equal(sent.status,201);
 const after=await call("a","/api/communication");const recipient=await call("b","/api/communication");
 assert.equal(after.body.items[0].peerId,target.id);
 assert.notEqual(recipient.body.items[0].peerId,"a");
 assert.ok(!("subject" in recipient.body.items[0]));
 assert.equal((await call("c","/api/communication")).body.items.length,0);
});
check("L’historique d’un équipage reste accessible au-delà de la boîte récente",async(call,db)=>{
 const peer=(await call("a","/api/communication/contacts")).body.items.find(x=>x.callsign==="Boreal").id;
 const mk=i=>"91000000-0000-4000-8000-"+String(i).padStart(12,"0");
 const add=db.prepare("INSERT INTO communication_messages(id,sender,recipient,body,created_at) VALUES (?,?,?,?,?)");
 for(let i=1;i<=35;i++)add.run(mk(i),i%2?"a":"b",i%2?"b":"a","équipage "+i,100);
 for(let i=36;i<=90;i++)add.run(mk(i),"c","a","autre "+i,200);
 const inbox=await call("a","/api/communication");assert.ok(inbox.body.items.every(x=>x.peerId!==peer));
 const first=await call("a","/api/communication/thread",{peer,before:null});assert.equal(first.status,200);
 assert.equal(first.body.items.length,30);
 assert.deepEqual(first.body.items.map(x=>x.id),Array.from({length:30},(_,i)=>mk(35-i)));
 const previous=await call("a","/api/communication/thread",{peer,before:first.body.next});assert.equal(previous.status,200);
 assert.deepEqual(previous.body.items.map(x=>x.id),[5,4,3,2,1].map(mk));
 assert.equal(previous.body.next,null);
 assert.equal((await call("a","/api/communication/thread",{peer,before:mk(90)})).status,404);
});
check("Un identifiant de message ou de contact ne donne pas accès à un MP tiers",async(call,db)=>{
 const peer=(await call("a","/api/communication/contacts")).body.items.find(x=>x.callsign==="Boreal").id;
 const {body:{id}}=await call("a","/api/communication/send",{to:peer,body:"privé"});
 assert.deepEqual((await call("c","/api/communication/thread",{peer,before:null})).body,{items:[],next:null,removed:0,readThrough:null});
 assert.equal((await call("c","/api/communication/thread",{peer,before:id})).status,404);
 assert.equal((await call("a","/api/communication/thread",{peer,before:null},"https://outside.invalid")).status,403);
 db.prepare("UPDATE members SET status='suspended' WHERE subject=?").run("a");
 assert.equal((await call("a","/api/communication/thread",{peer,before:null})).status,403);
});
check("Seul l’expéditeur peut effacer un MP ; son texte et le non-lu disparaissent des deux côtés",async(call,db)=>{
 const b=(await call("a","/api/communication/contacts")).body.items.find(x=>x.callsign==="Boreal").id;
 const a=(await call("b","/api/communication/contacts")).body.items.find(x=>x.callsign==="Aquila").id;
 const {body:{id}}=await call("a","/api/communication/send",{to:b,body:"texte à effacer"});
 assert.equal((await call("b","/api/communication")).body.unread,1);
 for(const who of ["b","c","d","e"])assert.equal((await call(who,"/api/communication/remove",{id})).status,403);
 assert.equal((await call("a","/api/communication/remove",{id},"https://outside.invalid")).status,403);
 assert.equal((await call("a","/api/communication/remove",{id})).status,200);
 assert.equal((await call("a","/api/communication/remove",{id})).status,200);
 assert.equal((await call("c","/api/communication/remove",{id})).status,403);
 assert.equal((await call("b","/api/communication/read",{id})).status,403);
 for(const [who,peer] of [["a",b],["b",a]]){
  const r=await call(who,"/api/communication");
  assert.equal(r.body.items.length,0);assert.equal(r.body.unread,0);
  assert.deepEqual((await call(who,"/api/communication/thread",{peer,before:null})).body,{items:[],next:null,removed:1,readThrough:null});
 }
 const row=db.prepare("SELECT body,is_removed FROM communication_messages WHERE id=?").get(id);
 assert.equal(row.body.trim(),"");assert.equal(row.is_removed,1);
});
check("Les non-lus par fil survivent à la limite du flux récent, et la lecture groupée ne touche pas les nouveaux messages",async(call,db)=>{
 const peers=await call("a","/api/communication/contacts");
 const b=peers.body.items.find(x=>x.callsign==="Boreal").id,c=peers.body.items.find(x=>x.callsign==="Commandement").id;
 const mk=i=>"94000000-0000-4000-8000-"+String(i).padStart(12,"0");
 const add=db.prepare("INSERT INTO communication_messages(id,sender,recipient,body,created_at) VALUES (?,?,?,?,?)");
 for(let i=10;i<45;i++)add.run(mk(i),"b","a","fil B "+i,80);
 for(let i=45;i<98;i++)add.run(mk(i),"c","a","fil C "+i,100);
 const before=(await call("a","/api/communication")).body;
 assert.equal(before.unread,88);
 assert.equal(before.unreadByPeer.find(x=>x.peerId===b).count,35);
 assert.ok(!before.items.some(x=>x.peerId===b));
 const current=(await call("a","/api/communication/thread",{peer:b,before:null})).body;
 add.run(mk(1),"b","a","arrivé après, même seconde, UUID plus petit",80);
 assert.equal((await call("a","/api/communication/thread/read",{peer:b,through:mk(97)})).status,404);
 assert.equal((await call("c","/api/communication/thread/read",{peer:b,through:current.readThrough})).status,404);
 assert.equal((await call("a","/api/communication/thread/read",{peer:b,through:current.readThrough},"https://other.invalid")).status,403);
 assert.deepEqual((await call("a","/api/communication/thread/read",{peer:b,through:current.readThrough})).body,{ok:true,marked:35});
 const after=(await call("a","/api/communication")).body;
 assert.equal(after.unread,54);
 assert.equal(after.unreadByPeer.find(x=>x.peerId===b).count,1);
 assert.equal(after.unreadByPeer.find(x=>x.peerId===c).count,53);
 assert.equal(db.prepare("SELECT read_at FROM communication_messages WHERE id=?").get(mk(1)).read_at,null);
});
check("Les marqueurs ne relisent pas les messages et n’invalident que les canaux concernés",async(call,db)=>{
 const root="/api/communication";
 const b=(await call("a",root+"/contacts")).body.items.find(x=>x.callsign==="Boreal").id;
 const c=(await call("a",root+"/contacts")).body.items.find(x=>x.callsign==="Commandement").id;
 const a=(await call("b",root+"/contacts")).body.items.find(x=>x.callsign==="Aquila").id;
 const sync=async(user,peer)=>{const s=await call(user,root+"/sync",{peer});assert.equal(s.status,200);return s.body;};
 const own=await sync("a",b),other=await sync("a",c),receiver=await sync("b",a),staff=await sync("c",b);
 assert.equal(own.thread,0);
 assert.deepEqual(await sync("a",b),own);
 const sent=await call("a",root+"/send",{to:b,body:"test"});
 assert.equal(sent.status,201);
 const updated=await sync("a",b);
 assert.deepEqual(updated,{...own,thread:1,inbox:1});
 assert.deepEqual(await sync("a",c),{...other,inbox:1});
 assert.deepEqual(await sync("b",a),{...receiver,thread:1,inbox:1});
 assert.deepEqual(await sync("c",b),staff);
 await call("b",root+"/read",{id:sent.body.id});
 assert.deepEqual(await sync("b",a),{...receiver,thread:2,inbox:2});
 await call("a",root+"/remove",{id:sent.body.id});
 assert.deepEqual(await sync("a",b),{...updated,thread:3,inbox:2});
 await call("a","/api/lounge/send",{body:"salon"});
 assert.equal((await sync("a",null)).lounge,1);
 assert.equal((await sync("a",null)).thread,null);
 db.prepare("UPDATE members SET callsign=? WHERE subject=?").run("Renommé","b");
 assert.equal((await sync("a",b)).contacts,own.contacts+1);
 db.prepare("UPDATE members SET status=? WHERE subject=?").run("suspended","b");
 assert.equal((await call("b",root+"/sync",{peer:a})).status,403);
 assert.equal((await call(null,root+"/sync",{peer:a})).status,401);
 assert.equal((await call("a",root+"/sync",{peer:b},"https://other.invalid")).status,403);
});
