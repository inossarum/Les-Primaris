import {militaryDivision,scopeLegacyLinks} from "./legacy-navigation.mjs";
const paths=Object.freeze({
 exploration:Object.freeze({name:"Exploration",ship:"Carrack",duty:"Au poste de navigation, tu prépares la route avec le pilote et notes les points d’intérêt à partager au retour.",image:"Cartographier la frontière",brief:"carrack",department:"explorationDepartment",intro:"J’aimerais explorer en équipage, participer à la navigation et ramener des relevés utiles aux prochaines sorties."}),
 transport:Object.freeze({name:"Transport & commerce",ship:"Cutlass Black",duty:"Avant le départ, tu répartis le chargement avec l’équipage ; en route, tu suis la cargaison jusqu’à la livraison.",image:"Relier deux stations",brief:"cutlass",department:"tradingDepartment",intro:"J’aimerais organiser des convois, prendre ma part du chargement et livrer avec l’équipage."}),
 industrie:Object.freeze({name:"Industrie",ship:"Prospector",duty:"Tu repères un gisement et prépares avec l’équipage le retour vers la raffinerie et la remise de la cargaison.",image:"Du gisement à la raffinerie",brief:"prospector",department:"industryDepartment",intro:"J’aimerais apprendre la prospection et coordonner le trajet du gisement à la raffinerie."}),
 decouvrir:Object.freeze({name:"Découvrir les métiers",ship:null,duty:"Compare les métiers à bord et les vaisseaux. Tu peux te présenter sur RSI sans avoir arrêté ton choix.",image:"Choisir avec l’équipage",brief:null,department:null,intro:"Je n’ai pas encore choisi mon rôle. J’aimerais découvrir vos activités en équipage avant de me spécialiser."})
});
const own=id=>typeof id==="string"&&Object.hasOwn(paths,id);
const tidy=(x,size)=>typeof x==="string"?Array.from(x.trim().replace(/[\u0000-\u001f\u007f]+/g," ")).slice(0,size).join(""):"";
// Only a public route choice is carried by links, never a draft field.
export function linkedRecruitmentChoice(hash){
 const r=/^#\/(?:recrutement|carrieres|flottes|missions|communaute)(?:\?([^#]*))?$/.exec(String(hash));
 if(!r)return null;
 const a=new URLSearchParams(r[1]||"").getAll("voie");
 return a.length===1&&own(a[0])?a[0]:null;
}
export function routeChoice(hash){
 return /^#\/recrutement(?:\?|$)/.test(String(hash))?(linkedRecruitmentChoice(hash)||"decouvrir"):"decouvrir";
}
const memoryKey=branch=>"primaris.recruitment.route.v1."+(branch==="exercitus"?"exercitus":"civil");
export function recruitmentMemoryBranch(hash){
 const r=/^#\/recrutement(?:\?([^#]*))?$/.exec(String(hash));
 const a=new URLSearchParams(r?.[1]||"").getAll("branche");
 return a.length===1&&a[0]==="exercitus"?"exercitus":"civil";
}
export function rememberedRecruitmentChoice(storage,branch){
 try{const id=storage?.getItem(memoryKey(branch));return own(id)?id:null;}
 catch{return null;}
}
export function rememberRecruitmentChoice(storage,branch,id){
 if(!own(id)||!storage)return false;
 try{storage.setItem(memoryKey(branch),id);return true;}
 catch{return false;}
}
export function forgetRecruitmentChoice(storage,branch){
 if(!storage)return false;
 try{storage.removeItem(memoryKey(branch));return true;}
 catch{return false;}
}
export function resumeRecruitmentChoice(hash,storage){
 return (/^#\/recrutement(?:\?|$)/.test(String(hash))?linkedRecruitmentChoice(hash):null)
   ||rememberedRecruitmentChoice(storage,recruitmentMemoryBranch(hash))||"decouvrir";
}
export function recruitmentChoiceHash(branch,id,division=""){
 const pairs=[];
 if(own(id))pairs.push("voie="+encodeURIComponent(id));
 if(branch==="exercitus"){pairs.push("branche=exercitus");if(["infanterie","aerospatiale"].includes(division))pairs.push("division="+division);}
 return "#/recrutement"+(pairs.length?"?"+pairs.join("&"):"");
}
function browserRecruitmentStorage(){
 try{return globalThis.localStorage;}catch{return null;}
}
export function recruitmentPathForBrief(ship){
 return Object.keys(paths).find(id=>paths[id].brief===ship&&ship!==null)||"decouvrir";
}
export function recruitmentRouteLinks(path){
 const id=own(path)?path:"decouvrir", selected=paths[id];
 const fragment="voie="+encodeURIComponent(id);
 return {
  career:"#/carrieres?"+(selected.department?"secteur=Civil&departement="+selected.department+"&":"")+fragment,
  fleet:"#/flottes?"+(selected.brief?"vaisseau="+selected.brief+"&":"")+fragment,
  brief:selected.brief?"#/briefing?sortie="+selected.brief:null,
  operations:"#/missions?"+fragment,
  community:"#/communaute?"+fragment
 };
}
// A contextual fleet action belongs to the career content, not the shared navigation.
export function recruitmentFleetAction(hash){
 if(!/^#\/carrieres(?:\?|$)/.test(String(hash)))return null;
 const id=linkedRecruitmentChoice(hash);
 if(!id||!paths[id].ship)return null;
 const q=new URLSearchParams(String(hash).split("?")[1]||"");
 const departments=q.getAll("departement"),sectors=q.getAll("secteur");
 if(departments.length>1||(departments.length===1&&departments[0]!==paths[id].department))return null;
 if(sectors.length>1||(sectors.length===1&&sectors[0]!=="Civil")||q.getAll("branche").some(v=>v!=="civil"))return null;
 return {href:recruitmentRouteLinks(id).fleet,label:"Voir la fiche du "+paths[id].ship};
}
export function applicationDraft({path,pseudo,reason}={}){
 const choice=own(path)?paths[path]:paths.decouvrir,n=tidy(pseudo,40),why=tidy(reason,280);
 return ["Bonjour les Primaris,", "",n?"Mon indicatif RSI : "+n+".":"J’aimerais vous rejoindre dans Star Citizen.",choice.intro, ...(why?["","Ce qui me motive : "+why]:[]),"","Au plaisir de vous rencontrer !"].join("\n");
}
export function mountRecruitmentGuide(root,route=location.hash){
 if(!root)return;
 root.innerHTML=`<section class="recruit-guide-grid" aria-label="Préparer votre candidature">
 <div class="recruit-guide-panel">
  <p class="public-kicker">01 / À BORD</p><h2>Où veux-tu commencer ?</h2>
  <p>Choisis un rôle pour découvrir une vraie fiche du site et essayer un scénario. Rien ne t’oblige à choisir dès maintenant.</p>
  <p>Seule la voie choisie peut être mémorisée sur cet appareil, jamais ton brouillon ni ton pseudo.</p>
  <fieldset class="recruit-guide-choices"><legend>Choisir une voie</legend>${Object.entries(paths).map(([id,p])=>`<label><input type="radio" name="recruit-branch" value="${id}"><span><strong>${p.name}</strong><small>${p.image}</small></span></label>`).join("")}</fieldset>
  <div class="actions"><button type="button" class="outline" data-recruit-forget hidden>Oublier la voie mémorisée</button></div>
  <p role="status" aria-live="polite" data-recruit-memory></p>
  <div class="crew-path recruit-guide-role">
   <div><p class="public-kicker">AU POSTE</p><strong data-recruit-role></strong><p data-recruit-duty aria-live="polite"></p></div>
   <div class="actions"><a class="outline" data-recruit-career href="#/carrieres">Voir les métiers</a><a class="outline" data-recruit-fleet href="#/flottes">Voir la flotte</a><a class="primary recruit-primary" data-recruit-brief href="#/accueil" hidden>Essayer le brief de sortie</a></div>
  </div>
  <p>Les briefs sont des exemples à essayer, pas des inscriptions. Les espaces de discussion réels sont réservés aux membres.</p>
  <div class="actions"><a class="outline" data-recruit-operations href="#/missions">Voir les opérations</a><a class="outline" data-recruit-community href="#/communaute">Découvrir la communauté</a></div>
 </div>
 <div class="recruit-guide-panel">
  <p class="public-kicker">02 / PREMIER CONTACT</p><h2>Prépare ton message</h2>
  <p>Tu peux partir de ce brouillon ou écrire le tien directement sur RSI.</p>
  <form data-recruit-form autocomplete="off">
   <label for="recruit-rsi-handle">Pseudo RSI <small>(facultatif)</small></label><input id="recruit-rsi-handle" maxlength="40" autocapitalize="off" spellcheck="false">
   <label for="recruit-reason">Ce qui te donne envie de jouer avec les Primaris <small>(facultatif)</small></label><textarea id="recruit-reason" maxlength="280" rows="2"></textarea>
   <label for="recruit-draft">Ton brouillon à copier</label><textarea id="recruit-draft" rows="7" readonly spellcheck="false"></textarea>
   <div class="actions"><button type="button" class="outline" data-recruit-copy>Copier le brouillon</button><button type="button" class="outline" data-recruit-clear>Vider mes champs</button></div>
  </form>
  <p class="recruit-guide-private">Le brouillon et le pseudo ne sont ni enregistrés ni envoyés par le site. Ils disparaissent quand tu quittes cette page.</p>
  <p role="status" aria-live="polite" data-recruit-status></p>
 </div>
 <div class="recruit-guide-panel recruit-guide-rsi">
  <div><p class="public-kicker">03 / EMBARQUEMENT · EMGP</p><h2>Candidate sur RSI</h2><p>Ouvre la fiche Les Primaris, connecte-toi puis sélectionne « Join us now! ». Tu peux candidater sans remplir le brouillon.</p></div>
  <a class="primary recruit-primary" href="https://robertsspaceindustries.com/en/orgs/EMGP" target="_blank" rel="noopener noreferrer">Ouvrir la fiche officielle RSI <span aria-hidden="true">↗</span><span class="recruit-sr"> (nouvel onglet)</span></a>
 </div>
 </section>`;
 const q=x=>root.querySelector(x);
 const copy=q("[data-recruit-copy]"),clear=q("[data-recruit-clear]"),status=q("[data-recruit-status]"),form=q("[data-recruit-form]");
 const output=q("#recruit-draft"),pseudo=q("#recruit-rsi-handle"),reason=q("#recruit-reason"),career=q("[data-recruit-career]"),brief=q("[data-recruit-brief]");
 const storage=browserRecruitmentStorage(),branch=recruitmentMemoryBranch(route),division=militaryDivision("recrutement",route);
 const forget=q("[data-recruit-forget]"),memoryStatus=q("[data-recruit-memory]");
 const replaceChoiceHash=(id)=>{
  // replaceState avoids unmounting the form on a radio change; no draft data goes into the URL.
  try{
   if(location.hash!==recruitmentChoiceHash(branch,id,division)){
    history.replaceState(history.state,"",recruitmentChoiceHash(branch,id,division));
   }
  }catch{}
 };
 let path=resumeRecruitmentChoice(route,storage),revision=0;
 const previous=rememberedRecruitmentChoice(storage,branch);
 forget.hidden=!previous;
 if(previous&&previous===path&&!linkedRecruitmentChoice(route))memoryStatus.textContent="Ta voie mémorisée a été retrouvée sur cet appareil.";
 const paint=()=>{
  const selected=paths[path], links=recruitmentRouteLinks(path);revision++;copy.disabled=false;
  output.value=applicationDraft({path,pseudo:pseudo.value,reason:reason.value});
  career.href=links.career;
  const fleet=q("[data-recruit-fleet]");
  fleet.href=links.fleet;
  fleet.textContent=selected.ship?"Voir la fiche du "+selected.ship:"Voir la flotte";
  q("[data-recruit-role]").textContent=selected.ship?"À bord du "+selected.ship:"À toi de trouver ta voie";
  q("[data-recruit-duty]").textContent=selected.duty;
  q("[data-recruit-operations]").href=links.operations;
  q("[data-recruit-community]").href=links.community;
  brief.hidden=!links.brief;
  brief.href=links.brief?(links.brief+(branch==="exercitus"?"&branche=exercitus":"")):"#/briefing";
  scopeLegacyLinks(root,branch,division);
 };
 q(`input[value="${path}"]`).checked=true;paint();
 root.addEventListener("change",e=>{
  if(e.target.name!=="recruit-branch"||!own(e.target.value))return;
  path=e.target.value;
  status.textContent="";
  replaceChoiceHash(path);
  const saved=rememberRecruitmentChoice(storage,branch,path);
  forget.hidden=!rememberedRecruitmentChoice(storage,branch);
  memoryStatus.textContent=saved?"Voie mémorisée sur cet appareil.":"La voie est choisie, mais ce navigateur ne peut pas la mémoriser.";
  paint();
 });
 forget.addEventListener("click",()=>{
  if(!forgetRecruitmentChoice(storage,branch)){
   memoryStatus.textContent="Impossible d’oublier la voie mémorisée dans ce navigateur.";
   return;
  }
  path="decouvrir";replaceChoiceHash(null);
  const fallback=q('input[value="decouvrir"]');fallback.checked=true;fallback.focus();
  forget.hidden=true;
  memoryStatus.textContent="Voie mémorisée oubliée.";
  paint();
 });
 form.addEventListener("submit",e=>e.preventDefault());
 form.addEventListener("input",()=>{status.textContent="";paint();});
 clear.addEventListener("click",()=>{pseudo.value="";reason.value="";paint();status.textContent="Champs vidés.";pseudo.focus();});
 copy.addEventListener("click",async()=>{
  const seq=revision;copy.disabled=true;
  try{
   if(!navigator.clipboard?.writeText)throw Error("unavailable");
   await navigator.clipboard.writeText(output.value);
   if(root.isConnected&&seq===revision)status.textContent="Brouillon copié. Colle-le sur RSI si tu veux l’utiliser.";
  }catch{
   if(root.isConnected&&seq===revision){output.focus();output.select();status.textContent="Le navigateur a bloqué la copie. Le texte est sélectionné : copie-le manuellement.";}
  }finally{if(root.isConnected&&seq===revision)copy.disabled=false;}
 });
}
