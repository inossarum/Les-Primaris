import test from "node:test";
import assert from "node:assert/strict";
import {communicationRequest,describeCommunicationError} from "./public/communication-client.mjs";
test("communication transport rejects HTML and JSON lookalike content types",async()=>{
 const original=globalThis.fetch;
 try{for(const type of ["text/html","application/jsonp","application/json-malicious"]){let parsed=false;globalThis.fetch=async()=>({ok:true,status:200,headers:new Headers({"Content-Type":type}),json:async()=>{parsed=true;return {items:[]};}});await assert.rejects(communicationRequest());assert.equal(parsed,false);}}
 finally{globalThis.fetch=original;}
});
test("communication transport accepts JSON with UTF-8 parameter",async()=>{
 const original=globalThis.fetch;try{globalThis.fetch=async()=>new Response('{"items":[]}',{headers:{"Content-Type":"application/json; charset=utf-8"}});assert.deepEqual(await communicationRequest(),{items:[]});}finally{globalThis.fetch=original;}
});
test("communication errors preserve safe recovery distinctions",()=>{assert.match(describeCommunicationError(Error("401"),""),/connectez-vous/i);assert.match(describeCommunicationError(Error("403"),""),/accès refusé/i);assert.equal(describeCommunicationError(Error("409"),"conflit"),"conflit");assert.match(describeCommunicationError(Error("503"),""),/temporairement indisponible/i);assert.match(describeCommunicationError(new TypeError("secret implementation detail"),""),/non vérifié/i);assert.ok(!describeCommunicationError(Error("private backend exception"),"").includes("private backend"));});

test("the disabled preview differs from an incident without surfacing raw codes",async()=>{
 const {messagingError}=await import("./public/communication-client.mjs");
 const disabled=await messagingError(Response.json({error:"not_configured"},{status:503}));
 const incident=await messagingError(Response.json({error:"service_unavailable"},{status:503}));
 assert.match(describeCommunicationError(disabled),/n’est pas ouverte/);
 assert.match(describeCommunicationError(incident),/temporairement indisponible/);
 assert.doesNotMatch(describeCommunicationError(incident),/HTTP|503/);
});
