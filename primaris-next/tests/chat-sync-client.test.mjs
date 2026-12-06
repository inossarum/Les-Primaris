import test from "node:test";
import assert from "node:assert/strict";
import {chatSyncPlan} from "../public/crew-chat.mjs";
const known={contacts:1,inbox:2,inboxContacts:1,lounge:3,loungeContacts:1,thread:4,threadContacts:1,threadPeer:"peer"};
const version={contacts:1,inbox:2,lounge:3,thread:4};
test("aucun rechargement quand rien n’a bougé",()=>{
 assert.deepEqual(chatSyncPlan("dm","peer",known,version),{contacts:false,inbox:false,thread:false});
 assert.deepEqual(chatSyncPlan("lounge",null,known,{...version,thread:null}),{lounge:false});
});
test("ne recharge que les données utiles et ne réutilise pas un autre fil",()=>{
 assert.deepEqual(chatSyncPlan("dm","peer",known,{...version,inbox:3}),{contacts:false,inbox:true,thread:false});
 assert.deepEqual(chatSyncPlan("dm","autre",known,version),{contacts:false,inbox:false,thread:true});
 assert.deepEqual(chatSyncPlan("dm","peer",known,{...version,thread:6}),{contacts:false,inbox:false,thread:true});
 assert.deepEqual(chatSyncPlan("dm","peer",known,{...version,contacts:2}),{contacts:true,inbox:true,thread:true});
 assert.deepEqual(chatSyncPlan("lounge",null,known,{...version,thread:null},true),{lounge:true});
 assert.throws(()=>chatSyncPlan("dm","peer",known,{...version,thread:"4"}));
});
