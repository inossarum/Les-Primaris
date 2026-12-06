import {operationBranch} from "./operation-zones.mjs";
/** Member feature mounts remain lazy and are never called for public pages. */
const surfaces=Object.freeze({
 "operations-membres":Object.freeze({
  title:"Opérations de l’équipage",description:"Inscription aux opérations, affectations et académie, après vérification de votre compte.",
  html:'<section class="trade-panel remote-member" id="operations-live"></section><section class="trade-panel remote-member" id="academy-live"></section>',
  launch(mount,hash){const branch=operationBranch(hash);mount("operations-live",()=>import("./operations-client.mjs"),(m,r)=>m.mountOperations(r,branch));mount("academy-live",()=>import("./academy-client.mjs"),(m,r)=>m.mountAcademy(r));}
 }),
 "canaux-membres":Object.freeze({
  title:"Communications de l’équipage",description:"Salon Général, messages privés et fil réservé aux membres actifs.",
  html:'<section class="trade-panel remote-member" id="communication-live"></section><section class="trade-panel remote-member" id="community-live"></section>',
  launch(mount){mount("communication-live",()=>import("./communication-client.mjs"),(m,r)=>m.mountCommunication(r));mount("community-live",()=>import("./community-client.mjs"),(m,r)=>m.mountCommunity(r));}
 })
});
export function memberSurface(id,hash=""){
 if(!Object.hasOwn(surfaces,id))return null;
 const surface=surfaces[id],branch=id==="operations-membres"?operationBranch(hash):null;
 if(!branch)return surface;
 return {...surface,title:branch.label,description:"Inscriptions et affectations du secteur "+branch.sector.toLowerCase()+". L’accès et les rôles sont vérifiés par le serveur."};
}
