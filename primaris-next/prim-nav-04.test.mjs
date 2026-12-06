import test from "node:test";
import assert from "node:assert/strict";
import {chatViewState,chatSyncPlan,conversationList} from "./public/crew-chat.mjs";
import {renderFeed} from "./public/community-client.mjs";
const state=(patch={})=>chatViewState({mode:"lounge",open:true,pending:false,blocked:false,lastReadFailed:false,hasData:true,hasPeer:false,threadReady:false,rowCount:0,peopleCount:0,...patch});
test("failure wins over empty; stale data is explicitly distinguished",()=>{
 assert.equal(state({blocked:true,pending:true}),"unavailable");
 assert.equal(state({lastReadFailed:true,hasData:false}),"unavailable");
 assert.equal(state({lastReadFailed:true,rowCount:2}),"stale");
 assert.equal(state({pending:true,hasData:false}),"loading");
});
test("private thread not loaded never masquerades as empty",()=>{
 assert.equal(state({mode:"dm"}),"no-contacts");
 assert.equal(state({mode:"dm",peopleCount:1}),"choose-peer");
 assert.equal(state({mode:"dm",hasPeer:true,peopleCount:1}),"thread-pending");
 assert.equal(state({mode:"dm",hasPeer:true,threadReady:true}),"empty");
});
test("explicit idle, empty, ready and quiet refresh",()=>{
 assert.equal(state({open:false,hasData:false}),"idle");
 assert.equal(state(),"empty");
 assert.equal(state({rowCount:1,pending:true}),"ready");
});
test("unchanged versions avoid heavy refresh and peer switch reloads thread",()=>{
 const v={contacts:1,lounge:2,inbox:3,thread:4};
 const c={contacts:1,lounge:2,loungeContacts:1,inbox:3,inboxContacts:1,thread:4,threadContacts:1,threadPeer:"a"};
 assert.deepEqual(chatSyncPlan("lounge",null,c,{...v,thread:null}),{lounge:false});
 assert.deepEqual(chatSyncPlan("dm","a",c,v),{contacts:false,inbox:false,thread:false});
 assert.deepEqual(chatSyncPlan("dm","b",c,v),{contacts:false,inbox:false,thread:true});
 assert.throws(()=>chatSyncPlan("dm","a",c,{...v,thread:-1}),/response/);
});
test("contacts sharing name retain separate identifiers and unread counts",()=>{
 const rows=conversationList([], [{id:"aaaaaaaa-1111",callsign:"A"},{id:"bbbbbbbb-2222",callsign:"A"}],[{peerId:"aaaaaaaa-1111",count:2}]);
 assert.equal(rows.length,2);assert.notEqual(rows[0].label,rows[1].label);
 assert.equal(rows[0].unread,2);assert.equal(rows[1].unread,0);
});
test("announcements distinguish empty feed and escape fictional hostile markup",()=>{
 assert.match(renderFeed({items:[],canModerate:false}),/Aucune annonce/);
 const html=renderFeed({items:[{body:"<script>alert(1)</script>",authorName:"<img>",createdAt:0,comments:0,mine:false}],canModerate:false});
 assert.doesNotMatch(html,/<script>|<img>/);assert.match(html,/&lt;script&gt;/);
});
