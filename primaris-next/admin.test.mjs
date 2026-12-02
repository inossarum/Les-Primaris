import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {createMemberService} from "./server/member-service.mjs";
const schema=readFileSync(new URL("./server/migrations/0001_members.sql",import.meta.url),"utf8");
const origin="https://example.invalid";
function setup(actor="owner",failAudit=false){
 const db=new DatabaseSync(":memory:");db.exec(schema);
 db.exec("INSERT INTO members(subject,role,status) VALUES ('owner','administrator','active'),('otherAdmin','administrator','active'),('pilot','candidate','pending'),('moderator','moderator','active'),('member','member','active'),('suspended','administrator','suspended')");
 if(failAudit)db.exec("CREATE TRIGGER reject_audit BEFORE INSERT ON membership_audit BEGIN SELECT RAISE(ABORT,'audit failure'); END");
 const binding={prepare(sql){return {bind(...args){const s=db.prepare(sql);return {first:async()=>s.get(...args)??null,all:async()=>({results:s.all(...args)}),run:async()=>({meta:{changes:Number(s.run(...args).changes)}})}}}},async batch(stmts){db.exec("BEGIN");try{const results=[];for(const stmt of stmts)results.push(await stmt.run());db.exec("COMMIT");return results;}catch(e){db.exec("ROLLBACK");throw e;}}};
 const service=createMemberService({db:binding,origin,verifyIdentity:async()=>actor?{subject:actor}:null});
 const req=(method="GET",body=null,from=origin)=>service({path:"/api/admin/members",method,body,origin:from});
 return {db,req};
}
const change={target:"pilot",role:"member",status:"active",assignedDepartment:"aerospatialDepartment",rankId:"capitaine",revision:0};
const count=db=>db.prepare("SELECT count(*) n FROM membership_audit").get().n;
test("administrator can read bounded directory without private profile text",async()=>{const {db,req}=setup();try{const r=await req();assert.equal(r.status,200);assert.equal(r.body.items.length,6);assert.equal(r.body.items.find(x=>x.target==="owner").editable,false);assert.equal(r.body.items.find(x=>x.target==="pilot").editable,true);assert.ok(r.body.items.every(x=>!Object.hasOwn(x,"bio")&&!Object.hasOwn(x,"email")));}finally{db.close();}});
for(const actor of [null,"member","moderator","pilot","suspended"])test("directory denied to "+actor,async()=>{const {db,req}=setup(actor);try{assert.equal((await req()).status,actor?403:401);assert.equal(count(db),0);}finally{db.close();}});
test("candidate promotion and audit committed together",async()=>{const {db,req}=setup();try{assert.equal((await req("PUT",change)).status,200);const row=db.prepare("SELECT role,status,assigned_department,rank_id,revision FROM members WHERE subject='pilot'").get();assert.equal(row.role,"member");assert.equal(row.status,"active");assert.equal(row.assigned_department,"aerospatialDepartment");assert.equal(row.rank_id,"capitaine");assert.equal(row.revision,1);const audit=db.prepare("SELECT actor_subject,target_subject,action FROM membership_audit").get();assert.equal(audit.actor_subject,"owner");assert.equal(audit.target_subject,"pilot");assert.equal(JSON.parse(audit.action).after.role,"member");}finally{db.close();}});
for(const [name,patch,status] of [["self",{target:"owner"},403],["other administrator",{target:"otherAdmin"},403],["grant administrator",{role:"administrator"},400],["wrong department",{assignedDepartment:"fake"},400],["rank without military department",{assignedDepartment:"explorationDepartment"},400],["invalid state",{status:"pending"},400],["stale revision",{revision:3},409],["unknown member",{target:"missing"},404]])test("reject "+name+" without audit",async()=>{const {db,req}=setup();try{assert.equal((await req("PUT",{...change,...patch})).status,status);assert.equal(count(db),0);assert.equal(db.prepare("SELECT revision FROM members WHERE subject='pilot'").get().revision,0);}finally{db.close();}});
test("cross-origin admin mutation denied",async()=>{const {db,req}=setup();try{assert.equal((await req("PUT",change,"https://other.invalid")).status,403);assert.equal(count(db),0);}finally{db.close();}});
test("audit failure rolls back member update",async()=>{const {db,req}=setup("owner",true);try{assert.equal((await req("PUT",change)).status,503);assert.equal(db.prepare("SELECT role FROM members WHERE subject='pilot'").get().role,"candidate");assert.equal(count(db),0);}finally{db.close();}});
