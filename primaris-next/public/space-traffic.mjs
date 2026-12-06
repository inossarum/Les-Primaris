import {trafficLivery} from "./traffic-livery.mjs";
// R27.27: exact flight-ready model IDs and source thumbnails, projected from the existing catalog.
// External thumbnails only, no proprietary binaries or geometry admitted.
export const TRAFFIC_SHIPS=Object.freeze([
  {
    "slug": "anvl-carrack",
    "name": "Carrack",
    "shape": "explorer",
    "url": "https://api.fleetyards.net/files/representations/redirect/eyJfcmFpbHMiOnsiZGF0YSI6ImQ1NzJhZTQ1LTVkYzMtNGJkYS04ZDdjLTcxMjU2MjFkNTAyYSIsInB1ciI6ImJsb2JfaWQifX0=--d3ea5d091a16336430aa24ca13c66f846d0339f9/eyJfcmFpbHMiOnsiZGF0YSI6eyJmb3JtYXQiOiJ3ZWJwIiwicmVzaXplX3RvX2xpbWl0IjpbNTAwLDUwMF0sInNhdmVyIjp7InF1YWxpdHkiOjgwfX0sInB1ciI6InZhcmlhdGlvbiJ9fQ==--011157baae893c5ba6b4c93ee39e13a3f828513f/flight_angled.webp/",
    "id": "carrack",
    "maker": "Anvil Aerospace",
    "length": 125.56,
    "status": "flight-ready"
  },
  {
    "slug": "drak-cutlass-black",
    "name": "Cutlass Black",
    "shape": "freighter",
    "url": "https://api.fleetyards.net/files/representations/redirect/eyJfcmFpbHMiOnsiZGF0YSI6IjgzMzg0MTg3LTYwYjctNDk5MC05MTI4LTllNDlhODQzNGQxOSIsInB1ciI6ImJsb2JfaWQifX0=--fe01dfab1e5651f31322d5fa7b80cb47993525b5/eyJfcmFpbHMiOnsiZGF0YSI6eyJmb3JtYXQiOiJ3ZWJwIiwicmVzaXplX3RvX2xpbWl0IjpbNTAwLDUwMF0sInNhdmVyIjp7InF1YWxpdHkiOjgwfX0sInB1ciI6InZhcmlhdGlvbiJ9fQ==--011157baae893c5ba6b4c93ee39e13a3f828513f/flight_angled.webp/",
    "id": "cutlass",
    "maker": "Drake Interplanetary",
    "length": 35.72,
    "status": "flight-ready"
  },
  {
    "slug": "anvl-f7c-hornet-mk-ii",
    "name": "F7C Hornet Mk II",
    "shape": "fighter",
    "url": "https://api.fleetyards.net/files/representations/redirect/eyJfcmFpbHMiOnsiZGF0YSI6ImY1MWUwMTE0LTVjM2UtNDUwNC1iMzAzLTk2OWVjNzRhMjc4ZCIsInB1ciI6ImJsb2JfaWQifX0=--68ac82f69cb4ce3c940551064799d6dff04005f7/eyJfcmFpbHMiOnsiZGF0YSI6eyJmb3JtYXQiOiJ3ZWJwIiwicmVzaXplX3RvX2xpbWl0IjpbNTAwLDUwMF0sInNhdmVyIjp7InF1YWxpdHkiOjgwfX0sInB1ciI6InZhcmlhdGlvbiJ9fQ==--011157baae893c5ba6b4c93ee39e13a3f828513f/flight_angled.webp/",
    "id": "fy-anvl-f7c-hornet-mk-ii",
    "maker": "Anvil Aerospace",
    "length": 22.2,
    "status": "flight-ready"
  },
  {
    "slug": "rsi-constellation-mk-iv-andromeda",
    "name": "Constellation Mk IV Andromeda",
    "shape": "freighter",
    "url": "https://fleetyards.net/files/representations/redirect/eyJfcmFpbHMiOnsiZGF0YSI6IjE3MTcyN2Y4LWYxYzYtNDVlMC1iNjkyLTJkZDdjZGY2YTY2NyIsInB1ciI6ImJsb2JfaWQifX0=--0fef4ffa3ffec41d76680d5c7f072020f6770edf/eyJfcmFpbHMiOnsiZGF0YSI6eyJmb3JtYXQiOiJ3ZWJwIiwicmVzaXplX3RvX2xpbWl0IjpbNTAwLDUwMF0sInNhdmVyIjp7InF1YWxpdHkiOjgwfX0sInB1ciI6InZhcmlhdGlvbiJ9fQ==--011157baae893c5ba6b4c93ee39e13a3f828513f/flight_angled.webp/",
    "id": "fy-rsi-constellation-mk-iv-andromeda",
    "maker": "Roberts Space Industries",
    "length": 61.33,
    "status": "flight-ready"
  },
  {
    "slug": "misc-prospector",
    "name": "Prospector",
    "shape": "industrial",
    "url": "https://api.fleetyards.net/files/representations/redirect/eyJfcmFpbHMiOnsiZGF0YSI6ImUxMzJjMzRiLTRlZTItNGM3Zi04NDFmLTc0NzAyOGZiMTVjOCIsInB1ciI6ImJsb2JfaWQifX0=--9e87e44246a83b1c5b24836cc76d3fd72e6bc53a/eyJfcmFpbHMiOnsiZGF0YSI6eyJmb3JtYXQiOiJ3ZWJwIiwicmVzaXplX3RvX2xpbWl0IjpbNTAwLDUwMF0sInNhdmVyIjp7InF1YWxpdHkiOjgwfX0sInB1ciI6InZhcmlhdGlvbiJ9fQ==--011157baae893c5ba6b4c93ee39e13a3f828513f/flight_angled.webp/",
    "id": "prospector",
    "maker": "MISC",
    "length": 25.35,
    "status": "flight-ready"
  },
  {
    "slug": "orig-600i-explorer",
    "name": "600i Explorer",
    "shape": "explorer",
    "url": "https://api.fleetyards.net/files/representations/redirect/eyJfcmFpbHMiOnsiZGF0YSI6IjFmM2EwY2Y1LTdlY2QtNDJhMC04OTcyLWI2M2MwZDJkZDQzYyIsInB1ciI6ImJsb2JfaWQifX0=--b5ad34172984e2f19f8aa86124d352170d93d0e0/eyJfcmFpbHMiOnsiZGF0YSI6eyJmb3JtYXQiOiJ3ZWJwIiwicmVzaXplX3RvX2xpbWl0IjpbNTAwLDUwMF0sInNhdmVyIjp7InF1YWxpdHkiOjgwfX0sInB1ciI6InZhcmlhdGlvbiJ9fQ==--011157baae893c5ba6b4c93ee39e13a3f828513f/flight_angled.webp/",
    "id": "fy-orig-600i-explorer",
    "maker": "Origin Jumpworks",
    "length": 91.59,
    "status": "flight-ready"
  }
].map(Object.freeze));
const profiles=Object.freeze({accueil:[0,1,2,5],flottes:[3,0,2,1],encyclopedie:[0,5,4],missions:[2,1,3],organisation:[3,0,5],carrieres:[4,1],hangar:[1,3],marche:[4,1],communaute:[0,2],profil:[5],administration:[3]});
// R27.26: editorial navigation and cinematic depth share the existing route identity.
// No live telemetry, invented member counts, or extra network dependencies.
export const ROUTE_SCENES=Object.freeze({
 accueil:{tone:"frontier",links:[]},
 organisation:{tone:"command",links:["carrieres","missions"]},
 carrieres:{tone:"civil",links:["organisation","flottes"]},
 flottes:{tone:"fleet",links:["hangar","missions"]},
 missions:{tone:"command",links:["flottes","communaute"]},
 hangar:{tone:"fleet",links:["flottes","profil"]},
 encyclopedie:{tone:"exploration",links:["flottes","marche"]},
 marche:{tone:"industry",links:["encyclopedie","hangar"]},
 communaute:{tone:"civil",links:["missions","profil"]},
 profil:{tone:"quiet",links:["hangar","communaute"]},
 administration:{tone:"quiet",links:["organisation","profil"]}
});
export function routeScene(route){return Object.hasOwn(ROUTE_SCENES,route)?ROUTE_SCENES[route]:null;}
export function routeShortcuts(route,nav){const scene=routeScene(route);return scene?scene.links.map(id=>nav.find(row=>row[0]===id)).filter(Boolean):[];}
const flightDepth=Object.freeze({explorer:"far",freighter:"mid",fighter:"near",industrial:"mid"});
export function flightProfile(ship,lane){return {depth:Object.hasOwn(flightDepth,ship?.shape)?flightDepth[ship.shape]:"far",direction:lane%2===1?"left":"right"};}

