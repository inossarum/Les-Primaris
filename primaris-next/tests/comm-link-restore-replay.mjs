import {createHash} from "node:crypto";
import {DatabaseSync} from "node:sqlite";
const exact=(v,k)=>v!==null&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x));
const seq=x=>Number.isSafeInteger(x)&&x>=0;
const uuid=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const fail=x=>{throw Error(x);};
export function replaySyntheticDeletionJournal(db,raw,proof){
 if(!(db instanceof DatabaseSync)||proof?.scope!=="synthetic-local")fail("ISOLATED_SYNTHETIC_COPY_REQUIRED");
 if(typeof raw!=="string"||Buffer.byteLength(raw)>1048576||!/^[0-9a-f]{64}$/.test(proof.sha256??"")||createHash("sha256").update(raw,"utf8").digest("hex")!==proof.sha256)fail("JOURNAL_PROOF");
 let j;try{j=JSON.parse(raw);}catch{fail("JOURNAL_SCHEMA");}
 if(!exact(j,["v","from","through","receipts"])||j.v!==1||!seq(j.from)||!seq(j.through)||j.from>j.through||!Array.isArray(j.receipts))fail("JOURNAL_SCHEMA");
 if(j.from!==proof.snapshotSequence||j.through!==proof.frozenSequence||j.through-j.from!==j.receipts.length)fail("JOURNAL_COVERAGE");
 const ids=new Set();
 for(const [i,x] of j.receipts.entries()){
  if(!exact(x,["seq","messageId","sender"])||x.seq!==j.from+i+1||typeof x.messageId!=="string"||!uuid.test(x.messageId)||typeof x.sender!=="string"||!/^[A-Za-z0-9:_-]{1,128}$/.test(x.sender)||ids.has(x.messageId))fail("JOURNAL_RECEIPT");
  ids.add(x.messageId);
 }
 const find=db.prepare("SELECT sender,is_removed,body=' ' AND read_at IS NULL AS cleared FROM communication_messages WHERE id=?");
 const redact=db.prepare("UPDATE communication_messages SET is_removed=1,body=' ',read_at=NULL WHERE id=? AND sender=?");
 const result={replayed:0,already:0,absent:0,through:j.through};
 db.exec("BEGIN IMMEDIATE");
 try{
  for(const x of j.receipts){
   const row=find.get(x.messageId);
   if(!row){result.absent++;continue;}
   if(row.sender!==x.sender)fail("JOURNAL_AUTHOR_MISMATCH");
   if(row.is_removed===1&&row.cleared===1){result.already++;continue;}
   if(redact.run(x.messageId,x.sender).changes!==1)fail("JOURNAL_UPDATE");
   const check=find.get(x.messageId);
   if(check?.is_removed!==1||check.cleared!==1)fail("JOURNAL_VERIFY");
   result.replayed++;
  }
  db.exec("COMMIT");
 }catch(error){db.exec("ROLLBACK");throw error;}
 return result;
}
