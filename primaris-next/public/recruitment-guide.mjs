const paths=Object.freeze({
 exploration:Object.freeze({name:"Exploration",image:"Cartographier la frontière",brief:"carrack",department:"explorationDepartment",intro:"J’aimerais explorer en équipage, participer à la navigation et ramener des relevés utiles aux prochaines sorties."}),
 transport:Object.freeze({name:"Transport & commerce",image:"Relier deux stations",brief:"cutlass",department:"tradingDepartment",intro:"J’aimerais organiser des convois, prendre ma part du chargement et livrer avec l’équipage."}),
 industrie:Object.freeze({name:"Industrie",image:"Du gisement à la raffinerie",brief:"prospector",department:"industryDepartment",intro:"J’aimerais apprendre la prospection et coordonner le trajet du gisement à la raffinerie."}),
 decouvrir:Object.freeze({name:"Découvrir les métiers",image:"Choisir avec l’équipage",brief:null,department:null,intro:"Je n’ai pas encore choisi mon rôle. J’aimerais découvrir vos activités en équipage avant de me spécialiser."})
});
const own=id=>typeof id==="string"&&Object.hasOwn(paths,id);
const tidy=(x,size)=>typeof x==="string"?Array.from(x.trim().replace(/[\u0000-\u001f\u007f]+/g," ")).slice(0,size).join(""):"";
export function routeChoice(hash){
 const r=/^#\/recrutement(?:\?([^#]*))?$/.exec(String(hash));
 const a=new URLSearchParams(r?.[1]||"").getAll("voie");
 return a.length===1&&own(a[0])?a[0]:"decouvrir";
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
  <fieldset class="recruit-guide-choices"><legend>Choisir une voie</legend>${Object.entries(paths).map(([id,p])=>`<label><input type="radio" name="recruit-branch" value="${id}"><span><strong>${p.name}</strong><small>${p.image}</small></span></label>`).join("")}</fieldset>
  <div class="actions"><a class="outline" data-recruit-career href="#/carrieres">Voir les métiers</a><a class="outline" data-recruit-brief href="#/accueil" hidden>Essayer le brief de sortie</a></div>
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
  <p class="recruit-guide-private">Rien n’est enregistré ni envoyé par le site. Le brouillon disparaît si tu quittes cette page.</p>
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
 let path=routeChoice(route),revision=0;
 const paint=()=>{
  const selected=paths[path];revision++;copy.disabled=false;
  output.value=applicationDraft({path,pseudo:pseudo.value,reason:reason.value});
  career.href=selected.department?"#/carrieres?secteur=Civil&departement="+selected.department:"#/carrieres";
  brief.hidden=!selected.brief;brief.href=selected.brief?"#/accueil?sortie="+selected.brief:"#/accueil";
 };
 q(`input[value="${path}"]`).checked=true;paint();
 root.addEventListener("change",e=>{if(e.target.name==="recruit-branch"&&own(e.target.value)){path=e.target.value;status.textContent="";paint();}});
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