// R27.29: decorative formations, not live fleet telemetry or official game tactics.
// Pair only the existing exact catalog entries; a missing image never gains a substitute.
const FORMATIONS=Object.freeze({
 accueil:[["escort","lead","right"],["convoy","wing","left"],["escort","wing","right"],["convoy","lead","left"]],
 flottes:[["escort","lead","right"],["convoy","lead","left"],["escort","wing","right"],["convoy","wing","left"]],
 missions:[["escort","wing","right"],null,["escort","lead","right"]],
 organisation:[["convoy","lead","right"],null,["convoy","wing","right"]],
 hangar:[["convoy","wing","left"],["convoy","lead","left"]],
 marche:[["convoy","wing","right"],["convoy","lead","right"]]
});
export function formationFor(route,ship,lane,compact=false){
 const pair=!compact&&Object.hasOwn(FORMATIONS,route)?FORMATIONS[route][lane]:null;
 const length=ship?.length;
 const hull=Number.isFinite(length)&&length>=80?"large":Number.isFinite(length)&&length>=40?"medium":"small";
 return pair?{kind:pair[0],slot:pair[1],direction:pair[2],hull}:{kind:"solo",slot:"single",direction:lane%2===1?"left":"right",hull};
}

// R27.32: decorative approach/departure, not a game docking simulation.
// Formation members share one maneuver; mobile/quiet routes retain ordinary transits.
export function stationManeuver(route,ship,lane,compact=false){
 if(compact||!stationScene(route))return "transit";
 const f=formationFor(route,ship,lane,false);
 if(f.kind==="escort")return "approach";
 if(f.kind==="convoy")return "departure";
 return lane%2===0?"approach":"departure";
}

