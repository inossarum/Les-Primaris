import {operationBranch} from "./operation-zones.mjs";
/** Member feature mounts remain lazy and are never called for public pages. */
const hubLinks=[
 ["operations-membres","Opérations","Compte serveur : consulter les sorties, s’inscrire et retrouver ses affectations selon les droits du compte.","Ouvrir les opérations"],
 ["canaux-membres","Messages","Compte serveur : salon Général, messages privés et annonces réservés aux membres autorisés.","Ouvrir les messages"],
 ["profil","Mon dossier","Compte serveur : connexion, profil et invitation. Brouillon local : préparer son identité RP sans compte.","Ouvrir mon dossier"],
 ["hangar","Mon hangar","Compte serveur : registre personnel. Brouillon local : sélections de vaisseaux sur cet appareil.","Ouvrir mon hangar"]
];
const hub='<section class="member-hub trade-panel" aria-labelledby="crew-choose"><h2 id="crew-choose">Que voulez-vous faire ?</h2><p class="info"><strong>Compte serveur :</strong> les accès, rôles et données officielles sont vérifiés par le serveur. <strong>Brouillon local :</strong> préparation sur cet appareil, sans compte ni droits attribués. Aucun transfert automatique entre les deux.</p><nav aria-label="Rubriques de l’espace équipage"><div class="cards two">'+hubLinks.map(([id,label,desc,action])=>'<article class="card"><h3>'+label+'</h3><p>'+desc+'</p><div class="actions"><a class="outline" href="#/'+id+'">'+action+'</a></div></article>').join("")+'</div></nav></section>';
const back='<nav class="actions" aria-label="Retour à l’espace équipage"><a class="outline" href="#/equipage">← Retour à l’espace équipage</a></nav>';
const accountHelp='<div class="info"><p>Cette rubrique utilise le compte serveur ; un brouillon local ne donne aucun accès. Si la session est absente ou expirée, ouvrez votre dossier pour vérifier votre connexion et charger votre compte, puis revenez ici.</p><div class="actions"><a class="outline" href="#/profil">Vérifier mon compte dans mon dossier</a></div></div>';
const surfaces=Object.freeze({
 "equipage":Object.freeze({title:"Espace équipage",description:"Opérations, messages, dossier et hangar.",html:hub,launch(){}}),
 "operations-membres":Object.freeze({
  title:"Opérations de l’équipage",description:"Inscription aux opérations, affectations et académie, après vérification de votre compte.",
  html:back+accountHelp+'<section class="trade-panel remote-member" id="operations-live"></section><section class="trade-panel remote-member" id="academy-live"></section>',
  launch(mount,hash){const branch=operationBranch(hash);mount("operations-live",()=>import("./operations-client.mjs"),(m,r)=>m.mountOperations(r,branch));mount("academy-live",()=>import("./academy-client.mjs"),(m,r)=>m.mountAcademy(r));}
 }),
 "canaux-membres":Object.freeze({
  title:"Messages et annonces",description:"Salon Général, messages privés et fil réservé aux membres actifs.",
  html:back+accountHelp+'<section class="trade-panel remote-member" id="communication-live"></section><section class="trade-panel remote-member" id="community-live"></section>',
  launch(mount){mount("communication-live",()=>import("./crew-chat.mjs"),(m,r)=>m.mountCrewChat(r));mount("community-live",()=>import("./community-client.mjs"),(m,r)=>m.mountCommunity(r));}
 })
});
export function memberSurface(id,hash=""){
 if(!Object.hasOwn(surfaces,id))return null;
 const surface=surfaces[id],branch=id==="operations-membres"?operationBranch(hash):null;
 if(!branch)return surface;
 return {...surface,title:branch.label,description:"Inscriptions et affectations du secteur "+branch.sector.toLowerCase()+". L’accès et les rôles sont vérifiés par le serveur."};
}
