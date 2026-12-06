import assert from "node:assert/strict";
import {test} from "node:test";
import {createHash} from "node:crypto";
import {DatabaseSync} from "node:sqlite";
import {replaySyntheticDeletionJournal} from "./comm-link-restore-replay.mjs";
const ids=[1,2,3].map(n=>"00000000-0000-4000-8000-00000000000"+n);
const journal=(sender="qa-a")=>({v:1,from:7,through:9,receipts:[{seq:8,messageId:ids[0],sender:"qa-a"},{seq:9,messageId:ids[1],sender}]});
function fixture(t){
 const db=new DatabaseSync(":memory:");t.after(()=>db.close());
 db.exec("CREATE TABLE communication_messages (id TEXT PRIMARY KEY, sender TEXT, is_removed INT, body TEXT, read_at INT)");
 const stmt=db.prepare("INSERT INTO communication_messages VALUES(?,?,0,?,1)");
 stmt.run(ids[0],"qa-a","fictif 1");stmt.run(ids[1],"qa-a","fictif 2");stmt.run(ids[2],"qa-b","témoin");
 return db;
}
function replay(db,j,override={}){
 const raw=JSON.stringify(j);
 return replaySyntheticDeletionJournal(db,raw,{scope:"synthetic-local",sha256:createHash("sha256").update(raw).digest("hex"),snapshotSequence:7,frozenSequence:9,...override});
}
test("retrait de deux MP restaurés et répétition sans effet",t=>{
 const db=fixture(t);
 assert.deepEqual(replay(db,journal()),{replayed:2,already:0,absent:0,through:9});
 assert.deepEqual(replay(db,journal()),{replayed:0,already:2,absent:0,through:9});
 assert.deepEqual(db.prepare("SELECT body FROM communication_messages WHERE is_removed=0").all().map(row=>row.body),["témoin"]);
 assert.equal(db.prepare("SELECT count(*) AS n FROM communication_messages WHERE body=' ' AND read_at IS NULL").get().n,2);
});
test("une anomalie annule le lot entier",t=>{
 const db=fixture(t);
 assert.throws(()=>replay(db,journal("qa-b")),/JOURNAL_AUTHOR_MISMATCH/);
 assert.equal(db.prepare("SELECT count(*) AS n FROM communication_messages WHERE is_removed=0").get().n,3);
});
test("refus hors recette, empreinte fausse, couverture incomplète ou doublon",t=>{
 const db=fixture(t);
 assert.throws(()=>replay(db,journal(),{scope:"production"}),/ISOLATED_SYNTHETIC_COPY_REQUIRED/);
 assert.throws(()=>replay(db,journal(),{sha256:"0".repeat(64)}),/JOURNAL_PROOF/);
 assert.throws(()=>replay(db,journal(),{frozenSequence:10}),/JOURNAL_COVERAGE/);
 const j=journal();j.receipts[1].seq=10;assert.throws(()=>replay(db,j),/JOURNAL_RECEIPT/);
 j.receipts[1].seq=9;j.receipts[1].messageId=ids[0];assert.throws(()=>replay(db,j),/JOURNAL_RECEIPT/);
});
test("un MP absent du point restauré n’est jamais recréé",t=>{
 const db=fixture(t);
 db.prepare("DELETE FROM communication_messages WHERE id=?").run(ids[1]);
 assert.deepEqual(replay(db,journal()),{replayed:1,already:0,absent:1,through:9});
});
