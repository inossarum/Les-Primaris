import fs from "node:fs/promises";
import {createHash} from "node:crypto";
import {pathToFileURL} from "node:url";
export function projectAvailability(registry,inventory){
 if(registry?.schema!=="primaris.published-qualification-registry.v1"||!Array.isArray(registry.rows)||!Array.isArray(inventory))throw Error("Invalid registry");
 const ids=new Map();
 for(const x of inventory){if(typeof x.id!=="string"||!/^[a-z0-9-]+$/.test(x.id)||ids.has(x.id))throw Error("Invalid inventory ID");ids.set(x.id,x.name);}
 if(registry.rows.length!==ids.size)throw Error("Incomplete registry");
 const missing=new Set(registry.rows.filter(x=>x.status==="SOURCE_MISSING").map(x=>x.id)),leads=new Set(),seenLeads=new Set();
 const recovery=registry.sourceRecovery?.rows??[];
 if(!Array.isArray(recovery))throw Error("Invalid source recovery");
 for(const r of recovery){
  if(!missing.has(r.id)||seenLeads.has(r.id)||r.releaseAuthorized!==false||r.identityVerified!==false||r.sourceSha256!==null||r.glbSha256!==null)throw Error("Invalid source recovery row");
  seenLeads.add(r.id);
  if(r.recoveryStatus==="LEAD_ONLY"&&r.lead&&typeof r.lead.type==="string")leads.add(r.id);
  else if(r.recoveryStatus!=="NO_EXACT_ASSET_REFERENCE_VERIFIED"||r.lead!==null)throw Error("Unknown recovery status");
 }
 const out=Object.create(null),counts=Object.create(null);
 for(const r of registry.rows){
  if(!ids.has(r.id)||ids.get(r.id)!==r.name||Object.hasOwn(out,r.id)||r.releaseAuthorized!==false)throw Error("Invalid registry identity or release flag");
  let code;
  switch(r.status){
   case "PUBLISHED_LOCAL_QUALIFICATION":if(r.rights==="FANKIT_LICENSE_CONDITIONS")code="f";else if(r.rights==="REDISTRIBUTION_UNVERIFIED")code="q";else throw Error("Unknown rights");break;
   case "SHARED_REFERENCE_PENDING":code="s";break;
   case "PUBLISHED_PROOF_MISSING":code="p";break;
   case "SOURCE_MISSING":code=leads.has(r.id)?"l":"m";break;
   case "PUBLISHED_REJECTION":code="r";break;
   default:throw Error("Unknown registry status");
  }
  out[r.id]=code;counts[r.status]=(counts[r.status]||0)+1;
 }
 if(!registry.counts||Object.keys(counts).length!==Object.keys(registry.counts).length||Object.keys(counts).some(k=>counts[k]!==registry.counts[k]))throw Error("Registry counts mismatch");
 return out;
}
function describeShip3dAvailability(id,states=SHIP_3D_EVIDENCE){
 const labels={
 f:"Source Fankit qualifiée hors ligne. Modèle non intégré à cette version du site.",
 q:"Qualification technique locale documentée. Modèle non intégré au site.",
 s:"Référence partagée : géométrie propre à cette variante non vérifiée. Aucun modèle intégré.",
 p:"Qualification individuelle non documentée dans le registre publié. Aucun modèle intégré.",
 l:"Piste de source identifiée, fichier 3D non qualifié. Aucun modèle intégré.",
 m:"Aucune source 3D exacte identifiée dans le registre. Aucun modèle intégré.",
 r:"Modèle rejeté aux contrôles de qualification. Aucun modèle intégré."
 };
 const code=typeof id==="string"&&Object.hasOwn(states,id)?states[id]:null;
 return typeof code==="string"&&Object.hasOwn(labels,code)?labels[code]:"État de qualification inconnu. Aucun modèle intégré à cette version.";
}
export function canonicalText(text){return text.replace(/\r\n/g,"\n");}
export function renderAvailabilityModule(registry,inventory,blob){
 if(typeof blob!=="string"||!/^[0-9a-f]{40}$/.test(blob))throw Error("Invalid registry blob");
 const states=projectAvailability(registry,inventory);
 return "// Generated offline from HOLOVIEWER-PUBLISHED-EVIDENCE-REGISTRY.json (Git blob "+blob+").\n// Metadata only. SHIP_MODELS is the independent release index; do not load assets from this module.\nexport const SHIP_3D_EVIDENCE=Object.freeze("+JSON.stringify(states)+");\nexport "+canonicalText(describeShip3dAvailability.toString())+"\n";
}
export async function generate(){
 const raw=Buffer.from(canonicalText(await fs.readFile(new URL("./HOLOVIEWER-PUBLISHED-EVIDENCE-REGISTRY.json",import.meta.url),"utf8")),"utf8");
 const blob=createHash("sha1").update("blob "+raw.length+"\0").update(raw).digest("hex");
 const inv=JSON.parse(await fs.readFile(new URL("./HOLOVIEWER-INVENTORY.json",import.meta.url),"utf8"));
 return renderAvailabilityModule(JSON.parse(raw.toString("utf8")),inv.rows,blob);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const output=await generate();
 const target=new URL("./public/ship-3d-availability.mjs",import.meta.url);
 if(process.argv.includes("--check")){if(canonicalText(await fs.readFile(target,"utf8"))!==output)throw Error("Availability projection stale");}
 else await fs.writeFile(target,output);
}