export function trafficPlan(route,compact=false){
 const ids=Object.hasOwn(profiles,route)?profiles[route]:[];
 return ids.slice(0,compact?2:4).map(i=>TRAFFIC_SHIPS[i]);
}
export function trafficEnabled({paused=false,reduced=false,hidden=false}={}){return !paused&&!reduced&&!hidden;}
export function mountSpaceTraffic(doc=document,win=window){
 const main=doc.querySelector("#main"),view=doc.querySelector("#view"),toggle=doc.querySelector("[data-traffic-toggle]");
 if(!main||!view||!toggle||typeof win.matchMedia!=="function"||typeof win.MutationObserver!=="function")return null;
 const motion=win.matchMedia("(prefers-reduced-motion: reduce)"),compact=win.matchMedia("(max-width: 720px)");
 const key="primaris-space-traffic-paused-v1";let paused=false;
 try{paused=win.localStorage.getItem(key)==="1";}catch{}
 const layer=doc.createElement("div");layer.className="space-traffic";layer.setAttribute("aria-hidden","true");layer.hidden=true;
 const pool=new Map();let imagesReady=false,idleId=null,timerId=null;
 const dialog=doc.querySelector("#detail");let traffic3d=null,dialogObserver=null,trafficButton=null,loading3d=false,destroyed=false;
 if(toggle.parentNode){
  const button=doc.createElement("button");trafficButton=button;button.type="button";button.className="traffic-toggle";button.hidden=true;button.textContent="Trafic 3D (optionnel)";button.title="Maillage allégé autorisé, matériau neutre, un vaisseau à la fois";button.setAttribute("data-traffic-3d-toggle","");button.setAttribute("aria-pressed","false");toggle.parentNode.append(button);
  button.addEventListener("click",async()=>{
   if(traffic3d){traffic3d.toggle();sync();return;}
   if(loading3d||destroyed||button.disabled||button.hidden)return;
   loading3d=true;button.textContent="Vérification du trafic 3D…";sync();
   try{
    const [{createTraffic3d},{SHIP_MODELS}]=await Promise.all([import("./space-traffic-3d.mjs"),import("./ship-3d-index.mjs")]);
    if(destroyed)return;
    traffic3d=createTraffic3d({button,index:SHIP_MODELS});traffic3d.toggle();
   }catch{if(!destroyed)button.textContent="Réessayer le trafic 3D";}
   finally{loading3d=false;if(!destroyed)sync();}
  });
  if(dialog){dialogObserver=new win.MutationObserver(sync);dialogObserver.observe(dialog,{attributes:true,attributeFilter:["open"]});}
 }
 function sync3d(plan,elements,enabled){
  const compactMode=compact.matches,saveData=win.navigator?.connection?.saveData===true,dialogOpen=!!dialog?.open;
  if(traffic3d){traffic3d.sync({ships:plan,elements,enabled,compact:compactMode,saveData,dialogOpen});return;}
  if(trafficButton){trafficButton.hidden=compactMode||saveData;trafficButton.disabled=!enabled||dialogOpen||loading3d;}
 }
 function ship(item){
  if(pool.has(item.slug))return pool.get(item.slug);
  const el=doc.createElement("div");el.className="space-traffic-ship";el.dataset.ship=item.slug;el.dataset.shape=item.shape;el.dataset.modelId=item.id;el.dataset.image="pending";
  const entry={el,images:new Map(),direction:""};
  pool.set(item.slug,entry);return entry;
 }
 function selectLivery(item,entry,direction){
  entry.direction=direction;
  let p=entry.images.get(direction);
  if(!p){
   const img=doc.createElement("img");
   img.alt="";img.decoding="async";img.referrerPolicy="no-referrer";img.hidden=true;
   img.dataset.trafficSide=direction;
   p={img,state:"pending"};entry.images.set(direction,p);entry.el.append(img);
   const report=state=>{p.state=state;if(entry.direction===direction){img.hidden=state!=="ready";entry.el.dataset.image=state;}};
   img.addEventListener("load",()=>report("ready"));
   img.addEventListener("error",()=>report("unavailable"));
   const url=trafficLivery(item.slug,direction);
   if(url)img.src=url;else report("unavailable");
  }
  for(const [side,v] of entry.images)v.img.hidden=side!==direction||v.state!=="ready";
  entry.el.dataset.image=p.state;
 }
 function sync(){
  const route=doc.body.dataset.route,hero=route==="accueil"?view.querySelector(".public-hero"):route==="exercitus"?view.querySelector(".exercitus-landing"):null;
  const header=!hero&&!compact.matches&&stationScene(route)?view.querySelector(".page-title[data-scene]"):null;
  const target=hero||header||main;
  if(layer.parentNode!==target){
   if(hero)hero.insertBefore(layer,hero.querySelector(".hero-shade"));
   else if(header)header.append(layer);
   else main.prepend(layer);
  }
  const enabled=trafficEnabled({paused,reduced:motion.matches,hidden:doc.hidden});
  const plan=hero?.querySelector("[data-home-video]")?[]:trafficPlan(route,compact.matches);
  layer.hidden=!enabled||plan.length===0;layer.dataset.route=route||"";
  toggle.hidden=false;toggle.disabled=motion.matches;toggle.setAttribute("aria-pressed",String(paused||motion.matches));
  toggle.textContent=motion.matches?"Trafic spatial : mouvement réduit":"Pause du trafic spatial";
  if(!enabled){sync3d(plan,[],false);return;}
  const active=plan.map((item,i)=>{const entry=ship(item);entry.el.dataset.lane=String(i);const flight=flightProfile(item,i);entry.el.dataset.depth=flight.depth;const formation=formationFor(route,item,i,compact.matches);entry.el.dataset.direction=formation.direction;entry.el.dataset.formation=formation.kind;entry.el.dataset.slot=formation.slot;entry.el.dataset.hull=formation.hull;entry.el.dataset.maneuver=stationManeuver(route,item,i,compact.matches);if(imagesReady)selectLivery(item,entry,formation.direction);return entry.el;});
  if(active.length!==layer.children.length||active.some((el,i)=>layer.children[i]!==el))layer.replaceChildren(...active);
  sync3d(plan,active,enabled);
 }
 function onToggle(){paused=!paused;try{win.localStorage.setItem(key,paused?"1":"0");}catch{}sync();}
 const observer=new win.MutationObserver(sync);observer.observe(view,{childList:true});
 observer.observe(doc.body,{attributes:true,attributeFilter:["data-route"]});
 const listen=(m,fn)=>{if(m.addEventListener){m.addEventListener("change",fn);return ()=>m.removeEventListener("change",fn);}if(m.addListener){m.addListener(fn);return ()=>m.removeListener(fn);}return ()=>{};};
 const unmotion=listen(motion,sync),uncompact=listen(compact,sync);
 toggle.addEventListener("click",onToggle);doc.addEventListener("visibilitychange",sync);sync();
 const enableImages=()=>{imagesReady=true;sync();};
 if(typeof win.requestIdleCallback==="function")idleId=win.requestIdleCallback(enableImages,{timeout:1500});else timerId=win.setTimeout(enableImages,600);
 return {sync,destroy(){destroyed=true;observer.disconnect();dialogObserver?.disconnect();if(traffic3d)traffic3d.destroy();else trafficButton?.remove();unmotion();uncompact();if(idleId!==null)win.cancelIdleCallback?.(idleId);if(timerId!==null)win.clearTimeout(timerId);toggle.removeEventListener("click",onToggle);doc.removeEventListener("visibilitychange",sync);layer.remove();toggle.hidden=true;pool.clear();}};
}

