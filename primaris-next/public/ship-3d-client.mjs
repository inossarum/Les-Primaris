import {validateLocalGlb,MAX_GLB_BYTES} from "./ship-3d-policy.mjs";
import {SHIP_MODELS} from "./ship-3d-index.mjs";
import {describeShip3dAvailability} from "./ship-3d-availability.mjs";
import {HOLOVIEWER_SOURCE,HOLOVIEWER_CANDIDATES} from "./holoviewer-candidates.mjs";
const notice="This site is not endorsed by or affiliated with the Cloud Imperium or Roberts Space Industries group of companies. All game content and materials are copyright Cloud Imperium Rights LLC and Cloud Imperium Rights Ltd.. Star Citizen®, Squadron 42®, Roberts Space Industries®, and Cloud Imperium® are registered trademarks of Cloud Imperium Rights LLC. All rights reserved.";
async function readModel(item,id,signal,lod=false){
 if(!/^[a-z0-9-]+$/.test(id)||item.path!=="/fankit-models/"+id+(lod?"-lod":"")+".glb"||!Number.isInteger(item.bytes)||item.bytes<28||item.bytes>MAX_GLB_BYTES||!/^[a-f0-9]{64}$/.test(item.sha256))throw Error("Manifest invalide");
 const res=await fetch(item.path,{signal,redirect:"error",credentials:"same-origin",cache:"force-cache"});if(!res.ok||!res.body)throw Error("Modèle indisponible");
 const reader=res.body.getReader(),out=new Uint8Array(item.bytes);let offset=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;if(offset+value.length>out.length)throw Error("Taille inattendue");out.set(value,offset);offset+=value.length;}}finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
 if(offset!==out.length)throw Error("Modèle incomplet");
 const digest=[...new Uint8Array(await crypto.subtle.digest("SHA-256",out))].map(x=>x.toString(16).padStart(2,"0")).join("");if(digest!==item.sha256)throw Error("Empreinte invalide");return out.buffer;
}
export function mountShip3d(panel,dialog,shipId){
 panel.innerHTML='<p data-ship3d-source></p><p data-ship3d-availability hidden></p><p data-ship3d-credit></p><div data-ship3d-quality class="actions"></div><details><summary>Importer un fichier 3D local (optionnel)</summary><p>GLB autorisé : géométrie statique non compressée, sans textures, 20 Mio max. Le fichier reste sur cet appareil.</p><label>Fichier GLB <input type="file" accept=".glb,model/gltf-binary"></label></details><p role="status" data-ship3d-status></p><div data-ship3d-stage></div>';
 const input=panel.querySelector("input"),status=panel.querySelector("[data-ship3d-status]"),stage=panel.querySelector("[data-ship3d-stage]"),source=panel.querySelector("[data-ship3d-source]"),credit=panel.querySelector("[data-ship3d-credit]");
 const item=Object.hasOwn(SHIP_MODELS,shipId)?SHIP_MODELS[shipId]:null;
 source.textContent=item?"Holoviewer officiel CIG — Fankit du 19 novembre 2025. Géométrie convertie, matériau neutre, sans textures.":"Aucun Holoviewer officiel intégré pour ce modèle. Visionneuse locale disponible.";
 if(item){credit.textContent=notice;credit.className="ship-3d-credit";}
 if(!item){const availability=panel.querySelector("[data-ship3d-availability]");availability.textContent=describeShip3dAvailability(shipId);availability.hidden=false;}
 if(!item&&Object.hasOwn(HOLOVIEWER_CANDIDATES,shipId)){
  source.textContent="Référence Holoviewer recensée : "+HOLOVIEWER_CANDIDATES[shipId]+". Modèle non intégré au site ; visionneuse locale disponible.";
  const link=document.createElement("a");link.href=HOLOVIEWER_SOURCE;link.target="_blank";link.rel="noopener noreferrer";link.textContent="Consulter le répertoire externe des références ↗";link.setAttribute("data-holoviewer-reference","");source.append(document.createElement("br"),link);
 }
 let generation=0,dispose=null,controller=null;
 const clear=()=>{generation++;controller?.abort();controller=null;dispose?.();dispose=null;stage.replaceChildren();};
 const live=g=>g===generation&&panel.isConnected&&dialog.open;
 dialog.addEventListener("close",()=>{clear();panel.replaceChildren();},{once:true});
 async function load(getBytes,official){
  clear();const g=generation;controller=new AbortController();status.textContent=official?"Chargement du modèle officiel…":"Validation du modèle local…";
  try{
   const bytes=await getBytes(controller.signal);validateLocalGlb(bytes);if(!live(g))return;
   status.textContent="Chargement de la visionneuse…";
   const {renderShipGlb}=await import("./ship-viewer.bundle.mjs");if(!live(g))return;
   const stop=await renderShipGlb(stage,bytes,()=>live(g));if(!live(g)){stop?.();return;}dispose=stop;status.textContent=official?"Holoviewer officiel affiché. Rotation et zoom disponibles.":"Modèle local affiché. Rotation et zoom disponibles.";
  }catch{if(live(g)){stage.replaceChildren();status.textContent="Modèle refusé ou rendu indisponible. Le visuel 2D reste accessible.";}}
 }
 input.addEventListener("change",()=>{const file=input.files?.[0];if(!file)return;for(const btn of panel.querySelectorAll("[data-ship3d-quality] button"))btn.setAttribute("aria-pressed","false");source.textContent="Modèle local fourni par le membre ; identité non vérifiée.";credit.textContent="";load(()=>{if(file.size>MAX_GLB_BYTES||!file.name.toLowerCase().endsWith(".glb"))throw Error("Fichier incompatible");return file.arrayBuffer();},false);});
 if(item){
  const choices=panel.querySelector("[data-ship3d-quality]");
  const show=lite=>{
   source.textContent="Holoviewer officiel CIG — Fankit du 19 novembre 2025. "+(lite?"Version allégée.":"Version détaillée.")+" Matériau neutre, sans textures.";
   credit.textContent=notice;
   for(const btn of choices.querySelectorAll("button"))btn.setAttribute("aria-pressed",String((btn.hasAttribute("data-ship3d-lite"))===lite));
   load(signal=>readModel(lite?item.lod:item,shipId,signal,lite),true);
  };
  if(item.lod){
   for(const [lite,label] of [[true,"Version légère"],[false,"Détails complets"]]){const btn=document.createElement("button");btn.type="button";btn.className="outline";btn.textContent=label;btn.setAttribute(lite?"data-ship3d-lite":"data-ship3d-full","");btn.setAttribute("aria-pressed","false");btn.addEventListener("click",()=>show(lite));choices.append(btn);}
  }
  show(!!item.lod&&(matchMedia("(max-width: 600px)").matches||navigator.connection?.saveData===true));
 }
}
