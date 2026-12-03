import test from "node:test";
import assert from "node:assert/strict";
import {selectTrafficModel,createTraffic3d,TRAFFIC_MAX_BYTES} from "./public/space-traffic-3d.mjs";
const id="carrack",ships=[{id}],good={path:"/fankit-models/carrack-lod.glb",bytes:1000,sha256:"a".repeat(64)},index={carrack:{lod:good}};
test("only exact admitted lightweight paths qualify, with no inherited entries or full-model fallback",()=>{
 assert.equal(selectTrafficModel(ships),null);assert.deepEqual(selectTrafficModel(ships,index),{id,item:good});
 for(const lod of [{...good,path:"https://evil.example/x.glb"},{...good,path:"/fankit-models/cutlass-lod.glb"},{...good,bytes:TRAFFIC_MAX_BYTES+1},{...good,bytes:27},{...good,sha256:"invalid"}])assert.equal(selectTrafficModel(ships,{carrack:{lod}}),null);
 assert.equal(selectTrafficModel(ships,{carrack:good}),null);assert.equal(selectTrafficModel(ships,Object.create(index)),null);
});
const flush=()=>new Promise(r=>setImmediate(r));
function setup(load){const stage={dataset:{}},button={hidden:true,disabled:false,setAttribute(k,v){this[k]=v},remove(){this.removed=true}},controller=createTraffic3d({button,index,load});const options={ships,elements:[stage],enabled:true};return {stage,button,controller,options};}
test("explicit opt-in only, pause and mobile dispose the single admitted model",async()=>{
 let calls=0,stops=0;const m=setup(async()=>{calls++;return ()=>stops++;});
 m.controller.sync(m.options);await flush();assert.equal(calls,0);assert.equal(m.button.hidden,false);
 m.controller.toggle();m.controller.sync(m.options);await flush();assert.equal(calls,1);assert.equal(m.stage.dataset.model3d,"ready");
 m.controller.sync(m.options);await flush();assert.equal(calls,1);
 m.controller.sync({...m.options,compact:true});assert.equal(stops,1);assert.equal(m.stage.dataset.model3d,undefined);assert.equal(m.button.hidden,true);
 m.controller.sync(m.options);await flush();assert.equal(calls,2);m.controller.sync({...m.options,dialogOpen:true});assert.equal(stops,2);assert.equal(m.button.disabled,true);
 m.controller.sync({...m.options,saveData:true});await flush();assert.equal(calls,2);m.controller.destroy();assert.equal(m.button.removed,true);
});
test("stale asynchronous load cannot attach after route cancellation",async()=>{
 let resolve,signal,stops=0;const m=setup((c,s,sg)=>{signal=sg;return new Promise(r=>resolve=r)});
 m.controller.toggle();m.controller.sync(m.options);await flush();assert.equal(m.stage.dataset.model3d,"loading");
 m.controller.sync({...m.options,ships:[],elements:[]});assert.equal(signal.aborted,true);resolve(()=>stops++);await flush();assert.equal(stops,1);assert.equal(m.stage.dataset.model3d,undefined);
 m.controller.destroy();
});
test("failed renderer remains on exact 2D and does not retry every route sync",async()=>{
 let calls=0;const m=setup(async()=>{calls++;throw Error("bad")});m.controller.toggle();m.controller.sync(m.options);await flush();
 assert.equal(m.stage.dataset.model3d,"unavailable");m.controller.sync(m.options);await flush();assert.equal(calls,1);
 m.controller.toggle();m.controller.sync(m.options);assert.equal(m.stage.dataset.model3d,undefined);
 m.controller.toggle();m.controller.sync(m.options);await flush();assert.equal(calls,2);m.controller.destroy();
});

test("empty release registry clearly reports no admitted model and never calls loader",async()=>{
 let calls=0;const button={setAttribute(){},remove(){}},controller=createTraffic3d({button,index:{},load:async()=>{calls++;}});controller.toggle();controller.sync({ships,elements:[{dataset:{}}],enabled:true});await flush();assert.equal(button.hidden,false);assert.equal(button.disabled,true);assert.match(button.textContent,/aucun modèle admis/);assert.equal(calls,0);controller.destroy();
});
