// Isolated browser smoke: static assets from the exact checkout; all private APIs deny access.
import {createServer} from "node:http";
import {readFile,mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join,resolve,extname,sep} from "node:path";
import {spawn} from "node:child_process";
import assert from "node:assert/strict";
import {setTimeout as sleep} from "node:timers/promises";
import {NAV} from "./public/model.mjs";
const root=resolve("public");
const mime={".html":"text/html; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".svg":"image/svg+xml",".webp":"image/webp",".png":"image/png",".ico":"image/x-icon"};
const headers=Object.fromEntries((await readFile(join(root,"_headers"),"utf8")).split("\n").filter(l=>/^  [\w-]+:/.test(l)).map(l=>{const i=l.indexOf(":");return [l.slice(2,i),l.slice(i+1).trim()];}));
const missing=new Set();const requests=[];
const server=createServer(async(req,res)=>{
 try{
  const path=decodeURIComponent(new URL(req.url,"http://127.0.0.1").pathname);
  requests.push({path,method:req.method});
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
 await call("Network.setBlockedURLs",{urls:["https://*"]});
 await call("Page.navigate",{url:origin+"/"});
 await probe(()=>evaluate('document.querySelectorAll("#navigation a").length===11'));
 if(process.argv.includes("--catalog-only")){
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
