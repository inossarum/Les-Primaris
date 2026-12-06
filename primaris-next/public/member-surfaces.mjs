import {operationBranch} from "./operation-zones.mjs";
/** Member feature mounts remain lazy and are never called for public pages. */
const hubLinks=[
 ["operations-membres","Opérations","Consulter les sorties, s’inscrire et retrouver son poste."],
 ["canaux-membres","Messages","Ouvrir le salon Général, les messages privés et les annonces."],
 ["profil","Mon dossier","Se connecter et gérer son profil ou une invitation."],
 ["hangar","Mon hangar","Retrouver ses vaisseaux et ses sélections locales."]
];
const hub='<section class="member-hub trade-panel" aria-labelledby="crew-choose"><h2 id="crew-choose">Que voulez-vous faire ?</h2><nav aria-label="Rubriques de l’espace équipage"><div class="cards two">'+hubLinks.map(([id,label,desc])=>'<article class="card"><h3><a href="#/'+id+'">'+label+'</a></h3><p>'+desc+'</p></article>').join("")+'</div></nav></section>';
const back='<div class="actions"><a href="#/equipage">← Toutes les rubriques équipage</a></div>';
const surfaces=Object.freeze({
 "equipage":Object.freeze({title:"Espace équipage",description:"Opérations, messages, dossier et hangar.",html:hub,launch(){}}),
 "operations-membres":Object.freeze({
  title:"Opérations de l’équipage",description:"Inscription aux opérations, affectations et académie, après vérification de votre compte.",
  html:back+'<section class="trade-panel remote-member" id="operations-live"></section><section class="trade-panel remote-member" id="academy-live"></section>',
  launch(mount,hash){const branch=operationBranch(hash);mount("operations-live",()=>import("./operations-client.mjs"),(m,r)=>m.mountOperations(r,branch));mount("academy-live",()=>import("./academy-client.mjs"),(m,r)=>m.mountAcademy(r));}
 }),
 "canaux-membres":Object.freeze({
  title:"Messages et annonces",description:"Salon Général, messages privés et fil réservé aux membres actifs.",
  html:back+'<section class="trade-panel remote-member" id="communication-live"></section><section class="trade-panel remote-member" id="community-live"></section>',
  launch(mount){mount("communication-live",()=>import("./crew-chat.mjs"),(m,r)=>m.mountCrewChat(r));mount("community-live",()=>import("./community-client.mjs"),(m,r)=>m.mountCommunity(r));}
 })
});
export function memberSurface(id,hash=""){
 if(!Object.hasOwn(surfaces,id))return null;
 const surface=surfaces[id],branch=id==="operations-membres"?operationBranch(hash):null;
 if(!branch)return surface;
 return {...surface,title:branch.label,description:"Inscriptions et affectations du secteur "+branch.sector.toLowerCase()+". L’accès et les rôles sont vérifiés par le serveur."};
}
