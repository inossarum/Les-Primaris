import test from "node:test";
import assert from "node:assert/strict";
import {NAV} from "./public/model-core.mjs";
import {SHIP_CATALOG} from "./public/catalog.mjs";
import {safeImage} from "./public/ship-media.mjs";
import {TRAFFIC_SHIPS,trafficPlan,trafficEnabled,mountSpaceTraffic,routeScene,routeShortcuts,flightProfile,formationFor,stationManeuver} from "./public/space-traffic.mjs";
test("six unique source references match the existing allowlisted catalog",()=>{
 assert.equal(TRAFFIC_SHIPS.length,6);assert.equal(new Set(TRAFFIC_SHIPS.map(s=>s.slug)).size,6);
 for(const ship of TRAFFIC_SHIPS){assert.equal(ship.url,safeImage(ship.slug));assert.match(ship.url,/^https:\/\/(?:api\.)?fleetyards\.net\//);assert.ok(Object.isFrozen(ship));const model=SHIP_CATALOG.find(x=>x.id===ship.id);assert.ok(model?.inGame&&!model.ground&&model.status==="flight-ready");assert.equal(ship.slug,model.slug);assert.equal(ship.name,model.name);assert.equal(ship.maker,model.maker);assert.equal(ship.length,model.length);}
});
test("all eleven routes have bounded distinct traffic; unknown routes fail closed",()=>{
 assert.equal(NAV.length,11);
 for(const [route] of NAV){const desktop=trafficPlan(route),mobile=trafficPlan(route,true);assert.ok(desktop.length>=1&&desktop.length<=4,route);assert.ok(mobile.length>=1&&mobile.length<=2,route);assert.equal(new Set(desktop).size,desktop.length);}
 for(const key of ["constructor","__proto__","unknown",null])assert.deepEqual(trafficPlan(key),[]);
 assert.equal(trafficPlan("profil").length,1);assert.equal(trafficPlan("administration").length,1);
});
test("any pause, visibility or reduced-motion gate stops traffic",()=>{
 for(const paused of [false,true])for(const reduced of [false,true])for(const hidden of [false,true])assert.equal(trafficEnabled({paused,reduced,hidden}),!paused&&!reduced&&!hidden);
});
function mock({reduced=false,compact=false,stored="0",storageFails=false,stationHeaders=false}={}){
 let srcs=[],idle,observer,removed=0;
 class El {
  constructor(tag="div"){this.tag=tag;this.children=[];this.dataset={};this.events=new Map();this.attrs={};this.hidden=false;this.parentNode=null;}
  set src(v){srcs.push(v);this.source=v;} get src(){return this.source;}
  append(...els){for(const e of els){e.remove();e.parentNode=this;this.children.push(e);}}
  prepend(e){this.insertBefore(e,this.children[0]||null);}
  insertBefore(e,b){e.remove();const i=b===null?this.children.length:this.children.indexOf(b);this.children.splice(i<0?this.children.length:i,0,e);e.parentNode=this;}
  replaceChildren(...els){for(const child of [...this.children])child.remove();this.append(...els);}
  remove(){if(this.parentNode){this.parentNode.children=this.parentNode.children.filter(e=>e!==this);this.parentNode=null;}}
  setAttribute(k,v){this.attrs[k]=v;}
  addEventListener(k,f){this.events.set(k,f);}removeEventListener(k){this.events.delete(k);}
  fire(k){this.events.get(k)?.();}
 }
 const main=new El(),view=new El(),hero=new El(),shade=new El(),toggle=new El("button"),body=new El("body");hero.append(shade);view.append(hero);main.append(view);body.dataset.route="accueil";
 const header=new El();if(stationHeaders)view.append(header);
 const doc=new El("document");doc.body=body;doc.createElement=t=>new El(t);doc.querySelector=s=>({"#main":main,"#view":view,"[data-traffic-toggle]":toggle}[s]);view.querySelector=s=>s===".public-hero"&&body.dataset.route==="accueil"?hero:s===".page-title[data-scene]"&&stationHeaders&&body.dataset.route!=="accueil"?header:null;hero.querySelector=()=>shade;
 function media(matches){return {matches,change:null,addEventListener(k,f){this.change=f},removeEventListener(){this.change=null},set(v){this.matches=v;this.change?.();}};}
 const motion=media(reduced),narrow=media(compact);
 const win={matchMedia:q=>q.includes("reduced-motion")?motion:narrow,MutationObserver:class{constructor(f){observer=f}observe(){}disconnect(){removed++;}},localStorage:{getItem(){if(storageFails)throw Error("storage");return stored},setItem(k,v){if(storageFails)throw Error("storage");stored=v}},requestIdleCallback(f){idle=f;return 1},cancelIdleCallback(){idle=null}};
 const controller=mountSpaceTraffic(doc,win);const layer=()=>[...hero.children,...main.children,...header.children].find(e=>e.className==="space-traffic");
 return {controller,doc,main,view,hero,header,body,toggle,motion,narrow,layer,get srcs(){return srcs},get stored(){return stored},get removed(){return removed},idle(){idle?.()},route(r){body.dataset.route=r;observer();}};
}
test("idle loading, one layer, route reuse, mobile budget and teardown",()=>{
 const m=mock();assert.equal(m.layer().parentNode,m.hero);assert.equal(m.layer().children.length,4);assert.equal(m.srcs.length,0);m.idle();assert.equal(m.srcs.length,4);
 m.route("flottes");assert.equal(m.layer().parentNode,m.main);assert.equal(m.layer().children.length,4);assert.equal(m.srcs.length,5);
 m.route("accueil");assert.equal(m.srcs.length,5);m.narrow.set(true);assert.equal(m.layer().children.length,2);
 m.controller.destroy();assert.equal(m.layer(),undefined);assert.equal(m.toggle.hidden,true);assert.equal(m.removed,1);
});
test("reduced motion, persistent pause and hidden document do not initiate requests",()=>{
 const m=mock({reduced:true});m.idle();assert.equal(m.srcs.length,0);assert.equal(m.layer().hidden,true);assert.equal(m.toggle.disabled,true);
 m.motion.set(false);assert.equal(m.srcs.length,4);m.toggle.fire("click");assert.equal(m.stored,"1");assert.equal(m.layer().hidden,true);
 m.route("encyclopedie");assert.equal(m.srcs.length,4);m.toggle.fire("click");assert.equal(m.stored,"0");assert.equal(m.layer().hidden,false);
 const p=mock({stored:"1"});p.idle();assert.equal(p.srcs.length,0);assert.equal(p.layer().hidden,true);
 const h=mock();h.doc.hidden=true;h.doc.fire("visibilitychange");h.idle();assert.equal(h.srcs.length,0);h.doc.hidden=false;h.doc.fire("visibilitychange");assert.equal(h.srcs.length,4);
});
test("external failure omits the ship; successful exact image is decorative",()=>{
 const m=mock();m.idle();const ship=m.layer().children[0],img=ship.children[0];assert.equal(ship.children.length,1);assert.equal(ship.dataset.modelId,TRAFFIC_SHIPS[0].id);img.fire("error");assert.equal(ship.dataset.image,"unavailable");assert.equal(img.hidden,true);
 img.fire("load");assert.equal(ship.dataset.image,"ready");assert.equal(img.hidden,false);assert.equal(img.alt,"");assert.equal(img.referrerPolicy,"no-referrer");assert.equal(m.layer().attrs["aria-hidden"],"true");
});
test("storage denial is nonfatal and the pause control still works",()=>{
 const m=mock({storageFails:true});m.toggle.fire("click");m.idle();assert.equal(m.layer().hidden,true);assert.equal(m.srcs.length,0);m.toggle.fire("click");assert.equal(m.layer().hidden,false);assert.equal(m.srcs.length,4);
});

test("each route has a coherent scene and safe contextual links",()=>{
 for(const [id] of NAV){const s=routeScene(id);assert.ok(s?.tone,id);const links=routeShortcuts(id,NAV);assert.equal(links.length,id==="accueil"?0:2);assert.ok(links.every(row=>row[0]!==id&&NAV.includes(row)));assert.equal(new Set(links.map(row=>row[0])).size,links.length);}
 assert.equal(routeScene("__proto__"),null);assert.deepEqual(routeShortcuts("unknown",NAV),[]);
});
test("flight depth and direction derive from the ship and lane",()=>{
 assert.equal(flightProfile({shape:"fighter"},0).depth,"near");
 assert.equal(flightProfile({shape:"explorer"},1).direction,"left");
 assert.equal(flightProfile({shape:"constructor"},0).depth,"far");
 const m=mock();assert.equal(m.layer().children[2].dataset.depth,"near");
 assert.equal(m.layer().children[1].dataset.direction,"left");
 m.route("flottes");assert.equal(m.layer().children[0].dataset.depth,"mid");
});

test("formations are bounded pairs of exact catalog ships with coherent direction",()=>{
 for(const [route] of NAV){
  const plan=trafficPlan(route),groups=new Map();
  for(let i=0;i<plan.length;i++){
   const f=formationFor(route,plan[i],i);
   assert.ok(["large","medium","small"].includes(f.hull));
   if(f.kind!=="solo"){if(!groups.has(f.kind))groups.set(f.kind,[]);groups.get(f.kind).push(f);}
   assert.equal(formationFor(route,plan[i],i,true).kind,"solo");
  }
  for(const pair of groups.values()){assert.equal(pair.length,2,route);assert.equal(new Set(pair.map(x=>x.direction)).size,1);assert.deepEqual(pair.map(x=>x.slot).sort(),["lead","wing"]);}
 }
 assert.equal(formationFor("__proto__",TRAFFIC_SHIPS[0],0).kind,"solo");
 assert.equal(formationFor("accueil",TRAFFIC_SHIPS[0],0).hull,"large");
 assert.equal(formationFor("accueil",TRAFFIC_SHIPS[2],2).hull,"small");
});
test("formation data is reset on mobile and route changes without additional image requests",()=>{
 const m=mock();m.idle();assert.equal(m.layer().children[0].dataset.formation,"escort");assert.equal(m.layer().children[2].dataset.slot,"wing");
 assert.equal(m.layer().children[0].dataset.direction,m.layer().children[2].dataset.direction);
 assert.equal(m.layer().children[3].dataset.slot,"lead");
 m.narrow.set(true);assert.equal(m.layer().children.length,2);assert.ok(m.layer().children.every(x=>x.dataset.formation==="solo"));assert.equal(m.srcs.length,4);
 m.narrow.set(false);m.route("profil");assert.equal(m.layer().children[0].dataset.formation,"solo");assert.equal(m.srcs.length,4);
 m.controller.destroy();
});

test("station headers host their own single flight layer; quiet routes return to main",()=>{
 const m=mock({stationHeaders:true});m.idle();m.route("flottes");assert.equal(m.layer().parentNode,m.header);assert.equal(m.layer().children.length,4);assert.equal(m.layer().children[0].dataset.maneuver,"approach");assert.equal(m.layer().children[2].dataset.maneuver,"approach");assert.equal(m.layer().children[1].dataset.maneuver,"departure");
 m.route("hangar");assert.equal(m.layer().parentNode,m.header);assert.equal(m.layer().children[0].dataset.maneuver,"departure");
 m.narrow.set(true);assert.equal(m.layer().parentNode,m.main);assert.ok(m.layer().children.every(x=>x.dataset.maneuver==="transit"));
 m.narrow.set(false);m.route("profil");assert.equal(m.layer().parentNode,m.main);assert.equal(m.layer().children[0].dataset.maneuver,"transit");
 m.route("accueil");assert.equal(m.layer().parentNode,m.hero);m.controller.destroy();assert.equal(m.layer(),undefined);
});
test("station maneuver plans remain coherent and fail closed",()=>{
 for(const route of ["accueil","organisation","carrieres","flottes","missions","hangar","marche","communaute"]){
 const plan=trafficPlan(route),kinds=plan.map((s,i)=>stationManeuver(route,s,i,false));assert.ok(kinds.includes("approach")||kinds.includes("departure"));
 for(let i=0;i<plan.length;i++){assert.equal(stationManeuver(route,plan[i],i,true),"transit");for(let j=i+1;j<plan.length;j++){const a=formationFor(route,plan[i],i),b=formationFor(route,plan[j],j);if(a.kind!=="solo"&&a.kind===b.kind)assert.equal(kinds[i],kinds[j]);}}
 }
 for(const route of ["profil","administration","encyclopedie","__proto__",null])assert.equal(stationManeuver(route,TRAFFIC_SHIPS[0],0,false),"transit");
});
