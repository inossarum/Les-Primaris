import {safeImage} from "./ship-media.mjs";

export const CURSOR_SHIPS = Object.freeze({civil:"orig-100i",exercitus:"anvl-arrow"});
export const supportsShipPointer = ({fine, hover, reduce, saveData}) => fine && hover && !reduce && !saveData;
export const supportsSalvo = ({branch, pointer, primary, control}) => branch==="exercitus"&&pointer==="mouse"&&primary&&!control;
const quietZone="input, select, textarea, [contenteditable], [role=textbox], iframe, dialog, video, [data-no-ship-pointer]";
export function mountShipPointer(){
 const fine=matchMedia("(any-pointer:fine)"),hover=matchMedia("(any-hover:hover)"),reduce=matchMedia("(prefers-reduced-motion:reduce)");
 const permitted=()=>supportsShipPointer({fine:fine.matches,hover:hover.matches,reduce:reduce.matches,saveData:navigator.connection?.saveData===true});
 const layer=document.createElement("div");layer.className="ship-pointer-layer";layer.setAttribute("aria-hidden","true");layer.hidden=true;
 const hull=document.createElement("img");hull.className="ship-pointer-hull";hull.alt="";hull.draggable=false;hull.decoding="async";hull.referrerPolicy="no-referrer";hull.hidden=true;layer.append(hull);
 let branch, frame=0, x=0,y=0,lastShot=-Infinity;
 const hide=()=>{layer.hidden=true;cancelAnimationFrame(frame);frame=0;layer.querySelectorAll(".ship-pointer-salvo").forEach(n=>n.remove());};
 const good=event=>permitted()&&event.pointerType==="mouse"&&!!CURSOR_SHIPS[document.body.dataset.branch]&&!event.target.closest?.(quietZone);
 hull.addEventListener("load",()=>{hull.hidden=!hull.naturalWidth;});
 hull.addEventListener("error",()=>{hull.hidden=true;});
 function move(ev){
  if(!good(ev)){hide();return;}
  const next=document.body.dataset.branch;
  if(next!==branch){hide();branch=next;layer.dataset.ship=CURSOR_SHIPS[branch];hull.hidden=true;hull.src=safeImage(CURSOR_SHIPS[branch]);}
  if(!layer.isConnected)document.body.append(layer);
  x=ev.clientX;y=ev.clientY;
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;hull.style.transform="translate3d("+Math.round(x+8)+"px,"+Math.round(y+3)+"px,0)";layer.hidden=false;});
 }
 function shoot(ev){
  if(!good(ev)||!supportsSalvo({branch:document.body.dataset.branch,pointer:ev.pointerType,primary:ev.button===0,control:ev.ctrlKey||ev.altKey||ev.metaKey||ev.shiftKey})||layer.hidden||hull.hidden||performance.now()-lastShot<210)return;
  lastShot=performance.now();const burst=document.createElement("span");burst.className="ship-pointer-salvo";burst.style.left=(ev.clientX+22)+"px";burst.style.top=ev.clientY+"px";layer.append(burst);
  const a=burst.animate([{transform:"translate(0,0)",opacity:.95},{transform:"translate(42px,-19px)",opacity:0}],{duration:225,easing:"ease-out"});a.finished.then(()=>burst.remove(),()=>burst.remove());
 }
 window.addEventListener("pointermove",move,{passive:true});
 window.addEventListener("click",shoot,{passive:true,capture:true});
 window.addEventListener("pointerout",ev=>{if(!ev.relatedTarget)hide();},{passive:true});
 window.addEventListener("blur",hide);
 window.addEventListener("hashchange",hide);
 window.addEventListener("keydown",ev=>{if(ev.key==="Tab"||ev.key==="Escape")hide();});
 for(const m of [fine,hover,reduce])m.addEventListener("change",hide);
}
