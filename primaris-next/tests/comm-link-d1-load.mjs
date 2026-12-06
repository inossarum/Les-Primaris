import assert from "node:assert/strict";
import {makeFixture} from "./comm-link-d1.mjs";
import {createMemberService} from "../server/member-service.mjs";
const {mf,db}=await makeFixture();
try{
 const stamp=1700000000,acct=i=>"measure-"+i;
 const sql=(q,...p)=>db.prepare(q).bind(...p);
 const created=10000;
 await db.batch(Array.from({length:20},(_,i)=>sql("INSERT INTO members(subject,role,status,callsign) VALUES (?,'member','active',?)",acct(i),acct(i))));
 // 20 participants, two common active threads per account, outgoing and incoming, ~1,000 per account.
 await sql(`WITH RECURSIVE accounts(i) AS (SELECT 0 UNION ALL SELECT i+1 FROM accounts WHERE i<19),
 ordered(j) AS (SELECT 0 UNION ALL SELECT j+1 FROM ordered WHERE j<499)
 INSERT INTO communication_messages(id,sender,recipient,body,created_at,read_at,is_removed)
 SELECT 'a4000000-0000-4000-8000-'||printf('%012d',i*500+j),'measure-'||i,'measure-'||((i+CASE WHEN j%2=1 THEN 1 ELSE 3 END)%20),
 CASE WHEN j%13=0 THEN ' ' ELSE 'message de mesure' END,?+j,CASE WHEN j%4=0 THEN NULL ELSE ?+j+1 END,CASE WHEN j%13=0 THEN 1 ELSE 0 END
 FROM accounts CROSS JOIN ordered`,stamp,stamp).run();
 const goal=acct(0), target=acct(1), keys=await sql("SELECT subject,id FROM communication_contacts WHERE subject=? OR subject=?",goal,target).all();
 const peer=keys.results.find(x=>x.subject===target).id;
 const totals=[];
 const measure=async(path,body)=>{
  const log=[];
  const run=(mode,stmt)=>async()=>{
   const r=await stmt[mode==="first"?"all":mode]();
   assert.ok(Number.isInteger(r.meta.rows_read) && Number.isInteger(r.meta.rows_written),JSON.stringify(r.meta));log.push(r.meta);
   return mode==="first"?r.results[0]??null:r;
  };
  const proxy={prepare(q){return {bind(...args){const stmt=db.prepare(q).bind(...args);return {first:run("first",stmt),all:run("all",stmt),run:run("run",stmt)};}};}};
  const origin="https://primaris-test.invalid",service=createMemberService({db:proxy,origin,verifyIdentity:async()=>({subject:goal})});
  const r=await service({path,body,origin,method:body?"PUT":"GET"});
  assert.ok([200,201].includes(r.status),JSON.stringify(r.body));
  totals.push({path,statements:log.length,rows_read:log.reduce((a,b)=>a+b.rows_read,0),rows_written:log.reduce((a,b)=>a+b.rows_written,0),items:r.body.items?.length});
 };
 await measure("/api/communication");
 await measure("/api/communication/contacts");
 await measure("/api/communication/thread",{peer,before:null});
 const baseline=[...totals],all=baseline.reduce((a,b)=>a+b.rows_read,0);
 await measure("/api/communication/sync",{peer});
 const quiet=totals.at(-1),cycles=20*2*180,starts=20;
 await measure("/api/communication/send",{to:peer,body:"test après mesure"});
 await measure("/api/lounge/send",{body:"test de mesure"});
 const newest=await sql("SELECT id FROM communication_messages WHERE sender=? AND recipient=? ORDER BY rowid DESC LIMIT 1",goal,target).first();
 await measure("/api/communication/remove",{id:newest.id});
 const read=await sql("SELECT id FROM communication_messages WHERE recipient=? AND read_at IS NULL AND is_removed=0 ORDER BY rowid DESC LIMIT 1",goal).first();
 await measure("/api/communication/read",{id:read.id});
 const changed=baseline[0].rows_read+baseline[2].rows_read;
 console.log(JSON.stringify({fixture:{syntheticMessages:created,members:20,messagesTouchedPerMember:1000,deletedFraction:"1/13",approxUnreadFraction:"1/4"},totals,projected:{refreshCycles:cycles,fullRefreshEveryTick:all*cycles,quietIncludingStartup:quiet.rows_read*cycles+all*starts,active5percent:quiet.rows_read*cycles+all*starts+changed*cycles*.05,active10percent:quiet.rows_read*cycles+all*starts+changed*cycles*.1}},null,2));
}finally{await mf.dispose();}