// R27.31 — exact Star Citizen station screenshots; source-hosted, not republished.
// Display attribution and source; no official affiliation or rights grant implied.
const STATION_SCENES=Object.freeze({"seraphim":{"name":"Seraphim Station","planet":"Crusader","image":"https://media.starcitizen.tools/thumb/9/9f/Seraphim_Station.png/1200px-Seraphim_Station.png","source":"https://starcitizen.tools/File:Seraphim_Station.png","credit":"Hasgaha · CC BY-SA 4.0 · © CIG"},"everus":{"name":"Everus Harbor","planet":"Hurston","image":"https://cdn.star-citizen.wiki/images/8/86/Everus_Harbor_-_Exterior_Bild_2.jpg","source":"https://star-citizen.wiki/Datei:Everus_Harbor_-_Exterior_Bild_2.jpg","credit":"Star Citizen Wiki · © CIG"},"baijini":{"name":"Baijini Point","planet":"ArcCorp","image":"https://media.starcitizen.tools/6/6e/Arccorp-baijini-point-01.jpg?version=1e8324bfa9b217873f63745f2bc78214","source":"https://starcitizen.tools/File:Arccorp-baijini-point-01.jpg","credit":"Jonrellim · CC BY-SA 4.0 · © CIG"},"tressler":{"name":"Port Tressler","planet":"microTech","image":"https://cdn.star-citizen.wiki/images/4/47/Port_Tressler.png","source":"https://star-citizen.wiki/Datei:Port_Tressler.png","credit":"Star Citizen Wiki · © CIG"}});Object.values(STATION_SCENES).forEach(Object.freeze);
const STATION_ROUTES=Object.freeze({"accueil":"seraphim","organisation":"everus","carrieres":"tressler","flottes":"seraphim","missions":"everus","hangar":"tressler","marche":"baijini","communaute":"baijini"});
export function stationScene(route){return Object.hasOwn(STATION_ROUTES,route)?STATION_SCENES[STATION_ROUTES[route]]:null;}
