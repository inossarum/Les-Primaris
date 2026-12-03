// Optional real geometry. The release manifest is the only admission authority.
import {SHIP_MODELS} from "./ship-3d-index.mjs";
export const TRAFFIC_MAX_BYTES=4*1024*1024;
export const TRAFFIC_MAX_TRIANGLES=120000;
export function selectTrafficModel(ships,index=SHIP_MODELS){
 for(const ship of ships){
  const id=ship?.id;if(typeof id!=="string"||!/^[a-z0-9-]+$/.test(id)||!Object.hasOwn(index,id))continue;
  const item=index[id]?.lod;
  if(item?.path==="/fankit-models/"+id+"-lod.glb"&&Number.isInteger(item.bytes)&&item.bytes>=28&&item.bytes<=TRAFFIC_MAX_BYTES&&/^[a-f0-9]{64}$/.test(item.sha256))return {id,item};
 }
 return null;
}
async function loadTrafficModel(candidate,stage,signal,isLive){
 const {readModel}=await import("./ship-3d-model.mjs");
 if(!isLive())return;
 const bytes=await readModel(candidate.item,candidate.id,signal,true);
 if(!isLive())return;
 const {validateLocalGlb}=await import("./ship-3d-policy.mjs");
 validateLocalGlb(bytes);
 const {renderTrafficGlb}=await import("./ship-viewer.bundle.mjs");
 if(!isLive())return;
 return renderTrafficGlb(stage,bytes,isLive,TRAFFIC_MAX_TRIANGLES);
}
export function createTraffic3d({button,load=loadTrafficModel,index=SHIP_MODELS}){
 let opted=false,entry=null,closed=false;
 function stop(){
  const old=entry;entry=null;if(!old)return;
  old.abort.abort();old.dispose?.();delete old.stage.dataset.model3d;
 }
 function sync({ships=[],elements=[],enabled=false,compact=false,saveData=false,dialogOpen=false}={}){
  if(closed)return;
  const candidate=!compact&&!saveData?selectTrafficModel(ships,index):null;
  button.hidden=!candidate;button.disabled=!enabled||dialogOpen;
  button.setAttribute("aria-pressed",String(opted));
  const stage=candidate?elements[ships.findIndex(s=>s.id===candidate.id)]:null;
  if(!opted||!enabled||dialogOpen||!stage){stop();return;}
  if(entry?.id===candidate.id&&entry.stage===stage)return;
  stop();const current={id:candidate.id,stage,abort:new AbortController(),dispose:null};entry=current;stage.dataset.model3d="loading";
  const live=()=>entry===current&&!current.abort.signal.aborted&&!closed;
  Promise.resolve().then(()=>live()?load(candidate,stage,current.abort.signal,live):undefined).then(dispose=>{
   if(!live()){dispose?.();return;}
   if(typeof dispose!=="function")throw Error("Renderer unavailable");
   current.dispose=dispose;stage.dataset.model3d="ready";
  }).catch(()=>{if(live())stage.dataset.model3d="unavailable";});
 }
 return {sync,toggle(){opted=!opted;if(!opted)stop();},destroy(){closed=true;stop();button.remove();}};
}
