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
  assert.equal(r.status,200,JSON.stringify(r.body));
  totals.push({path,statements:log.length,rows_read:log.reduce((a,b)=>a+b.rows_read,0),rows_written:log.reduce((a,b)=>a+b.rows_written,0),items:r.body.items?.length});
 };
 await measure("/api/communication");
 await measure("/api/communication/contacts");
 await measure("/api/communication/thread",{peer,before:null});
 const all=totals.reduce((a,b)=>a+b.rows_read,0);
 const noContacts=totals.filter(x=>!x.path.endsWith("contacts")).reduce((a,b)=>a+b.rows_read,0);
 console.log(JSON.stringify({fixture:{syntheticMessages:created,members:20,messagesTouchedPerMember:1000,deletedFraction:"1/13",approxUnreadFraction:"1/4"},totals,projected:{refreshCycles:20*2*180,allRows:all*20*2*180,cachedContacts5min:noContacts*20*2*180+totals.find(x=>x.path.endsWith("contacts")).rows_read*20*2*12}},null,2));
}finally{await mf.dispose();}
