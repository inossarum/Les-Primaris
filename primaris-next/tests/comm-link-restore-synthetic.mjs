import assert from "node:assert/strict";
import {makeFixture} from "./comm-link-d1.mjs";
const first=await makeFixture();
let rollback, journal, old;
try{
 const {db,call}=first;
 const b=(await call("qa-a","/api/communication/contacts")).body.items.find(x=>x.callsign==="Boréal").id;
 const sent=await call("qa-a","/api/communication/send",{to:b,body:"Texte uniquement fictif pour l’exercice de restauration"});
 assert.equal(sent.status,201);
 const id=sent.body.id;
 old=await db.prepare("SELECT id,sender,recipient,body,created_at FROM communication_messages WHERE id=?").bind(id).first();
 assert.ok(old.body.length>30);
 assert.equal((await call("qa-a","/api/communication/remove",{id})).status,200);
 journal={id,owner:"qa-a"}; // synthetic stand-in for an independently retained removal receipt. No message content retained in the receipt.
 rollback=await makeFixture();
 await rollback.db.prepare("INSERT INTO communication_messages(id,sender,recipient,body,created_at) VALUES (?,?,?,?,?)").bind(old.id,old.sender,old.recipient,old.body,old.created_at).run();
 assert.equal((await rollback.call("qa-b","/api/communication")).body.items.length,1,"Synthetic restoration reproduces the deleted-message risk");
 // Before reconnecting any users, replay receipts against the isolated restoration with reverified ownership.
 assert.equal((await rollback.call(journal.owner,"/api/communication/remove",{id:journal.id})).status,200);
 assert.equal((await rollback.call("qa-b","/api/communication")).body.items.length,0);
 assert.equal((await rollback.call("qa-b","/api/communication")).body.unread,0);
 assert.equal((await rollback.db.prepare("SELECT trim(body) AS body FROM communication_messages WHERE id=?").bind(old.id).first()).body,"");
 console.log("Reconstitution d’une image synthétique antérieure puis réapplication du retrait : PASS (D1 local). Pas de Time Travel Cloudflare exécuté.");
}finally{await first.mf.dispose();if(rollback)await rollback.mf.dispose();}
