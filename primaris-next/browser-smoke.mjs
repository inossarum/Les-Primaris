// Isolated browser smoke: static assets from the exact checkout; all private APIs deny access.
import {createServer} from "node:http";
import {createHash} from "node:crypto";
import {readFile,mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join,resolve,extname,sep} from "node:path";
import {spawn} from "node:child_process";
import assert from "node:assert/strict";
import {setTimeout as sleep} from "node:timers/promises";
import {NAV,SHIPS} from "./public/model.mjs";
import {makeGlb} from "./ship-3d-fixture.mjs";
const root=resolve(process.env.PRIMARIS_STATIC_ROOT||"public");
const mime={".html":"text/html; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".svg":"image/svg+xml",".webp":"image/webp",".png":"image/png",".ico":"image/x-icon"};
const headers=Object.fromEntries((await readFile(join(root,"_headers"),"utf8")).split("\n").filter(l=>/^  [\w-]+:/.test(l)).map(l=>{const i=l.indexOf(":");return [l.slice(2,i),l.slice(i+1).trim()];}));
const missing=new Set();const requests=[];const faults=new Map();const injected=[];
// Synthetic QA-only release override, served exclusively by this ephemeral local test server.
const trafficFixtureMode=process.argv.includes("--space-traffic-3d-only");
const trafficFixture=trafficFixtureMode?Buffer.from(makeGlb()):null;
const trafficFixturePath="/fankit-models/carrack-lod.glb";
const trafficFixtureIndex=trafficFixture?{carrack:{lod:{path:trafficFixturePath,bytes:trafficFixture.length,sha256:createHash("sha256").update(trafficFixture).digest("hex")}}}:null;
const server=createServer(async(req,res)=>{
 try{
  const path=decodeURIComponent(new URL(req.url,"http://127.0.0.1").pathname);
  requests.push({path,method:req.method});
  const fault=faults.get(path);if(fault){injected.push({path,...fault});if(fault.delay)await sleep(fault.delay);if(fault.status){res.writeHead(fault.status,{"Cache-Control":"no-store"});return res.end("Injected test failure");}}
  if(trafficFixtureMode&&path==="/ship-3d-index.mjs"){res.writeHead(200,{...headers,"Content-Type":mime[".mjs"]});return res.end("export const SHIP_MODELS=Object.freeze("+JSON.stringify(trafficFixtureIndex)+");");}
  if(trafficFixtureMode&&path===trafficFixturePath){res.writeHead(200,{...headers,"Content-Type":"model/gltf-binary"});return res.end(trafficFixture);}
  if(path.startsWith("/api/")){res.writeHead(401,{"Content-Type":"application/json","Cache-Control":"no-store"});return res.end('{"error":"authentication_required"}');}
  const file=resolve(root,"."+ (path==="/"?"/index.html":path));
  if(!file.startsWith(root+sep)){res.writeHead(403);return res.end();}
  const b=await readFile(file);res.writeHead(200,{...headers,"Content-Type":mime[extname(file)]||"application/octet-stream"});res.end(b);
 }catch{missing.add(req.url);res.writeHead(404);res.end("Not found");}
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const origin="http://127.0.0.1:"+server.address().port;
const profile=await mkdtemp(join(tmpdir(),"primaris-browser-"));
const chrome=spawn(process.env.CHROME_BIN||"google-chrome",["--headless=new","--no-sandbox","--disable-dev-shm-usage","--disable-background-networking","--no-first-run","--no-default-browser-check","--remote-debugging-address=127.0.0.1","--remote-debugging-port=0","--user-data-dir="+profile,"about:blank"],{stdio:["ignore","ignore","pipe"]});
let spawnError,chromeExit=null,chromeLog="";chrome.on("error",e=>spawnError=e);chrome.on("exit",(code,signal)=>chromeExit={code,signal});chrome.stderr.setEncoding("utf8");chrome.stderr.on("data",s=>chromeLog=(chromeLog+s).slice(-6000));
let ws;
const failures=[],exceptions=[],pending=new Map();let seq=0,passed=0;
const probe=async(fn,ms=8000)=>{const end=Date.now()+ms;while(Date.now()<end){if(spawnError)throw spawnError;try{const v=await fn();if(v)return v;}catch{}await sleep(100);}throw Error("probe timeout");};
try{
 const port=await probe(async()=>{if(chromeExit)throw Error("Chrome exited");const m=chromeLog.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//);if(m)return Number(m[1]);return Number((await readFile(join(profile,"DevToolsActivePort"),"utf8")).split("\n")[0]);},25000).catch(e=>{throw Error("Chromium startup: "+e.message+" exit="+JSON.stringify(chromeExit)+" stderr="+chromeLog);});
 const target=await probe(async()=>(await (await fetch("http://127.0.0.1:"+port+"/json/list")).json()).find(x=>x.type==="page"));
 ws=new WebSocket(target.webSocketDebuggerUrl);
 await new Promise((ok,no)=>{ws.addEventListener("open",ok,{once:true});ws.addEventListener("error",no,{once:true});});
 ws.addEventListener("message",ev=>{const p=JSON.parse(ev.data);if(p.id){const f=pending.get(p.id);if(f){pending.delete(p.id);p.error?f.reject(Error(p.error.message)):f.resolve(p.result);}}else if(p.method==="Runtime.exceptionThrown")exceptions.push(p.params.exceptionDetails.exception?.description||p.params.exceptionDetails.text);});
 const call=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;const t=setTimeout(()=>{pending.delete(id);reject(Error("CDP timeout "+method));},10000);pending.set(id,{resolve:v=>{clearTimeout(t);resolve(v)},reject:e=>{clearTimeout(t);reject(e)}});ws.send(JSON.stringify({id,method,params}));});
 const evaluate=async(expression)=>{const r=await call("Runtime.evaluate",{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
 const check=async(name,fn)=>{try{await fn();passed++;console.log("BROWSER_PASS "+name);}catch(e){failures.push({name,error:e.message});console.log("BROWSER_FAIL "+name+" "+e.message);}};
 const go=async(id)=>{await evaluate("location.hash="+JSON.stringify("#/"+id));await probe(()=>evaluate("document.body.dataset.route==="+JSON.stringify(id.split("?")[0])));await sleep(160);};
 const ready=async(id)=>{const selectors={flottes:"#results button[data-action=ship]",carrieres:".career-job",communaute:"[data-com=load], [data-community-load]",missions:"[data-op=load], [data-academy-load]",profil:"#remote-member [data-remote-status], #recruit-candidate [data-recruit-status]",hangar:"#remote-member [data-remote-status]",administration:"[data-admin-load], #recruit-admin [data-recruit-status]"};const required=selectors[id]?.split(", ");if(required)await probe(()=>evaluate("["+required.map(x=>"!!document.querySelector("+JSON.stringify(x)+")").join(",")+"].every(Boolean)"));};
 await call("Runtime.enable");await call("Page.enable");await call("Network.enable");
 if(!process.argv.includes("--space-traffic-live-only"))await call("Network.setBlockedURLs",{urls:["https://*"]});
 await call("Page.navigate",{url:origin+"/"});
 await probe(()=>evaluate('document.querySelectorAll("#navigation a").length===11'));
 if(trafficFixtureMode){
 const count=path=>requests.filter(x=>x.path===path).length;
 const snapshot=()=>evaluate('(()=>{const b=document.querySelector("[data-traffic-3d-toggle]");const c=document.querySelector(".traffic-glb-canvas");const s=document.querySelector("[data-model-id=carrack]");return {hidden:b?.hidden,pressed:b?.getAttribute("aria-pressed"),state:s?.dataset.model3d,count:document.querySelectorAll(".traffic-glb-canvas").length,triangles:Number(c?.dataset.triangles||0),yaw:Number(c?.dataset.yaw||0),image:s?.querySelector("img")?.getAttribute("src")};})()');
 await call("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"no-preference"}]});
 await call("Emulation.setDeviceMetricsOverride",{width:1440,height:900,deviceScaleFactor:1,mobile:false});
 await go("accueil");
 await check("fixture registry advertises 3D without downloading geometry before opt-in",async()=>{
  await probe(async()=>{const v=await snapshot();return v.hidden===false&&v.pressed==="false"});
  assert.equal(count(trafficFixturePath),0);assert.equal(count("/ship-viewer.bundle.mjs"),0);assert.equal(count("/ship-3d-index.mjs"),0);assert.equal(count("/space-traffic-3d.mjs"),0);
 });
 await check("explicit opt-in draws actual synthetic geometry in a single transparent lane",async()=>{
  await evaluate('document.querySelector("[data-traffic-3d-toggle]").click()');
  await probe(async()=>{const v=await snapshot();return v.state==="ready"&&v.triangles===4&&v.count===1},15000);
  const a=await snapshot();await sleep(300);const b=await snapshot();assert.notEqual(a.yaw,b.yaw);assert.equal(b.count,1);assert.equal(count(trafficFixturePath),1);
 });
 await check("pause disposes renderer and opt-in can recover",async()=>{
  await evaluate('document.querySelector("[data-traffic-toggle]").click()');await probe(async()=>{const v=await snapshot();return v.count===0&&!v.state});
  await evaluate('document.querySelector("[data-traffic-toggle]").click()');await probe(async()=>{const v=await snapshot();return v.state==="ready"&&v.triangles===4},15000);
 });
 await check("switching to a route without admitted ships disposes canvas",async()=>{
  await go("missions");await ready("missions");await probe(async()=>{const v=await snapshot();return v.count===0&&v.hidden===true});
  await go("accueil");await probe(async()=>{const v=await snapshot();return v.count===1&&v.state==="ready"},15000);
 });
 await check("opening details avoids simultaneous WebGL contexts",async()=>{
  await evaluate('document.querySelector("#detail").showModal()');await probe(async()=>{const v=await snapshot();return v.count===0&&!v.state});
  await evaluate('document.querySelector("#detail").close()');await probe(async()=>{const v=await snapshot();return v.state==="ready"&&v.count===1},15000);
 });
 await check("mobile and reduced motion stop the optional renderer",async()=>{
  await call("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:false});await probe(async()=>{const v=await snapshot();return v.count===0&&v.hidden===true});
  await call("Emulation.setDeviceMetricsOverride",{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await probe(async()=>{const v=await snapshot();return v.count===1&&v.state==="ready"},15000);
  await call("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"}]});await probe(async()=>{const v=await snapshot();return v.count===0&&!v.state});
  await call("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"no-preference"}]});await probe(async()=>{const v=await snapshot();return v.count===1&&v.state==="ready"},15000);
 });
 await check("explicit opt-out and reload never retain canvas",async()=>{
  await evaluate('document.querySelector("[data-traffic-3d-toggle]").click()');await probe(async()=>{const v=await snapshot();return v.count===0&&v.pressed==="false"&&!v.state});
  const before=count(trafficFixturePath);await call("Page.reload");await probe(async()=>{const v=await snapshot();return v.hidden===false&&v.pressed==="false"&&v.count===0});
  assert.equal(count(trafficFixturePath),before);
 });
 await check("no APIs or unknown assets; synthetic fixture only",()=>{assert.equal(requests.filter(x=>x.path.startsWith("/api/")).length,0);assert.deepEqual(exceptions,[]);assert.deepEqual([...missing].filter(x=>x!=="/favicon.ico"),[]);});
 }else if(process.argv.includes("--space-traffic-live-only")){
 // This mode deliberately tests the exact external media, without copying files into Git.
 const {TRAFFIC_SHIPS}=await import("./public/space-traffic.mjs");
 await call("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"no-preference"}]});
 await call("Emulation.setDeviceMetricsOverride",{width:1440,height:900,deviceScaleFactor:1,mobile:false});
 const read=()=>evaluate('(()=>[...document.querySelectorAll(".space-traffic-ship")].map(e=>{const i=e.querySelector("img");return {id:e.dataset.modelId,slug:e.dataset.ship,state:e.dataset.image,src:i.getAttribute("src"),width:i.naturalWidth,height:i.naturalHeight,visible:getComputedStyle(e).visibility==="visible"&&!i.hidden};}))()');
 const seen=new Map();
 for(const route of ["accueil","organisation","carrieres"]){
  await go(route);await ready(route);
  try{await probe(async()=>{const v=await read();return v.length>0&&v.every(x=>["ready","unavailable"].includes(x.state));},18000);}catch{}
  for(const entry of await read())seen.set(entry.id,entry);
 }
 for(const ship of TRAFFIC_SHIPS)await check("live exact thumbnail "+ship.name,()=>{
  const entry=seen.get(ship.id);console.log("TRAFFIC_LIVE "+JSON.stringify({id:ship.id,state:entry?.state||"missing",width:entry?.width||0,height:entry?.height||0,visible:entry?.visible||false}));
  assert.ok(entry,"not visited");assert.equal(entry.slug,ship.slug);assert.equal(entry.src,ship.url);assert.equal(entry.state,"ready");assert.ok(entry.width>0&&entry.height>0&&entry.visible,"source image did not decode");
 });
 for(const [route,name] of [["accueil","Seraphim Station"],["organisation","Everus Harbor"],["carrieres","Port Tressler"],["marche","Baijini Point"]])await check("live station "+name,async()=>{
  await go(route);await ready(route);
  const readStation=()=>evaluate('(()=>{const i=document.querySelector("#view img[data-station-image]");const c=document.querySelector("#view .station-credit");return i?{state:i.dataset.stationState,width:i.naturalWidth,height:i.naturalHeight,opacity:getComputedStyle(i).opacity,credit:c?.textContent}:null;})()');
  try{await probe(async()=>{const v=await readStation();return v?.state==="ready"||v?.state==="unavailable"},18000);}catch{}
  const v=await readStation();console.log("STATION_LIVE "+JSON.stringify({name,...v}));
  assert.equal(v?.state,"ready");assert.ok(v.width>0&&v.height>0);assert.equal(v.opacity,"1");assert.ok(v.credit.includes(name));
 });
 await check("live station drift honors pause, mobile and reduced motion",async()=>{
  await go("accueil");await ready("accueil");await probe(()=>evaluate('document.querySelector(".public-hero>.station-backdrop")?.dataset.stationState==="ready"'),18000);
  const scene=()=>evaluate('(()=>{const h=document.querySelector(".public-hero"),i=h.querySelector(".station-backdrop"),s=getComputedStyle(i);return {layers:[getComputedStyle(h.querySelector(".hero-scene")).zIndex,s.zIndex,getComputedStyle(h.querySelector(".space-traffic")).zIndex,getComputedStyle(h.querySelector(".hero-shade")).zIndex],name:s.animationName,play:s.animationPlayState,opacity:s.opacity}})()');
  let s=await scene();assert.deepEqual(s.layers,["-4","-3","-2","-1"]);assert.equal(s.name,"primaris-station-drift");assert.equal(s.play,"running");
  await evaluate('document.querySelector("[data-traffic-toggle]").click()');await probe(async()=> (await scene()).play==="paused");
  await evaluate('document.querySelector("[data-traffic-toggle]").click()');await probe(async()=> (await scene()).play==="running");
  await call("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"}]});await probe(async()=> (await scene()).name==="none");
  await call("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"no-preference"}]});
  await call("Emulation.setDeviceMetricsOverride",{width:320,height:740,deviceScaleFactor:1,mobile:false});await probe(async()=> (await scene()).name==="none");assert.equal((await scene()).opacity,"1");
  await call("Emulation.setDeviceMetricsOverride",{width:1440,height:900,deviceScaleFactor:1,mobile:false});
 });
 await check("no fictional silhouette or automatic model transfer",async()=>{
  assert.equal(await evaluate('document.querySelectorAll(".space-traffic-silhouette").length'),0);
  assert.equal(requests.filter(x=>x.path.endsWith(".glb")||x.path.includes("ship-viewer.bundle")||x.path.startsWith("/api/")).length,0);
  assert.deepEqual(exceptions,[]);assert.deepEqual([...missing].filter(x=>x!=="/favicon.ico"),[]);
 });
 }else if(process.argv.includes("--holoviewer-local-only")){
 const asset=process.env.PRIMARIS_LOCAL_CARRACK_GLB;if(!asset)throw Error("Set PRIMARIS_LOCAL_CARRACK_GLB to privately qualified Carrack GLB");
 await check("candidate reference not preloaded",async()=>{await go("flottes");await ready("flottes");await evaluate('(()=>{const q=document.querySelector("#query");q.value="Carrack";q.dispatchEvent(new Event("input",{bubbles:true}));})()');await probe(()=>evaluate('!!document.querySelector("button[data-action=ship][data-id=carrack]")'));await evaluate('document.querySelector("button[data-action=ship][data-id=carrack]").click()');assert.equal(requests.filter(x=>x.path.includes("holoviewer-candidates")).length,0);});
 await check("Carrack reference explicitly distinguished from integrated model",async()=>{await evaluate('document.querySelector("#detail button[data-ship3d-open]").click()');await probe(()=>evaluate('!!document.querySelector("#detail input[type=file]")'));assert.ok(await evaluate('document.querySelector("[data-ship3d-source]").textContent.includes("non intégré")'));assert.equal(await evaluate('document.querySelector("[data-holoviewer-reference]").getAttribute("href")'),"https://www.reddit.com/r/starcitizen/comments/1tmimsy/rsi_3d_model_download_links_odin_model_added/");assert.equal(requests.filter(x=>x.path.endsWith(".glb")||x.path.includes("ship-viewer.bundle")).length,0);});
 await check("actual local RSI Carrack draws 187336 triangles without server upload",async()=>{const {root:dom}=await call("DOM.getDocument");const {nodeId}=await call("DOM.querySelector",{nodeId:dom.nodeId,selector:"#detail input[type=file]"});assert.ok(nodeId);await call("DOM.setFileInputFiles",{nodeId,files:[asset]});await probe(()=>evaluate('Number(document.querySelector("#detail canvas")?.dataset.triangles)===187336'),30000);assert.ok(await evaluate('document.querySelector("[data-ship3d-source]").textContent.includes("identité non vérifiée")'));});
 await check("closing local Carrack viewer cleans resources without API or model downloads",async()=>{await evaluate('document.querySelector("#closeDialog").click()');await probe(()=>evaluate('!document.querySelector("#detail canvas")'));assert.equal(requests.filter(x=>x.path.startsWith("/api/")||x.path.endsWith(".glb")).length,0);assert.deepEqual(exceptions,[]);assert.deepEqual([...missing].filter(x=>x!=="/favicon.ico"),[]);});
 if(process.env.PRIMARIS_LOCAL_HOLOVIEWER_PACK){
  const folder=resolve(process.env.PRIMARIS_LOCAL_HOLOVIEWER_PACK),manifest=JSON.parse(await readFile(join(folder,"manifest.json"),"utf8"));
  for(const item of manifest.results.filter(x=>x.status==="LOCAL_CONVERSION_PASS_RIGHTS_PENDING")){await check("local priority model "+item.id,async()=>{
   if(await evaluate('document.querySelector("#detail").open'))await evaluate('document.querySelector("#closeDialog").click()');await go("accueil");await go("flottes");await ready("flottes");
   const q=SHIPS.find(x=>x.id===item.id)?.name;assert.ok(q,"Missing exact catalog identity");
   await evaluate("(()=>{const q=document.querySelector('#query');q.value="+JSON.stringify(q)+";q.dispatchEvent(new Event('input',{bubbles:true}));})()");
   const sel='button[data-action=ship][data-id="'+item.id+'"]';await probe(()=>evaluate("!!document.querySelector("+JSON.stringify(sel)+")"));
   await evaluate("document.querySelector("+JSON.stringify(sel)+").click()");await evaluate('document.querySelector("#detail button[data-ship3d-open]").click()');
   await probe(()=>evaluate('!!document.querySelector("#detail input[type=file]")'));
   const {root:dom}=await call("DOM.getDocument"),{nodeId}=await call("DOM.querySelector",{nodeId:dom.nodeId,selector:"#detail input[type=file]"});
   assert.ok(nodeId);await call("DOM.setFileInputFiles",{nodeId,files:[join(folder,item.id+".glb")]});
   await probe(()=>evaluate('Number(document.querySelector("#detail canvas")?.dataset.triangles)==='+item.triangles),30000);
   assert.ok(await evaluate('document.querySelector("[data-ship3d-source]").textContent.includes("identité non vérifiée")'));
   await evaluate('document.querySelector("#closeDialog").click()');await probe(()=>evaluate('!document.querySelector("#detail canvas")'));
  });}
  await check("priority pack did not upload or request models from server",()=>{assert.equal(requests.filter(x=>x.path.startsWith("/api/")||x.path.endsWith(".glb")).length,0);assert.deepEqual(exceptions,[]);assert.deepEqual([...missing].filter(x=>x!=="/favicon.ico"),[]);});
 }
 }else if(process.argv.includes("--fankit-lod-only")){
 const assets=()=>requests.filter(x=>x.path.endsWith(".glb"));
 const cases=JSON.parse(await readFile(join(root,"fankit-models","manifest.json"),"utf8")).entries;
 await call("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:false});
 const open=async item=>{await go("flottes");await ready("flottes");await evaluate("(()=>{const q=document.querySelector('#query');q.value="+JSON.stringify(item.query)+";q.dispatchEvent(new Event('input',{bubbles:true}));})()");const sel='button[data-action=ship][data-id="'+item.id+'"]';await probe(()=>evaluate("!!document.querySelector("+JSON.stringify(sel)+")"));const before=assets().length;await evaluate("document.querySelector("+JSON.stringify(sel)+").click()");assert.equal(assets().length,before);await evaluate('document.querySelector("#detail button[data-ship3d-open]").click()');await probe(()=>evaluate('Number(document.querySelector("#detail canvas")?.dataset.triangles)>0'),30000);return before;};
 const cutlass=cases.find(x=>x.id==="cutlass");
 await check("mobile loads lightweight mesh only, then full on explicit selection",async()=>{const before=await open(cutlass);assert.equal(assets().at(-1).path,"/fankit-models/cutlass-lod.glb");assert.equal(assets().length,before+1);assert.equal(Number(await evaluate('document.querySelector("#detail canvas").dataset.triangles')),cutlass.lod.triangles);await evaluate('document.querySelector("[data-ship3d-full]").click()');await probe(()=>evaluate('Number(document.querySelector("#detail canvas")?.dataset.triangles)==='+cutlass.triangles),30000);assert.equal(assets().at(-1).path,"/fankit-models/cutlass.glb");await evaluate('document.querySelector("#closeDialog").click()');await probe(()=>evaluate('!document.querySelector("#detail canvas")'));});
 if(cases.every(x=>x.lod)){for(const item of cases.filter(x=>x.id!=="cutlass")){await check("mobile LOD "+item.id,async()=>{const before=await open(item);assert.equal(assets().length,before+1);assert.equal(assets().at(-1).path,"/fankit-models/"+item.id+"-lod.glb");assert.equal(Number(await evaluate('document.querySelector("#detail canvas").dataset.triangles')),item.lod.triangles);await evaluate('document.querySelector("#closeDialog").click()');await probe(()=>evaluate('!document.querySelector("#detail canvas")'));});}}
 await check("no private API requests or missing resources",()=>{assert.equal(requests.filter(x=>x.path.startsWith("/api/")).length,0);assert.deepEqual(exceptions,[]);assert.deepEqual([...missing].filter(x=>x!=="/favicon.ico"),[]);});
 }else if(process.argv.includes("--fankit-only")){
 const assets=()=>requests.filter(x=>x.path.endsWith(".glb"));
 const cases=JSON.parse(await readFile(join(root,"fankit-models","manifest.json"),"utf8")).entries;
 await check("Fankit assets not requested at home or fleet listing",async()=>{await go("flottes");await ready("flottes");assert.equal(assets().length,0);});
 for(const item of cases){await check("official model "+item.id,async()=>{
  await go("flottes");await ready("flottes");await evaluate("(()=>{const q=document.querySelector('#query');q.value="+JSON.stringify(item.query)+";q.dispatchEvent(new Event('input',{bubbles:true}));})()");
  const sel='button[data-action=ship][data-id="'+item.id+'"]';await probe(()=>evaluate("!!document.querySelector("+JSON.stringify(sel)+")"));
  const before=assets().length;await evaluate("document.querySelector("+JSON.stringify(sel)+").click()");assert.equal(assets().length,before);
  await evaluate('document.querySelector("#detail button[data-ship3d-open]").click()');
  await probe(()=>evaluate('Number(document.querySelector("#detail canvas")?.dataset.triangles)>0'),30000);
  assert.equal(assets().length,before+1);assert.equal(assets().at(-1).path,"/fankit-models/"+item.id+".glb");
  assert.equal(Number(await evaluate('document.querySelector("#detail canvas").dataset.triangles')),item.triangles);
  assert.ok(await evaluate('document.querySelector("#detail [data-ship3d-panel]").textContent.includes("Cloud Imperium Rights")'));
  await evaluate('document.querySelector("#closeDialog").click()');await probe(()=>evaluate('!document.querySelector("#detail canvas")'));
 });}
 await check("no API requests or missing assets",()=>{assert.equal(requests.filter(x=>x.path.startsWith("/api/")).length,0);assert.deepEqual(exceptions,[]);assert.deepEqual([...missing].filter(x=>x!=="/favicon.ico"),[]);});
 }else if(process.argv.includes("--space-traffic-only")){
 const state=()=>evaluate('(()=>{const l=document.querySelector(".space-traffic");const b=document.querySelector("[data-traffic-toggle]");return l&&b?{count:document.querySelectorAll(".space-traffic").length,parent:l.parentElement.className,route:l.dataset.route,hidden:l.hidden,aria:l.getAttribute("aria-hidden"),ships:l.children.length,pointer:getComputedStyle(l).pointerEvents,pressed:b.getAttribute("aria-pressed"),disabled:b.disabled,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,images:[...l.querySelectorAll("img")].map(x=>({source:x.getAttribute("src"),referrer:x.referrerPolicy,hidden:x.hidden})),fallback:[...l.children].map(x=>x.dataset.image)}:null;})()');
 await call("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"no-preference"}]});
 await call("Emulation.setDeviceMetricsOverride",{width:1440,height:900,deviceScaleFactor:1,mobile:false});
 await check("home traffic is isolated in the panoramic hero",async()=>{
  await go("accueil");await probe(async()=>{const s=await state();return s?.route==="accueil"&&s.ships===4});
  const s=await state();assert.equal(s.count,1);assert.match(s.parent,/public-hero/);assert.equal(s.aria,"true");assert.equal(s.pointer,"none");assert.equal(s.hidden,false);
  const a=await evaluate('document.querySelector(".space-traffic-ship").getAnimations()[0]?.currentTime');await sleep(250);
  const b=await evaluate('document.querySelector(".space-traffic-ship").getAnimations()[0]?.currentTime');assert.ok(Number.isFinite(a)&&b>a,"animation did not advance");
 });
 await check("blocked external thumbnails never substitute invented ships",async()=>{
  await probe(async()=>{const s=await state();return s?.fallback.length===4&&s.fallback.every(x=>x==="unavailable")});
  const s=await state();assert.ok(s.images.every(x=>x.hidden&&x.referrer==="no-referrer"&&/^https:\/\/(?:api\.)?fleetyards\.net\//.test(x.source)));
  assert.equal(await evaluate('document.querySelectorAll(".space-traffic-silhouette").length'),0);assert.ok(await evaluate('[...document.querySelectorAll(".space-traffic-ship")].every(e=>getComputedStyle(e).visibility==="hidden"&&!!e.dataset.modelId)'));
 });
 for(const [id] of NAV)await check("traffic route "+id,async()=>{
  await go(id);await ready(id);await probe(async()=>{const s=await state();return s?.route===id&&s.ships>0});
  const s=await state();assert.equal(s.count,1);assert.ok(s.ships<=4);assert.ok(s.overflow<=2);assert.equal(s.pointer,"none");
  if(["profil","administration"].includes(id))assert.equal(s.ships,1);
 });
 await check("cinematic flight has depth, direction and interpolated keyframes",async()=>{
  await go("accueil");await probe(async()=>{const s=await state();return s?.route==="accueil"&&s.ships===4});
  const v=await evaluate('(()=>[...document.querySelectorAll(".space-traffic-ship")].map(e=>({depth:e.dataset.depth,direction:e.dataset.direction,keyframes:e.getAnimations()[0]?.effect.getKeyframes().length,animation:getComputedStyle(e).animationName,transform:getComputedStyle(e).transform})))()');
  assert.equal(new Set(v.map(x=>x.depth)).size,3);assert.equal(new Set(v.map(x=>x.direction)).size,2);assert.ok(v.every(x=>x.keyframes>=5&&["primaris-station-approach","primaris-station-departure"].includes(x.animation)&&x.transform!=="none"));
 });
 for(const [id] of NAV.filter(row=>row[0]!=="accueil"))await check("contextual page navigation "+id,async()=>{
  await go(id);await ready(id);
  const p=await evaluate('(()=>{const h=document.querySelector("#view .page-title");return h?{tone:h.dataset.scene,heading:h.querySelector("h1")?.textContent,index:h.querySelector(".page-title-index")?.textContent,links:[...h.querySelectorAll(".page-title-links a")].map(a=>a.getAttribute("href"))}:null;})()');
  assert.ok(p?.tone&&p.heading&&p.index?.includes("/ 11"));assert.equal(p.links.length,2);assert.ok(p.links.every(x=>x!=="#/"+id&&NAV.some(row=>x==="#/"+row[0])));
 });
 await check("route scenery is local, static and independent of traffic",async()=>{
  for(const [id,asset] of [["flottes","fleet.svg"],["carrieres","frontier.svg"],["marche","horizon.svg"],["encyclopedie",null],["profil",null]]){
   await go(id);await ready(id);
   const v=await evaluate('(()=>{const e=document.querySelector("#view .page-title");const s=getComputedStyle(e,"::before");return {bg:s.backgroundImage,pointer:s.pointerEvents,animation:s.animationName}})()');
   if(asset)assert.ok(v.bg.includes(asset));else assert.ok(!v.bg.includes("url("));if(id==="encyclopedie")assert.ok((v.bg.match(/radial-gradient/g)||[]).length>=2);
   assert.equal(v.pointer,"none");assert.equal(v.animation,"none");
  }
 });
 await check("exact station photo and source credit remain independent of flight",async()=>{
  for(const [id,name] of Object.entries({"accueil":"Seraphim Station","organisation":"Everus Harbor","carrieres":"Port Tressler","flottes":"Seraphim Station","missions":"Everus Harbor","hangar":"Port Tressler","marche":"Baijini Point","communaute":"Baijini Point"})){
   await go(id);await ready(id);
   const v=await evaluate('(()=>{const e=document.querySelector("#view img[data-station-image]");const c=document.querySelector("#view .station-credit");return {count:document.querySelectorAll("#view img[data-station-image]").length,source:e?.getAttribute("src"),referrer:e?.referrerPolicy,credit:c?.textContent,pointer:e?getComputedStyle(e).pointerEvents:null}})()');
   assert.equal(v.count,1);assert.ok(v.credit.includes(name));await probe(()=>evaluate('document.querySelector("#view img[data-station-image]")?.dataset.stationState==="unavailable"'));assert.equal(await evaluate('getComputedStyle(document.querySelector("#view img[data-station-image]")).opacity'),"0");assert.equal(v.referrer,"no-referrer");assert.equal(v.pointer,"none");assert.ok(v.source.startsWith("https://media.starcitizen.tools/")||v.source.startsWith("https://cdn.star-citizen.wiki/"));
  }
  await go("profil");await ready("profil");assert.equal(await evaluate('document.querySelectorAll("#view img[data-station-image]").length'),0);
 });
 await check("station media, traffic and text have deterministic stacking and failure fallback",async()=>{
  await go("flottes");await ready("flottes");await probe(()=>evaluate('!!document.querySelector(".page-title > .space-traffic")'));
  const v=await evaluate('(()=>{const h=document.querySelector(".page-title");const i=h.querySelector(".station-backdrop"),l=h.querySelector(".space-traffic"),c=h.querySelector(".station-credit");return {layers:[getComputedStyle(h,"::before").zIndex,getComputedStyle(i).zIndex,getComputedStyle(l).zIndex,getComputedStyle(h,"::after").zIndex],pointer:getComputedStyle(h,"::after").pointerEvents,credit:getComputedStyle(c).backgroundColor,opacity:getComputedStyle(i).opacity}})()');
  assert.deepEqual(v.layers,["-4","-3","-2","-1"]);assert.equal(v.pointer,"none");assert.equal(v.credit,"rgb(11, 21, 33)");assert.equal(v.opacity,"0");
 });
 await check("contextual shortcut actually navigates",async()=>{
  await go("flottes");await ready("flottes");await evaluate('document.querySelector(".page-title-links a").click()');await probe(()=>evaluate('document.body.dataset.route==="hangar"'));await ready("hangar");
 });
 await check("escort and convoy share timing and direction without additional ships",async()=>{
  await go("accueil");await probe(async()=>{const s=await state();return s?.route==="accueil"&&s.ships===4});
  const groups=await evaluate('(()=>[...document.querySelectorAll(".space-traffic-ship")].map(e=>{const s=getComputedStyle(e);return {group:e.dataset.formation,slot:e.dataset.slot,direction:e.dataset.direction,time:s.animationDuration,delay:s.animationDelay,reverse:s.animationDirection,left:s.left,top:s.top}}))()');
  for(const name of ["escort","convoy"]){const pair=groups.filter(x=>x.group===name);assert.equal(pair.length,2);assert.equal(pair[0].direction,pair[1].direction);assert.equal(pair[0].time,pair[1].time);assert.equal(pair[0].delay,pair[1].delay);assert.equal(pair[0].reverse,pair[1].reverse);assert.notEqual(pair[0].left,pair[1].left);}
  const escort=groups.filter(x=>x.group==="escort"),convoy=groups.filter(x=>x.group==="convoy");
  assert.ok(escort.every(x=>x.time==="56s"&&x.reverse==="normal"));
  assert.ok(convoy.every(x=>x.time==="72s"&&x.reverse==="reverse"));
  assert.ok(Math.max(...escort.map(x=>parseFloat(x.top)))<Math.min(...convoy.map(x=>parseFloat(x.top))));
 });
 await check("station traffic shares header clipping and real approach/departure scale curves",async()=>{
  for(const id of ["flottes","hangar","carrieres","marche"]){
   await go(id);await ready(id);await probe(()=>evaluate('!!document.querySelector("#view .page-title > .space-traffic")'));
   const v=await evaluate('(()=>[...document.querySelectorAll(".page-title > .space-traffic > .space-traffic-ship")].map(e=>{const a=e.getAnimations()[0];const k=a?.effect.getKeyframes();return {maneuver:e.dataset.maneuver,direction:e.dataset.direction,name:a?.animationName,first:k?.[0]?.transform,last:k?.at(-1)?.transform,reverse:getComputedStyle(e).animationDirection};}))()');
   assert.ok(v.length>0&&v.length<=4);assert.ok(v.every(x=>["approach","departure"].includes(x.maneuver)&&x.first!==x.last&&x.name?.startsWith("primaris-station-")));
  }
  await go("profil");await ready("profil");assert.equal(await evaluate('document.querySelector(".space-traffic").parentElement.id'),"main");
 });
 await check("home convoy large hull passes in foreground without overlapping wing",async()=>{
  for(const width of [1440,1280]){
   await call("Emulation.setDeviceMetricsOverride",{width,height:900,deviceScaleFactor:1,mobile:false});await go("accueil");
   await probe(async()=>{const s=await state();return s?.route==="accueil"&&s.ships===4});
   const v=await evaluate(`(()=>{const l=document.querySelector(".public-hero>.space-traffic"),a=l.querySelector('[data-model-id="fy-orig-600i-explorer"]'),b=l.querySelector('[data-model-id="cutlass"]');const rect=e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}};for(const e of [a,b]){const n=e.getAnimations()[0],t=n.effect.getTiming();n.pause();n.currentTime=t.duration*1.45+t.delay;}const result={layer:rect(l),lead:rect(a),wing:rect(b),opacity:Number(getComputedStyle(a).opacity)};for(const e of [a,b])e.getAnimations()[0].play();return result;})()`);
   console.log("FLYBY_GEOMETRY "+JSON.stringify({width,...v}));
   assert.ok(v.lead.width>=width*.18,"large hull is not perceptibly foreground");
   assert.ok(v.lead.left>=v.layer.left+width*.48&&v.lead.right<=v.layer.right,"lead should be in right visual field");
   assert.ok(v.lead.top>=v.layer.top&&v.lead.bottom<=v.layer.bottom,"lead fits hero vertically");
   assert.ok(v.lead.right<=v.wing.left||v.wing.right<=v.lead.left||v.lead.bottom<=v.wing.top||v.wing.bottom<=v.lead.top,"formation hull rectangles overlap");
   assert.ok(v.opacity>=.6,"lead too faint");
  }
  await call("Emulation.setDeviceMetricsOverride",{width:1440,height:900,deviceScaleFactor:1,mobile:false});
 });
 await check("mobile traffic bounded at 320px with accessible pause",async()=>{
  await call("Emulation.setDeviceMetricsOverride",{width:320,height:740,deviceScaleFactor:1,mobile:false});await go("accueil");
  await probe(async()=>{const s=await state();return s?.route==="accueil"&&s.ships===2});
  const s=await state();assert.ok(s.overflow<=2);
  assert.ok(await evaluate('(()=>{const b=document.querySelector("[data-traffic-toggle]");return b.getBoundingClientRect().height>=44&&b.textContent.includes("Pause");})()'));
 });
 await check("pause persists through route changes and reload",async()=>{
  await evaluate('document.querySelector("[data-traffic-toggle]").click()');await probe(async()=>{const s=await state();return s?.hidden&&s.pressed==="true"});
  await go("flottes");await ready("flottes");assert.equal((await state()).hidden,true);
  await call("Page.reload");await probe(async()=>{const s=await state();return s?.route==="flottes"&&s.hidden&&s.pressed==="true"});
  await evaluate('document.querySelector("[data-traffic-toggle]").click()');await probe(async()=>{const s=await state();return s&&!s.hidden&&s.ships===2&&s.pressed==="false"});
 });
 await check("reduced motion stops traffic without losing navigation",async()=>{
  await call("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"}]});
  await probe(async()=>{const s=await state();return s?.hidden&&s.disabled});
  await go("carrieres");await ready("carrieres");assert.ok(await evaluate('!!document.querySelector(".career-job")'));
  await call("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"no-preference"}]});
  await probe(async()=>{const s=await state();return s?.route==="carrieres"&&!s.hidden&&!s.disabled});
 });
 await check("traffic never requests models, renderer, or private APIs",()=>{
  assert.equal(requests.filter(x=>x.path.endsWith(".glb")||x.path.includes("ship-viewer.bundle")||x.path.startsWith("/api/")).length,0);
  assert.deepEqual(exceptions,[]);assert.deepEqual([...missing].filter(x=>x!=="/favicon.ico"),[]);
 });
 await check("source-only 3D click explicitly reports no admitted geometry",async()=>{
  await call("Emulation.setDeviceMetricsOverride",{width:1440,height:900,deviceScaleFactor:1,mobile:false});await go("accueil");
  await probe(()=>evaluate('(()=>{const b=document.querySelector("[data-traffic-3d-toggle]");return b&&!b.hidden&&!b.disabled})()'));
  assert.equal(requests.filter(x=>x.path==="/ship-3d-index.mjs"||x.path==="/space-traffic-3d.mjs").length,0);
  await evaluate('document.querySelector("[data-traffic-3d-toggle]").click()');
  await probe(()=>evaluate('(()=>{const b=document.querySelector("[data-traffic-3d-toggle]");return b?.disabled&&b.textContent.includes("aucun modèle admis")})()'));
  assert.equal(requests.filter(x=>x.path.endsWith(".glb")||x.path.includes("ship-viewer.bundle")).length,0);
  assert.equal(await evaluate('document.querySelectorAll(".traffic-glb-canvas").length'),0);
 });
 }else if(process.argv.includes("--ship3d-availability-only")){
 // Source-only metadata: this mode does not qualify staged release models.
 const {SHIP_MODELS}=await import("./public/ship-3d-index.mjs");
 assert.equal(Object.keys(SHIP_MODELS).length,0,"Use the source-only checkout");
 const cases=[
  ["fy-orig-600i-explorer","Source Fankit qualifiée hors ligne."],
  ["fy-orig-100i","Qualification technique locale documentée."],
  ["fy-rsi-aurora-mk-i-es","Référence partagée : géométrie propre à cette variante non vérifiée."],
  ["fy-anvl-f7a-hornet-mk-i","Qualification individuelle non documentée dans le registre publié."],
  ["fy-orig-600i-executive-edition","Piste de source identifiée, fichier 3D non qualifié."],
  ["fy-argo-atls-ikti-akuma","Aucune source 3D exacte identifiée dans le registre."],
  ["fy-misc-starfarer-gemini","Modèle rejeté aux contrôles de qualification."]
 ];
 const metadata="/ship-3d-availability.mjs";
 const count=path=>requests.filter(x=>x.path===path).length;
 const noModels=()=>assert.equal(requests.filter(x=>x.path.endsWith(".glb")||x.path.includes("ship-viewer.bundle")||x.path.startsWith("/api/")).length,0);
 const open=async id=>{
  if(await evaluate('document.querySelector("#detail").open'))await evaluate('document.querySelector("#closeDialog").click()');
  await go("flottes");await ready("flottes");
  const item=SHIPS.find(x=>x.id===id);assert.ok(item,"Missing catalog identity "+id);
  await evaluate("(()=>{const q=document.querySelector('#query');q.value="+JSON.stringify(item.name)+";q.dispatchEvent(new Event('input',{bubbles:true}));})()");
  const sel='button[data-action=ship][data-id="'+id+'"]';
  await probe(()=>evaluate("!!document.querySelector("+JSON.stringify(sel)+")"));
  await evaluate("document.querySelector("+JSON.stringify(sel)+").click()");
  await probe(()=>evaluate('document.querySelector("#detail").open'));
 };
 await call("Network.setCacheDisabled",{cacheDisabled:true});
 await check("availability metadata stays lazy on fleet and ship detail",async()=>{
  await open(cases[0][0]);assert.equal(count(metadata),0);assert.equal(count("/ship-3d-client.mjs"),0);noModels();
 });
 for(const [width,height] of [[1440,900],[390,844]]){
  await call("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor:1,mobile:false});
  for(const [id,prefix] of cases)await check("availability "+width+" "+id,async()=>{
   await open(id);
   await evaluate('document.querySelector("#detail button[data-ship3d-open]").click()');
   await probe(()=>evaluate('!!document.querySelector("#detail [data-ship3d-availability]:not([hidden])")'));
   const state=await evaluate('(()=>{const p=document.querySelector("#detail [data-ship3d-availability]");return {text:p.textContent,visible:!!p.getClientRects().length,local:!!document.querySelector("#detail input[type=file]"),canvas:!!document.querySelector("#detail canvas")};})()');
   assert.ok(state.text.startsWith(prefix),state.text);assert.match(state.text,/non intégré|Aucun modèle intégré/);
   assert.equal(state.visible,true);assert.equal(state.local,true);assert.equal(state.canvas,false);noModels();
  });
 }
 await check("metadata loaded once and no model downloaded",()=>{assert.equal(count(metadata),1);noModels();});
 await check("unavailable metadata keeps 2D and exposes retry",async()=>{
  await evaluate('document.querySelector("#closeDialog").click()');
  await go("accueil");
  faults.set(metadata,{status:503});
  try{
   await call("Page.reload",{ignoreCache:true});await probe(()=>evaluate('document.body.dataset.route==="accueil"&&document.querySelectorAll("#navigation a").length===11'));
   await open(cases[1][0]);
   await evaluate('document.querySelector("#detail button[data-ship3d-open]").click()');
   await probe(()=>evaluate('!!document.querySelector("#detail [data-ship3d-panel] [role=alert]")'));
   assert.ok(await evaluate('document.querySelector("#detail button[data-ship3d-open]").disabled&&!!document.querySelector("#detail figure")&&!document.querySelector("#detail [data-ship3d-panel]").hasAttribute("aria-busy")'));
   assert.ok(await evaluate('document.querySelector("#detail [data-ship3d-panel] [role=alert]").textContent.includes("Le visuel 2D reste accessible")&&!!document.querySelector("#detail button[data-action=reload-module]:not(:disabled)")'));
   assert.ok(injected.some(x=>x.path===metadata&&x.status===503));noModels();
  }finally{faults.delete(metadata);}
 });
 await check("explicit recovery action reloads and restores metadata",async()=>{
  const before=count("/");
  await evaluate('document.querySelector("#detail button[data-action=reload-module]").click()');
  await probe(()=>count("/")>before);await probe(()=>evaluate('document.body.dataset.route==="flottes"&&document.querySelectorAll("#navigation a").length===11'));await ready("flottes");
  await open(cases[1][0]);await evaluate('document.querySelector("#detail button[data-ship3d-open]").click()');
  await probe(()=>evaluate('document.querySelector("#detail [data-ship3d-availability]:not([hidden])")?.textContent.startsWith("Qualification technique locale documentée.")'));
  noModels();assert.deepEqual(exceptions,[]);assert.deepEqual([...missing].filter(x=>x!=="/favicon.ico"),[]);
 });
 }else if(process.argv.includes("--ship3d-only")){
 const viewerRequests=()=>requests.filter(x=>x.path.includes("ship-3d")||x.path.includes("ship-viewer"));
 await check("no 3D download before explicit use",async()=>{await go("flottes");await ready("flottes");await evaluate('document.querySelector("button[data-action=ship]").click()');assert.ok(await evaluate('document.querySelector("#detail").open'));assert.equal(viewerRequests().length,0);});
 await check("ship detail exposes local viewer without claiming official model",async()=>{assert.ok(await evaluate('!!document.querySelector("#detail button[data-ship3d-open]")'));await evaluate('document.querySelector("#detail button[data-ship3d-open]").click()');await probe(()=>evaluate('!!document.querySelector("#detail input[type=file]")'));assert.ok(await evaluate('document.querySelector("#detail [data-ship3d-panel]").textContent.includes("local")'));assert.equal(requests.filter(x=>x.path.includes("ship-viewer.bundle")).length,0);});
 const select=async(buffer)=>evaluate("(()=>{const input=document.querySelector('#detail input[type=file]');const dt=new DataTransfer();dt.items.add(new File([new Uint8Array("+JSON.stringify([...new Uint8Array(buffer)])+")],'fixture.glb'));input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));})()");
 await check("invalid file fails without renderer or upload",async()=>{await select(new ArrayBuffer(32));await probe(()=>evaluate('document.querySelector("[data-ship3d-status]")?.textContent.includes("refusé")'));assert.equal(requests.filter(x=>x.path.includes("ship-viewer.bundle")).length,0);});
 await check("local GLB creates actual WebGL draw and keyboard controls",async()=>{await select(makeGlb());await probe(()=>evaluate('Number(document.querySelector("#detail canvas")?.dataset.triangles)>0'),20000);assert.equal(requests.filter(x=>x.path.includes("ship-viewer.bundle")).length,1);const before=await evaluate('document.querySelector("#detail canvas").dataset.orbit');await evaluate('document.querySelector("[data-ship3d-turn]").click()');assert.notEqual(await evaluate('document.querySelector("#detail canvas").dataset.orbit'),before);});
 await check("closing dialog removes renderer and no private API called",async()=>{await evaluate('document.querySelector("#closeDialog").click()');await probe(()=>evaluate('!document.querySelector("#detail canvas")'));assert.equal(requests.filter(x=>x.path.startsWith("/api/")).length,0);});
 await check("no exceptions and missing assets",()=>{assert.deepEqual(exceptions,[]);assert.deepEqual([...missing].filter(x=>x!=="/favicon.ico"),[]);});
 }else if(process.argv.includes("--visual-only")){
 await call("Accessibility.enable");
 for(const [width,height] of [[1440,900],[390,844],[320,740]]){
  await call("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor:1,mobile:false});
  for(const [id] of NAV){await check("reflow and accessible controls "+width+" "+id,async()=>{
   await go(id);await ready(id);await probe(()=>evaluate('!document.querySelector("#view [aria-busy=true]:not(figure)")'));
   const m=await evaluate('({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,duplicates:[...document.querySelectorAll("[id]")].map(e=>e.id).filter((x,i,a)=>a.indexOf(x)!==i)})');
   const ax=(await call("Accessibility.getFullAXTree")).nodes.filter(n=>!n.ignored&&["button","link","textbox","combobox","checkbox","radio","spinbutton","searchbox"].includes(n.role?.value)&&!String(n.name?.value||"").trim()).map(n=>n.role.value);
   if(m.scroll>m.width+2)console.log("OVERFLOW_DIAGNOSTIC "+width+" "+id+" "+JSON.stringify(await evaluate('(()=>{const w=document.documentElement.clientWidth;return [...document.querySelectorAll("body *")].filter(el=>el.getClientRects().length).map(el=>{const r=el.getBoundingClientRect();return {tag:el.tagName,cls:typeof el.className==="string"?el.className:"",id:el.id,left:Math.round(r.left),right:Math.round(r.right),width:Math.round(r.width),scroll:el.scrollWidth,client:el.clientWidth};}).filter(x=>x.right>w+2||x.scroll>x.client+2&&x.client>0&&x.right>0).sort((a,b)=>b.right-a.right).slice(0,20);})()')));
   assert.ok(m.scroll<=m.width+2,"overflow "+JSON.stringify(m));assert.deepEqual(m.duplicates,[]);assert.deepEqual(ax,[]);
   const contrast=await evaluate("(()=>{\n const rgb=s=>{const m=s.match(/^rgba?\\(([\\d.]+),\\s*([\\d.]+),\\s*([\\d.]+)(?:,\\s*([\\d.]+))?\\)$/);return m?[+m[1],+m[2],+m[3],m[4]===undefined?1:+m[4]]:null};\n const lum=a=>a.slice(0,3).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}).reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0);\n let count=0,skipped=0,min=Infinity;const failures=[];\n for(const el of document.querySelectorAll(\"body *\")){\n  if(![...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())||!el.getClientRects().length||el.closest(\"svg,[aria-hidden=true],button:disabled\"))continue;\n  const c=getComputedStyle(el),fg=rgb(c.color);if(c.visibility!==\"visible\"||!fg||fg[3]!==1||el.closest(\".public-hero,.story-image,.branch-card,.feature-card\")){skipped++;continue;}\n  let bg=null,valid=true;for(let p=el;p;p=p.parentElement){const cs=getComputedStyle(p);if(cs.opacity!==\"1\"||cs.backgroundImage!==\"none\"||cs.filter!==\"none\"||cs.backdropFilter!==\"none\"){valid=false;break;}const b=rgb(cs.backgroundColor);if(!b||b[3]===0)continue;if(b[3]===1){bg=b;break;}valid=false;break;}\n  if(!valid||!bg){skipped++;continue;}const l1=lum(fg),l2=lum(bg),ratio=(Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05);const size=parseFloat(c.fontSize),bold=parseInt(c.fontWeight)>=700;const limit=size>=24||(bold&&size>=18.667)?3:4.5;\n  count++;min=Math.min(min,ratio);if(ratio<limit)failures.push({tag:el.tagName,cls:el.className,text:el.textContent.trim().slice(0,45),ratio:Math.round(ratio*100)/100,limit});\n }\n return {count,skipped,min:Number.isFinite(min)?Math.round(min*100)/100:null,failures:failures.slice(0,15)};\n})()");console.log("CONTRAST "+width+" "+id+" "+JSON.stringify(contrast));assert.ok(contrast.count>0,"no measurable solid text");assert.deepEqual(contrast.failures,[]);
  });}
 }
 await check("closed mobile navigation is not keyboard focusable",async()=>{await go("accueil");const ax=(await call("Accessibility.getFullAXTree")).nodes;const nav=ax.find(n=>!n.ignored&&n.role?.value==="navigation"&&n.name?.value==="Modules");assert.ok(!nav,"closed offscreen navigation exposed");});
 const key=async(key,code,v,text)=>{await call("Input.dispatchKeyEvent",{type:"keyDown",key,code,windowsVirtualKeyCode:v,nativeVirtualKeyCode:v,...(text?{text,unmodifiedText:text}:{})});await call("Input.dispatchKeyEvent",{type:"keyUp",key,code,windowsVirtualKeyCode:v,nativeVirtualKeyCode:v});};
 await check("mobile menu opens by keyboard",async()=>{await go("accueil");await evaluate('document.querySelector("#menuToggle").focus()');assert.equal(await evaluate('document.activeElement.id'),"menuToggle");await key(" ","Space",32," ");await probe(()=>evaluate('document.querySelector("#menuToggle").getAttribute("aria-expanded")==="true"'));});
 await check("mobile menu Escape closes and restores focus",async()=>{await go("organisation");await evaluate('document.querySelector("#menuToggle").click();document.querySelector("#navigation a").focus()');assert.equal(await evaluate('document.querySelector("#menuToggle").getAttribute("aria-expanded")'),"true");await key("Escape","Escape",27);assert.equal(await evaluate('document.querySelector("#menuToggle").getAttribute("aria-expanded")'),"false");assert.equal(await evaluate('document.activeElement.id'),"menuToggle");});

 await check("no automatic API requests",()=>assert.equal(requests.filter(x=>x.path.startsWith("/api/")).length,0));
 await check("no uncaught exceptions or missing assets",()=>{assert.deepEqual(exceptions,[]);assert.deepEqual([...missing].filter(x=>x!=="/favicon.ico"),[]);});
 }else if(process.argv.includes("--resilience-only")){
 const cold=async(id,tag)=>{await call("Page.navigate",{url:origin+"/?qa="+tag+"#/"+id});await probe(()=>evaluate("location.search==="+JSON.stringify("?qa="+tag)+"&&document.body?.dataset.route==="+JSON.stringify(id.split("?")[0])+"&&document.querySelectorAll('#navigation a').length===11"));};
 await call("Accessibility.enable");
 await check("cold career deep link has accessible dialog and keyboard recovery",async()=>{await cold("carrieres?secteur=Civil","career");await ready("carrieres");await evaluate('(()=>{const q=document.querySelector("#query");q.value="tresorier";q.dispatchEvent(new Event("input",{bubbles:true}));})()');await probe(()=>evaluate('!!document.querySelector(".career-job button")'));await evaluate('document.querySelector(".career-job button").focus();document.querySelector(".career-job button").click()');const ax=await call("Accessibility.getFullAXTree");const dialog=ax.nodes.find(n=>n.role?.value==="dialog"&&!n.ignored);assert.ok(dialog?.name?.value,"dialog missing accessible name");await call("Input.dispatchKeyEvent",{type:"rawKeyDown",key:"Escape",code:"Escape",windowsVirtualKeyCode:27});await call("Input.dispatchKeyEvent",{type:"keyUp",key:"Escape",code:"Escape",windowsVirtualKeyCode:27});await probe(()=>evaluate('!document.querySelector("#detail").open'));assert.ok(await evaluate('document.activeElement===document.querySelector(".career-job button")'));});
 await check("slow atlas response cannot overwrite a newer route",async()=>{await cold("accueil","race");const before=requests.length;faults.set("/atlas-data.mjs",{delay:1200});try{await evaluate('location.hash="#/encyclopedie"');await probe(()=>requests.slice(before).some(x=>x.path==="/atlas-data.mjs"));await go("communaute");await ready("communaute");await sleep(1500);assert.equal(await evaluate('document.body.dataset.route'),"communaute");assert.ok(await evaluate('!!document.querySelector("[data-com=load]")&&!document.querySelector(".atlas-map")'));}finally{faults.delete("/atlas-data.mjs");}});
 await check("failed trade module is isolated and explicitly recoverable",async()=>{faults.set("/trade-data.mjs",{status:503});try{await cold("encyclopedie?mode=trade","failure");await probe(()=>evaluate('!!document.querySelector("#results [role=alert]")'));assert.equal(await evaluate('!!document.querySelector("#trade-form")'),false);assert.ok(await evaluate('!!document.querySelector("#results button[data-action=reload-module]")'),"missing accessible recovery action");}finally{faults.delete("/trade-data.mjs");}});
 await check("explicit recovery reload restores trade deep link",async()=>{const before=requests.length;await evaluate('document.querySelector("#results button[data-action=reload-module]").click()');await probe(()=>requests.slice(before).some(x=>x.path==="/trade-data.mjs"));await probe(()=>evaluate('!!document.querySelector("#trade-form")'));assert.equal(await evaluate('location.hash'),"#/encyclopedie?mode=trade");});
 await check("cold celestial deep link renders exact system",async()=>{await cold("encyclopedie?system=STANTON","system");await probe(()=>evaluate('document.querySelector("#results .atlas-system-head h2")?.textContent==="Stanton"'));});
 await check("failure and recovery generated no automatic API requests",()=>assert.equal(requests.filter(x=>x.path.startsWith("/api/")).length,0));
 await check("faults injected and no uncaught exceptions or missing assets",()=>{assert.ok(injected.some(x=>x.path==="/atlas-data.mjs"&&x.delay===1200));assert.ok(injected.some(x=>x.path==="/trade-data.mjs"&&x.status===503));assert.deepEqual(exceptions,[]);assert.deepEqual([...missing].filter(x=>x!=="/favicon.ico"),[]);});
 }else if(process.argv.includes("--catalog-only")){
 const initial=JSON.parse(await evaluate('JSON.stringify(performance.getEntriesByType("resource").filter(x=>x.name.startsWith(location.origin)&&x.name.endsWith(".mjs")).map(x=>({path:new URL(x.name).pathname,bytes:x.encodedBodySize})))'));
 console.log("CATALOG_INITIAL "+JSON.stringify({modules:initial.length,bytes:initial.reduce((n,x)=>n+x.bytes,0),paths:initial.map(x=>x.path)}));
 await check("home defers full ship and career catalogs",()=>assert.deepEqual(requests.filter(x=>["/catalog.mjs","/careers.mjs"].includes(x.path)).map(x=>x.path),[]));
 await check("existing local backup survives cold load without full catalogs",async()=>{const backup={version:1,profile:{callsign:"R26-fixture",rpName:"Test",department:"centralAdministration",bio:""},state:{hangar:["carrack"],saved:["m1"]},fleetPlan:{carrack:"EX1Rc."}};await evaluate("localStorage.setItem('primaris-member-preview-v1',"+JSON.stringify(JSON.stringify(backup))+")");const before=requests.length;await call("Page.reload");await probe(()=>evaluate('document.querySelectorAll("#navigation a").length===11'));await go("profil");await ready("profil");assert.deepEqual(requests.slice(before).filter(x=>["/catalog.mjs","/careers.mjs"].includes(x.path)).map(x=>x.path),[]);await probe(()=>evaluate('document.querySelector("#member-form input[name=callsign]")?.value==="R26-fixture"'));await evaluate('document.querySelector("[data-action=member-export]").click()');assert.deepEqual(JSON.parse(await evaluate('document.querySelector("#member-backup").value')),backup);await go("hangar");await probe(()=>evaluate('!!document.querySelector("select[data-fleet-ship=carrack]")'));assert.equal(await evaluate('document.querySelector("select[data-fleet-ship=carrack]").value'),"EX1Rc.");await go("organisation");assert.ok(await evaluate('!!document.querySelector(".rank-group")'));assert.equal(requests.slice(before).filter(x=>x.path==="/careers.mjs").length,0);await go("carrieres");await ready("carrieres");assert.equal(requests.slice(before).filter(x=>x.path==="/careers.mjs").length,1);await go("accueil");await evaluate("localStorage.removeItem('primaris-member-preview-v1')");});

 await check("no unhandled exceptions",()=>assert.deepEqual(exceptions,[]));
 await check("no missing resources",()=>assert.deepEqual([...missing].filter(x=>x!=="/favicon.ico"),[]));
 }else if(process.argv.includes("--demand-only")){
 const deferred=["/communication-client.mjs","/community-client.mjs","/academy-client.mjs","/operations-client.mjs","/recruitment-client.mjs","/admin-client.mjs","/member-client.mjs","/crew-client.mjs"];
 const initial=JSON.parse(await evaluate('JSON.stringify(performance.getEntriesByType("resource").filter(x=>x.name.startsWith(location.origin)&&x.name.endsWith(".mjs")).map(x=>({path:new URL(x.name).pathname,bytes:x.encodedBodySize})))'));
 console.log("DEMAND_INITIAL "+JSON.stringify({modules:initial.length,bytes:initial.reduce((n,x)=>n+x.bytes,0),deferred:requests.filter(x=>deferred.includes(x.path)).map(x=>x.path)}));
 await check("home does not fetch private feature modules",()=>assert.deepEqual(requests.filter(x=>deferred.includes(x.path)).map(x=>x.path),[]));
 await check("idle home does not call private APIs",()=>assert.equal(requests.filter(x=>x.path.startsWith("/api/")).length,0));

 const atlasAssets=["/atlas-data.mjs","/economy.mjs","/trade-data.mjs","/trade.mjs"];
 const fetched=p=>requests.filter(x=>x.path===p).length;
 await check("home defers ship images index and guide corpus",()=>assert.deepEqual(["/ship-media.mjs","/guide.mjs"].filter(p=>fetched(p)),[]));
 await check("guide opens without corpus and searches on submit",async()=>{await evaluate('document.querySelector("#primaris-guide summary").click()');await probe(()=>evaluate('document.querySelector("#primaris-guide").open'));assert.equal(fetched("/guide.mjs"),0);await evaluate('document.querySelector("[data-guide-examples] button").click();document.querySelector("#primaris-guide form").requestSubmit()');await probe(()=>evaluate('!!document.querySelector("[data-guide-output] a[href=\\"#/profil\\"]")'));assert.equal(fetched("/guide.mjs"),1);await evaluate('document.querySelector("[data-guide-output] a").click()');await ready("profil");assert.equal(fetched("/ship-media.mjs"),0);});
 await check("fleets loads image index only when needed",async()=>{await go("flottes");await probe(()=>evaluate('!!document.querySelector("#view .ship-media img[data-ship-image]")'));assert.equal(fetched("/ship-media.mjs"),1);await evaluate('document.querySelector("button[data-action=ship]").click()');assert.ok(await evaluate('document.querySelector("#detail").open&&!!document.querySelector("#detail .ship-media")'));await evaluate('document.querySelector("#closeDialog").click()');await go("accueil");await go("flottes");await probe(()=>evaluate('!!document.querySelector("#view .ship-media")'));assert.equal(fetched("/ship-media.mjs"),1);});

 await check("home does not fetch atlas economy or trade data",()=>assert.deepEqual(atlasAssets.filter(p=>fetched(p)),[]));
 await check("map loads only celestial data",async()=>{await go("encyclopedie");await probe(()=>evaluate('!!document.querySelector("#results .atlas-map")'));assert.equal(fetched("/atlas-data.mjs"),1);assert.equal(fetched("/economy.mjs"),0);assert.equal(fetched("/trade-data.mjs"),0);});
 await check("system deep link renders Stanton",async()=>{await go("encyclopedie?system=STANTON");await probe(()=>evaluate('document.querySelector("#results .atlas-system-head h2")?.textContent==="Stanton"'));});
 await check("resources load economy without trade",async()=>{await go("encyclopedie?mode=resources");await probe(()=>evaluate('!!document.querySelector("#results .atlas-table")'));assert.equal(fetched("/economy.mjs"),1);assert.equal(fetched("/trade-data.mjs"),0);await evaluate('(()=>{const x=document.querySelector("#query");x.value="Agricium";x.dispatchEvent(new Event("input",{bubbles:true}));})()');assert.match(await evaluate('document.querySelector("#results tbody").textContent'),/Agricium/);assert.doesNotMatch(await evaluate('document.querySelector("#results tbody").textContent'),/Aluminum/);});
 await check("trade loads its quotes and calculates",async()=>{await go("encyclopedie?mode=trade");await probe(()=>evaluate('!!document.querySelector("#trade-form")'));assert.equal(fetched("/trade-data.mjs"),1);await evaluate('document.querySelector("#trade-form").requestSubmit()');assert.match(await evaluate('document.querySelector("#trade-result").textContent'),/Résultat net/);await evaluate('document.querySelector("#refine-form").requestSubmit()');assert.match(await evaluate('document.querySelector("#refine-result").textContent'),/Volume raffiné/);});
 await check("shops and map reuse previously loaded data",async()=>{await go("encyclopedie?mode=shops");await probe(()=>evaluate('!!document.querySelector("#results .shop-archive")'));await go("encyclopedie");await probe(()=>evaluate('!!document.querySelector("#results .atlas-map")'));for(const p of atlasAssets)assert.equal(fetched(p),1,p);});

 for(const [id] of NAV){await check("demand route "+id,async()=>{await go(id);await ready(id);assert.ok(await evaluate('!!document.querySelector("#view h1")'));});}
 await check("passive navigation has zero API calls",()=>assert.equal(requests.filter(x=>x.path.startsWith("/api/")).length,0));
 await check("private modules only fetched once within session",()=>{for(const p of deferred)assert.equal(requests.filter(x=>x.path===p).length,1,p);});
 await go("communaute");await ready("communaute");
 await check("communication explicit load only calls own API",async()=>{const before=requests.length;await evaluate('document.querySelector("[data-com=load]").click()');await probe(()=>requests.slice(before).some(x=>x.path==="/api/communication"));await sleep(250);assert.deepEqual(requests.slice(before).filter(x=>x.path.startsWith("/api/")),[{path:"/api/communication",method:"GET"}]);});
 await check("community explicit load only calls own API",async()=>{const before=requests.length;await evaluate('document.querySelector("[data-community-load]").click()');await probe(()=>requests.slice(before).some(x=>x.path==="/api/community"));await sleep(250);assert.deepEqual(requests.slice(before).filter(x=>x.path.startsWith("/api/")),[{path:"/api/community",method:"GET"}]);});
 await check("no unhandled exceptions",()=>assert.deepEqual(exceptions,[]));
 await check("no missing resources",()=>assert.deepEqual([...missing].filter(x=>x!=="/favicon.ico"),[]));
 }else{
 for(const [width,height] of [[1440,900],[390,844]]){
  await call("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor:1,mobile:false});
  for(const [id] of NAV){
   await go(id);await ready(id);
   const v=await evaluate('JSON.stringify({route:document.body.dataset.route,title:document.title,h1:document.querySelector("#view h1")?.textContent?.trim(),nav:document.querySelectorAll("#navigation [aria-current=page]").length,guide:!!document.querySelector("#primaris-guide"),width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,duplicates:[...document.querySelectorAll("[id]")].map(x=>x.id).filter((x,i,a)=>a.indexOf(x)!==i),broken:[...document.images].filter(x=>x.complete&&x.naturalWidth===0&&x.src.startsWith(location.origin)&&!x.src.endsWith("/")).map(x=>new URL(x.src).pathname)})');
   const m=JSON.parse(v);console.log("BROWSER_METRIC "+width+" "+id+" "+JSON.stringify(m));
   await check(width+" "+id,()=>{assert.equal(m.route,id);assert.ok(m.h1);assert.equal(m.nav,1);assert.ok(m.guide);assert.ok(m.scroll<=m.width+2,"horizontal overflow "+m.scroll+"/"+m.width);assert.deepEqual(m.duplicates,[]);assert.deepEqual(m.broken,[]);});
  }
 }
 await check("mobile menu opens and navigation closes it",async()=>{await evaluate('document.querySelector("#menuToggle").click()');assert.equal(await evaluate('document.querySelector("#menuToggle").getAttribute("aria-expanded")'),"true");await evaluate('document.querySelector("#navigation a[href=\\"#/carrieres\\"]").click()');await probe(()=>evaluate('document.body.dataset.route==="carrieres"'));assert.equal(await evaluate('document.querySelector("#menuToggle").getAttribute("aria-expanded")'),"false");});
 await check("career search and detail dialog",async()=>{await go("carrieres");await ready("carrieres");await evaluate('(()=>{const x=document.querySelector("#query");x.value="tresorier";x.dispatchEvent(new Event("input",{bubbles:true}));})()');await probe(()=>evaluate('document.querySelectorAll(".career-job").length>0'));await evaluate('document.querySelector(".career-job button").click()');assert.equal(await evaluate('document.querySelector("#detail").open'),true);await evaluate('document.querySelector("#closeDialog").click()');assert.equal(await evaluate('document.querySelector("#detail").open'),false);});
 await check("skip link preserves current route",async()=>{await go("carrieres");await evaluate('document.querySelector(".skip").click()');await sleep(200);assert.equal(await evaluate('document.body.dataset.route'),"carrieres");assert.equal(await evaluate('document.activeElement.id'),"main");});
 await check("guide search with source and navigation",async()=>{await evaluate('document.querySelector("#primaris-guide summary").click()');await sleep(120);await evaluate('document.querySelector("[data-guide-examples] button").click();document.querySelector("#primaris-guide form").requestSubmit()');await probe(()=>evaluate('document.querySelector("[data-guide-output] a")!==null'));assert.equal(await evaluate('document.querySelector("[data-guide-output] a").getAttribute("href")'),"#/profil");await evaluate('document.querySelector("[data-guide-output] a").click()');await probe(()=>evaluate('document.body.dataset.route==="profil"'));assert.equal(await evaluate('document.querySelector("#primaris-guide").open'),false);});
 await check("hangar add via catalog and persist on reload",async()=>{await go("flottes");await ready("flottes");await evaluate('document.querySelector("button[data-action=hangar]").click()');await go("hangar");await probe(()=>evaluate('document.querySelectorAll("#view button[data-action=hangar]").length>0'));await call("Page.reload");await probe(()=>evaluate('document.body.dataset.route==="hangar"&&document.querySelector("#view button[data-action=hangar]")!==null'));});
 await check("notice distinguishes local examples from real member data",async()=>{assert.ok(await evaluate('!/aucune connexion à vos comptes réels/.test(document.querySelector(".notice").textContent)'));});
 await check("private modules explain authentication denial and do not render private content",async()=>{await go("communaute");await ready("communaute");await evaluate('document.querySelector("[data-com=load]").click();document.querySelector("[data-community-load]").click()');await probe(()=>evaluate('document.querySelector("[data-com-status]").textContent!=="Requête serveur…"&&document.querySelector("[data-community-status]").textContent!=="Requête serveur…"'));const v=await evaluate('JSON.stringify({com:document.querySelector("[data-com-status]").textContent,community:document.querySelector("[data-community-status]").textContent,privateForms:document.querySelectorAll("[data-com-form],[data-community-form]").length,links:document.querySelectorAll("#communication-live a[href=\\"/api/me\\"]").length})');const r=JSON.parse(v);assert.match(r.com,/401.*connexion/i);assert.match(r.community,/401.*connexion/i);assert.equal(r.privateForms,0);assert.equal(r.links,1);});
 await check("no unhandled script exceptions",()=>assert.deepEqual(exceptions,[]));
 await check("no missing local HTTP resources",()=>assert.deepEqual([...missing].filter(x=>x!=="/favicon.ico"),[]));
 }
 console.log("BROWSER_SUMMARY "+JSON.stringify({passed,failed:failures.length,failures,exceptions,missing:[...missing]}));
 if(failures.length)process.exitCode=1;
}finally{ws?.close();chrome.kill();server.close();await sleep(300);await rm(profile,{recursive:true,force:true,maxRetries:3}).catch(()=>{});}
