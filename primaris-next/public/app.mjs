import {activitySector,activityExamples,civilActivityAllowed,safeAtlasMode,militaryBriefing,militaryRecruitment} from "./activity-branches.mjs";
import {verseConsole,verseMode,mountVerseConsole} from "./verse-console.mjs";
import {deckPlanState,deckPlanHref,deckPlanShipLink,renderDeckPlans} from "./deck-plans.mjs";
import {texturedShipUrl,TEXTURED_CATALOG_COUNT} from "./ship-texture-viewer.mjs";
import {fleetSurface} from "./fleet-surface.mjs";
import {crewDraft} from "./preflight.mjs";
import {routeZone} from "./site-zones.mjs";
import {memberSurface} from "./member-surfaces.mjs";
import {legacyBranch,legacyContextHref,primaryNavigation,legacyTarget,militaryDivision,scopeLegacyLinks} from "./legacy-navigation.mjs";
import {linkedRecruitmentChoice,recruitmentRouteLinks,recruitmentFleetAction} from "./recruitment-guide.mjs";
import {mountGuide} from "./guide-client.mjs";
import {mountSpaceTraffic,routeScene,routeShortcuts,stationScene} from "./space-traffic.mjs";
import {MEMBER_KEY,emptyProfile,cleanProfile,buildBackup,parseBackup,renderMember} from "./member.mjs";
import {atlasRoute,atlasNav} from "./atlas-nav.mjs";
import {SHIP_INDEX,DEPARTMENT_INDEX,RANK_INDEX as RANK_GROUPS} from "./catalog-index.mjs";
import {FLEETS,sanitizePlan,assignFleet} from "./fleet.mjs";
import {DEPARTMENT_LOGOS,NAV,SECTORS,CIVIL,MILITARY,MISSIONS,WIKI,MARKET,route,routeCategory,filterItems,toggleId,parseState,esc} from "./model-core.mjs";
(function appMain(){
const canonical=location.hash?null:legacyTarget(location.pathname);if(canonical)history.replaceState(null,"","/"+location.search+canonical);
const view=document.querySelector("#view"),nav=document.querySelector("#navigation"),dialog=document.querySelector("#detail"),detail=document.querySelector("#detailContent"),toast=document.querySelector("#toast"),menu=document.querySelector("#menuToggle"),sidebar=document.querySelector("#sidebar");
let state=parseState(null);try{state=parseState(localStorage.getItem("primaris-preview-v1"));}catch{}
let fleetPlan={};try{fleetPlan=sanitizePlan(JSON.parse(localStorage.getItem("primaris-fleet-plan-v1")||"{}"),state.hangar);}catch{}
let profile=emptyProfile(),memberWarning="";try{const raw=localStorage.getItem(MEMBER_KEY);if(raw!==null){const backup=parseBackup(raw);if(backup){profile=backup.profile;state=backup.state;fleetPlan=backup.fleetPlan;}else memberWarning="Sauvegarde locale illisible : anciennes sélections conservées, exportez avant de remplacer.";}}catch{memberWarning="Stockage local inaccessible.";}
const homeMarkup=view.innerHTML;
const tabMarkup=id=>document.getElementById("tab-"+id)?.innerHTML||"";

let current="accueil",q="",category="Tous",timer,limit=24,atlasContent=null;
let shipModule=null,careerModule=null,SHIPS=[],CATALOG_META=null;
function loadShips(){return import("./catalog.mjs").then(m=>{shipModule=m;SHIPS=m.SHIP_CATALOG;CATALOG_META=m.CATALOG_META;return m;});}
function loadCareers(){return import("./careers.mjs").then(m=>{careerModule=m;return m;});}
const e=esc;
const link=(id,text,kind="outline")=>`<a class="${kind}" href="#/${id}">${e(text)} <span aria-hidden="true">↗</span></a>`;
const btn=(action,id,text)=>`<button class="outline" type="button" data-action="${e(action)}" data-id="${e(id)}">${e(text)}</button>`;
const tag=(s,gold=false)=>`<span class="tag${gold?" gold":""}">${e(s)}</span>`;
function save(){fleetPlan=sanitizePlan(fleetPlan,state.hangar);try{const backup=buildBackup(profile,state,fleetPlan);if(!backup)throw Error("invalid state");localStorage.setItem(MEMBER_KEY,JSON.stringify(backup));memberWarning="";return true;}catch{memberWarning="Stockage indisponible : modification valable pour cette session.";notify(memberWarning);return false;}}
function notify(msg){toast.textContent=msg;toast.hidden=false;clearTimeout(timer);timer=setTimeout(()=>toast.hidden=true,3200);}
function stationImage(s){return s?`<img class="station-backdrop" data-station-image alt="" aria-hidden="true" referrerpolicy="no-referrer" decoding="async" width="1600" height="900" src="${e(s.image)}">`:"";}
function stationCredit(s){return s?`<a class="station-credit" href="${e(s.source)}" target="_blank" rel="noopener noreferrer">${e(s.name)} · ${e(s.planet)} / ${e(s.credit)}</a>`:"";}
function markStationImage(event){const img=event.target;if(img?.matches?.("img[data-station-image]"))img.dataset.stationState=event.type==="load"&&img.naturalWidth>0?"ready":"unavailable";}
view.addEventListener("load",markStationImage,true);view.addEventListener("error",markStationImage,true);
function title(label,heading,description){const station=stationScene(current),scene=routeScene(current),index=NAV.find(row=>row[0]===current),links=routeShortcuts(current,NAV);return `<header class="page-title" data-scene="${e(scene?.tone||"quiet")}">${stationImage(station)}<div class="page-title-copy"><div class="eyebrow">${e(label)} / PRIMARIS</div><h1>${e(heading)}</h1><p>${e(description)}</p>${stationCredit(station)}</div><div><span class="page-title-index">MODULE ${e(index?.[2]||"—")} / ${NAV.length}</span>${links.length?`<nav class="page-title-links" aria-label="Accès associés">${links.map(([id,name])=>`<a href="#/${e(id)}">${e(name)} <span aria-hidden="true">↗</span></a>`).join("")}</nav>`:""}</div></header>`;}
function heading(label,heading,href="",labelLink="Tout voir"){return `<div class="section-head"><div><div class="eyebrow">${e(label)}</div><h2>${e(heading)}</h2></div>${href?`<a href="#/${href}">${e(labelLink)} ↗</a>`:""}</div>`;}
function card({code="",name,category="",description="",actions="",variant="",media=""}){const logo=(current==="organisation"||current==="carrieres")&&Object.hasOwn(DEPARTMENT_LOGOS,name)?DEPARTMENT_LOGOS[name]:name==="Carrières multidépartements"?"./brand/phoenix-department.webp":null;return `<article class="card">${media|| (logo?`<div class="department-emblem"><img src="${e(logo)}" alt="" width="100" height="100" loading="lazy"></div>`:code?`<div class="card-art ${variant==="military"?"military":""}" aria-hidden="true"><div class="orbit"></div><span class="sigil">${e(code)}</span></div>`:"")}<div class="card-body">${category?tag(category,variant==="military"):""}<h3>${e(name)}</h3><p>${e(description)}</p>${actions?`<div class="actions">${actions}</div>`:""}</div></article>`;}
function cards(content,two=false){return `<div class="cards${two?" two":""}">${content||'<div class="empty">Aucun élément ne correspond à la recherche.</div>'}</div>`;}
function missionCard(m){return card({code:m.category==="Civil"?"CIV":"EX",name:m.name,category:m.category+" / "+m.type,description:m.location+" · "+m.slots+" — "+m.detail,variant:m.category==="Militaire"?"military":"",actions:btn("mission",m.id,"Dossier")+btn("save",m.id,state.saved.includes(m.id)?"Retirer du suivi":"Suivre")});}
function statusLabel(s){return s.inGame===true?"En jeu":s.inGame===false?"Non disponible en jeu":"Disponibilité non renseignée";}
function fleetSelect(s){return `<label class="fleet-select">Affectation projetée<select data-fleet-ship="${e(s.id)}"><option value="">Sans affectation</option>${FLEETS.map(f=>'<option value="'+e(f.id)+'"'+(fleetPlan[s.id]===f.id?' selected':'')+'>'+e(f.id+' '+f.name)+'</option>').join("")}</select></label>`;}
// Load the image index once, only when a ship card is actually rendered.
let mediaModule=null,mediaLoading=null,mediaFailed=false;
function renderMedia(ship,detail=false){
 if(mediaModule)return mediaModule.renderMedia(ship,detail);
 if(!mediaLoading)mediaLoading=import("./ship-media.mjs").then(m=>{
  mediaModule=m;
  for(const figure of document.querySelectorAll("figure[data-media-ship]")){
   const item=SHIPS.find(s=>s.id===figure.dataset.mediaShip);
   if(item&&figure.isConnected)figure.outerHTML=m.renderMedia(item,figure.dataset.mediaDetail==="true");
  }
 }).catch(()=>{
  mediaFailed=true;
  for(const figure of document.querySelectorAll("figure[data-media-ship]")){
   const label=figure.querySelector(".ship-unavailable");if(label)label.textContent="Visuel momentanément indisponible";
   figure.removeAttribute("aria-busy");figure.removeAttribute("data-media-ship");figure.removeAttribute("data-media-detail");
  }
 });
 return `<figure class="ship-media${detail?" ship-media-detail":""}"${mediaFailed?"":' data-media-ship="'+e(ship.id)+'" data-media-detail="'+detail+'" aria-busy="true"'}><div class="ship-unavailable">${mediaFailed?"Visuel momentanément indisponible":"Chargement du visuel…"}</div><figcaption class="ship-credit">${e(ship.name)}</figcaption></figure>`;
}
function texturedShipLink(s,detail=false){const url=texturedShipUrl(s);return url?`<a class="${detail?"primary":"outline"}" href="${e(url)}" target="_blank" rel="noopener noreferrer" data-textured-ship aria-label="Voir ${e(s.name)} en 3D texturée sur FleetYards (nouvel onglet)">${detail?"Voir en 3D texturée sur FleetYards":"3D texturée"} <span aria-hidden="true">↗</span></a>`:"";}
function shipCard(s){const stats=[s.maker,s.role,s.crew?"Équipage : "+s.crew:null,s.cargo!==null?"Fret : "+s.cargo+" SCU":null,statusLabel(s)].filter(Boolean).join(" · ");return card({code:s.maker.split(" ").map(w=>w[0]).join("").slice(0,3).toUpperCase(),name:s.name,category:s.category,description:stats,media:renderMedia(s),actions:btn("ship",s.id,"Fiche")+(current==="flottes"?texturedShipLink(s):"")+((current==="hangar"||(current==="flottes"&&fleetSurface(location.hash).showSelection))?btn("hangar",s.id,state.hangar.includes(s.id)?"Retirer du hangar":"Ajouter au hangar"):"")+(current==="hangar"?fleetSelect(s):"")});}
function fleetPanel(){const plan=sanitizePlan(fleetPlan,state.hangar);return `<section class="fleet-register"><div class="section-head"><div><div class="eyebrow">ORGANISATION HISTORIQUE / SIMULATION LOCALE</div><h2>Flottes Primaris</h2></div><a href="#/hangar">Gérer les affectations ↗</a></div><p>Les affectations ci-dessous sont votre préparation personnelle, pas l'inventaire réel de la corporation.</p><div class="fleet-grid">${FLEETS.filter(f=>f.sector===activitySector(current,location.hash)).map(f=>{const ships=SHIPS.filter(s=>plan[s.id]===f.id);return '<article class="fleet-row"><span class="tag">'+e(f.sector)+'</span><h3>'+e(f.id)+' — '+e(f.name)+'</h3><p>'+ships.length+' modèle(s) affecté(s)'+(ships.length?' · '+e(ships.map(s=>s.name).join(", ")):'')+'</p></article>';}).join("")}</div></section>`;}
function catalogNotice(){return `<div class="info catalog-source"><strong>${SHIPS.length} modèles référencés</strong> · Instantané du ${e(CATALOG_META.observed.slice(0,10))} · <a href="https://fleetyards.net/" target="_blank" rel="noopener noreferrer">FleetYards</a> · <strong>${TEXTURED_CATALOG_COUNT} modèles accessibles en 3D texturée</strong> via FleetYards · Les concepts restent en aperçu 2D lorsqu’aucun modèle texturé n’est disponible. Vérification Carrack : <a href="https://api.star-citizen.wiki/developers" target="_blank" rel="noopener noreferrer">Star Citizen Wiki API</a>. Données communautaires, susceptibles d'évoluer selon la version du jeu.</div>`;}
function openShip(s){if(!s)return;const rawDeckHref=deckPlanShipLink(s.id),deckHref=rawDeckHref&&legacyContextHref(rawDeckHref,legacyBranch(current,location.hash),militaryDivision(current,location.hash));const w=s.id==="carrack"?CATALOG_META.wiki:null;detail.innerHTML=`${tag(s.category)}<h2 id="detail-title">${e(s.name)}</h2>${renderMedia(s,true)}<div class="actions">${texturedShipLink(s,true)}${deckHref?`<a class="outline" href="${e(deckHref)}">Plans de bord</a>`:""}<button type="button" class="outline" data-ship3d-open data-ship-id="${e(s.id)}">Visionneuse locale (sans textures)</button></div>${texturedShipUrl(s)?"":'<p class="muted" data-textured-unavailable>Pas de modèle 3D texturé référencé pour cette variante. Le visuel 2D reste accessible.</p>'}<section data-ship3d-panel></section><p>${e(s.role)} · ${e(statusLabel(s))}</p><div class="detail-list"><div>Constructeur : <strong>${e(s.maker)}</strong></div><div>Équipage (FleetYards) : <strong>${e(s.crew??"Non renseigné")}</strong></div><div>Fret : <strong>${e(s.cargo===null?"Non renseigné":s.cargo+" SCU")}</strong></div><div>Longueur : <strong>${e(s.length===null?"Non renseignée":s.length+" m")}</strong></div><div>Statut fournisseur : <strong>${e(s.status||"Non renseigné")}</strong></div></div>${w?'<div class="info">Wiki ('+e(w.version)+') : '+e(w.crew.min)+' à '+e(w.crew.max)+' équipiers, '+e(w.cargo)+' SCU. Les sources peuvent différer par définition ou version.</div>':''}${catalogNotice()}`;dialog.showModal();}
function toolbar(items){if(current==="missions"||current==="carrieres")return '<div class="toolbar"><label for="query">Rechercher<input id="query" type="search" placeholder="Nom, type, mot-clé…"></label></div><div id="results"></div>';const opts=["Tous",...new Set(items.map(x=>x.category))];return `<div class="toolbar"><label for="query">Rechercher<input id="query" type="search" placeholder="Nom, type, mot-clé…" value="${e(q)}"></label><label for="category">Catégorie<select id="category">${opts.map(x=>`<option value="${e(x)}"${x===category?" selected":""}>${e(x)}</option>`).join("")}</select></label></div><div id="results"></div>`;}
function departmentCard(d){return card({code:d.category==="Civil"?"CIV":"EX",name:d.name,category:d.category,description:d.detail,actions:link("carrieres?secteur="+d.category+"&departement="+d.id,d.jobCount?d.jobCount+" métiers":"Voir la division"),variant:d.category==="Militaire"?"military":""});}
function careerResults(){const r=document.querySelector("#results");if(!r)return;const ds=careerModule.findCareers(q,activitySector(current,location.hash),careerModule.departmentFromHash(location.hash));r.innerHTML=ds.length?ds.map(d=>`<section class="career-department"><header class="career-head"><img src="${e(d.logo)}" alt="" width="76" height="76" loading="lazy"><div><div class="eyebrow">${e(d.category)} / ${d.jobs.length} fiche(s)</div><h2>${e(d.name)}</h2><p>${e(d.detail)}</p></div></header>${d.jobs.length?'<div class="career-grid">'+d.jobs.map(j=>`<article class="career-job">${j.icon?'<img src="'+e(j.icon)+'" width="72" height="72" alt="" loading="lazy">':''}<div><h3>${e(j.name)}</h3><p>${e(j.specialty||"Carrière Primaris")}</p></div>${btn("career",j.id,"Fiche")}</article>`).join("")+'</div>':'<div class="info">'+e(d.status||"Aucune fiche correspondante.")+'</div>'}</section>`).join(""):'<div class="empty">Aucun métier ne correspond à la recherche.</div>';}
function rankTable(){return RANK_GROUPS.map(([name,items])=>`<details class="rank-group"><summary>${e(name)} <span>${items.length} grades</span></summary><ul>${items.map(x=>'<li>'+e(x)+'</li>').join("")}</ul></details>`).join("");}
function listResults(){if(current==="encyclopedie"){const r=document.querySelector("#results");if(r&&atlasContent?.hash===location.hash)r.innerHTML=atlasContent.render(q,state.hangar);return;}if(current==="carrieres"){careerResults();return;}const r=document.querySelector("#results");if(!r)return;const sources={missions:activityExamples(MISSIONS,current,location.hash),flottes:SHIPS,encyclopedie:WIKI,marche:MARKET,carrieres:[...CIVIL.map((name,i)=>({id:"c"+i,name,category:"Civil",detail:"Carrières et affectations du secteur civil."})),...MILITARY.map((name,i)=>({id:"e"+i,name,category:"Militaire",detail:"Carrières et affectations de l'Exercitus."}))]};const items=filterItems(sources[current]||[],q,category);r.innerHTML=cards((current==="flottes"?items.slice(0,limit):items).map(m=>current==="missions"?missionCard(m):current==="flottes"?shipCard(m):card({code:current==="encyclopedie"?"DB":current==="marche"?"UEC":m.category==="Civil"?"CIV":"EX",name:m.name,category:m.category,description:m.detail,actions:btn("record",m.id,"Consulter"),variant:m.category==="Militaire"?"military":""})).join(""))+(current==="flottes"?`<div class="catalog-pagination"><p>${Math.min(limit,items.length)} / ${items.length} modèle(s)</p>${items.length>limit?btn("more","catalog","Afficher 24 de plus"):""}</div>`:""); }
function dashboard(){return homeMarkup;}
// Modules métier chargés uniquement pour la rubrique active. Les imports ES sont réutilisés par le navigateur.
function mountDeferred(id,load,mount){
 const root=document.getElementById(id);if(!root)return;
 root.setAttribute("aria-busy","true");root.innerHTML='<p role="status">Chargement du module…</p>';
 load().then(module=>{if(!root.isConnected)return;mount(module,root);root.removeAttribute("aria-busy");}).catch(()=>{if(!root.isConnected)return;root.removeAttribute("aria-busy");root.innerHTML='<p role="alert">Module indisponible. Les autres rubriques restent accessibles.</p><button class="outline" type="button" data-action="reload-module">Recharger la page pour réessayer</button>';});
}
function mountAtlas(){
 const hash=location.hash,v=safeAtlasMode(atlasRoute(hash),current,hash);
 const load=v.mode==="trade"?()=>Promise.all([import("./trade.mjs"),loadShips()]).then(([m])=>m):["resources","shops"].includes(v.mode)?()=>import("./economy.mjs"):()=>import("./atlas-celestial.mjs");
 mountDeferred("results",load,(m)=>{if(location.hash!==hash)return;atlasContent={hash,trade:v.mode==="trade"?m:null,render:(query,hangar)=>v.mode==="trade"?m.renderTrade(hangar):v.mode==="resources"?m.renderResources(query):v.mode==="shops"?m.renderShops(query):m.renderCelestial(v.mode,v.code,query,v.obj)};listResults();});
}
const crewPrompts=Object.freeze({
 organisation:["Une corporation, des rôles concrets","Passez des départements à votre première sortie."],
 carrieres:["Essayez un rôle en équipage","Votre brief transforme un métier en sortie à préparer."],
 flottes:["À quels postes monterez-vous ?","Revenez à la préparation de votre équipage."],
 missions:["Préparez le prochain départ","Essayez le brief hors inscription, avant une opération."],
 encyclopedie:["Des archives à la passerelle","Transformez vos découvertes en idée de sortie."],
 communaute:["Trouvez votre équipage","Les transmissions réelles sont réservées aux membres actifs."]
});
function appendCrewPath(){
 if(!Object.hasOwn(crewPrompts,current)||view.querySelector("[data-crew-path]")||!civilActivityAllowed(current,location.hash))return;
 const [heading,description]=crewPrompts[current],d=crewDraft();
 const selected=linkedRecruitmentChoice(location.hash);
 const fleetAction=current==="carrieres"?recruitmentFleetAction(location.hash):null;
 const applicationHref=selected?"#/recrutement?voie="+selected:"#/recrutement";
 const briefHref=selected?recruitmentRouteLinks(selected).brief||"#/briefing":"#/briefing?sortie="+d.id;
 const copy=selected?"Ouvrir mon brief":d.checked?"Reprendre · "+d.title+" ("+d.checked+"/3)":"Ouvrir mon brief · "+d.title;
 const header=view.querySelector(".page-title");if(!header)return;
 header.insertAdjacentHTML("afterend",`<aside class="crew-path" data-crew-path aria-label="Parcours d’embarquement"><div><div class="eyebrow">JOUER ENSEMBLE / PRIMARIS</div><strong>${e(heading)}</strong><p>${e(description)}</p></div><div class="actions">${fleetAction?`<a class="outline" data-recruit-fleet-step href="${e(fleetAction.href)}">${e(fleetAction.label)}</a>`:""}<a class="outline" href="${e(briefHref)}">${e(copy)} <span aria-hidden="true">↗</span></a><a class="primary recruit-primary" href="${e(applicationHref)}">Préparer ma candidature <span aria-hidden="true">→</span></a></div></aside>`);
}
const divisions=Object.freeze({
 infanterie:{label:"Infanterie",dept:"infantryDepartment",eyebrow:"DU CÔTÉ DU SOL",desc:"Infanterie de marine. Préparez votre sortie et trouvez votre place dans une escouade."},
 aerospatiale:{label:"Aérospatiale",dept:"aerospatialDepartment",eyebrow:"DU CÔTÉ DU VOL",desc:"Du pilotage à la coordination à bord. Découvrez les postes et les vaisseaux de la flotte."}
});
const divisionLinks=[["","Exercitus"],...Object.entries(divisions).map(([id,d])=>[id,d.label])];
const divisionHome=id=>"exercitus"+(id?"?division="+id:"");
const departmentLink=(id,d)=>"carrieres?secteur=Militaire&departement="+d.dept;
const divisionMark=d=>'<div class="division-emblem"><img src="./brand/'+d.dept+'.webp" width="72" height="72" alt=""></div>';
function militaryLanding(id){
 if(!id)return `<section class="public-hero home-landing exercitus-landing" aria-labelledby="exercitus-welcome">
    <img class="hero-scene" src="./brand/exercitus-en-vol.webp" width="960" height="432" alt="" fetchpriority="high">
    <video class="home-video" id="exercitus-film-video" data-home-video="military" muted playsinline loop preload="none" aria-hidden="true"></video>
    <div class="hero-shade"></div>
    <div class="public-wrap hero-content"><div class="exercitus-hero-copy"><p class="public-kicker">Star Citizen · Branche militaire</p>
      <h1 id="exercitus-welcome">L’Exercitus Primaris</h1>
      <p class="hero-description">Du pont d’envol au sol, à chacun son poste.</p>
    </div></div>
    <div class="hero-caption">
      <button class="home-video-toggle outline" type="button" data-home-video-toggle aria-controls="exercitus-film-video" hidden>Lire la vidéo</button>
      <a class="home-capture-credit" href="https://star-citizen.wiki/Datei:Comm-Link_18631_Scorpius_Trailer.mp4" target="_blank" rel="noopener noreferrer">Scorpius en vol · © CIG</a>
      <a class="home-video-credit" href="https://github.com/inossarum/Les-Primaris/blob/391c90a10aaad869ebb2d1a1dd1e4cd44b26627d/primaris-next/FILMS-PROVENANCE.md" target="_blank" rel="noopener noreferrer" hidden>Film Exercitus · sources · © CIG</a>
    </div>
  </section>`+
  `<section class="exercitus-sections" aria-labelledby="exercitus-sections-title">
    <h2 id="exercitus-sections-title">Choisissez votre subdivision</h2>
    <div class="division-grid">${Object.entries(divisions).map(([key,d])=>`
      <article class="card division-card exercitus-sector" data-division-style="${key}">
        <a class="exercitus-sector-link" href="#/${divisionHome(key)}" aria-labelledby="sector-${key}" aria-describedby="sector-description-${key}">
          ${divisionMark(d)}
          <div class="exercitus-sector-copy"><p class="eyebrow">${e(d.eyebrow)}</p>
            <h3 id="sector-${key}">${e(d.label)}</h3>
            <p id="sector-description-${key}">${e(d.desc)}</p>
          </div><span class="exercitus-sector-arrow" aria-hidden="true">→</span>
        </a>
      </article>`).join("")}</div>
  </section>`+
  '<div class="actions military-shared">'+link("menu-militaire","Menu militaire commun")+link("tableau-militaire","Tableau de l’Exercitus")+link("accueil","Revenir à l’accueil civil")+'</div>';
 const d=divisions[id];
 const branchCard=id==="aerospatiale"?{name:"Flotte de l’Exercitus",category:"VAISSEAUX",description:"Consultez les fiches du catalogue de la flotte.",actions:link("flottes?branche=exercitus&division="+id,"Voir la flotte")}:
  {name:"Préparer une sortie",category:"BRIEFING",description:"Répartissez les postes et préparez un plan local avec votre équipe.",actions:link("briefing?branche=exercitus&division="+id,"Ouvrir le briefing")};
 const intro=`<section class="exercitus-subdivision" aria-labelledby="subdivision-title">
    <div class="exercitus-subdivision-head">${divisionMark(d)}
      <div><p class="eyebrow">Exercitus · ${e(d.eyebrow)}</p>
        <h1 id="subdivision-title">${e(d.label)}</h1>
        <p>${e(d.desc)}</p>
      </div>
    </div>
    <div class="actions exercitus-subdivision-actions">${link(departmentLink(id,d),"Découvrir les métiers","primary")}${link("exercitus","Voir les deux subdivisions")}</div>
  </section>`;
 return intro+`<section class="exercitus-sections" aria-labelledby="subdivision-actions-title">
    <h2 id="subdivision-actions-title">Préparer votre prochaine sortie</h2>
    ${cards([branchCard,{name:"Tableau de l’Exercitus",category:"COMMUN AUX DEUX SUBDIVISIONS",description:"Retrouvez les annonces et les opérations de l’Exercitus.",actions:link("tableau-militaire?division="+id,"Ouvrir le tableau")}].map(card).join(""))}
  </section>`;
}
function finishRouteChrome(){
 appendCrewPath();
 const branch=legacyBranch(current,location.hash),division=militaryDivision(current,location.hash);document.body.dataset.branch=branch;document.body.dataset.division=division;
 scopeLegacyLinks(view,branch,division);scopeLegacyLinks(nav,branch,division);
 const subdiv=document.querySelector(".military-subnav");
 if(subdiv){subdiv.hidden=branch!=="exercitus";if(!subdiv.hidden)subdiv.innerHTML=divisionLinks.map(([id,label])=>`<a href="#/${divisionHome(id)}" ${id===division?'aria-current="true"':""}>${label}</a>`).join("");}
 for(const a of document.querySelectorAll("[data-legacy-branch]"))a.dataset.legacyBranch===branch?a.setAttribute("aria-current","true"):a.removeAttribute("aria-current");
 const links=primaryNavigation(current,location.hash,{zone:routeZone(current)});
 const linkHtml=({href,label,current})=>`<a href="${e(href)}"${current?' aria-current="'+current+'"':""}>${e(label)}</a>`;
 const bar=document.querySelector(".legacy-context");
 if(bar)bar.innerHTML=links.links.map(linkHtml).join("");
 const account=document.querySelector("[data-crew-entry]");
 const signIn=document.querySelector("[data-site-login]");
 if(signIn){signIn.href=legacyContextHref("#/connexion",branch,division);if(current==="connexion")signIn.setAttribute("aria-current","page");else signIn.removeAttribute("aria-current");}

 if(account){account.href=links.account.href;if(links.account.current)account.setAttribute("aria-current",links.account.current);else account.removeAttribute("aria-current");}
 document.title=current==="accueil"?"Les Primaris | Trouvez votre équipage dans Star Citizen":"Les Primaris — "+(NAV.find(x=>x[0]===current)?.[1]||"Portail");
 sidebar.classList.remove("open");menu.setAttribute("aria-expanded","false");
}
let openedShipRoute="";
function openLinkedShip(){
 if(current!=="flottes"||!shipModule)return;
 const hash=location.hash, queryAt=hash.indexOf("?");
 if(queryAt<0||hash===openedShipRoute)return;
 const id=new URLSearchParams(hash.slice(queryAt+1)).get("vaisseau");
 if(!id)return;
 openedShipRoute=hash;
 const ship=SHIPS.find(item=>item.id===id);
 if(ship){if(!dialog.open)openShip(ship);}else notify("Fiche introuvable. Le catalogue reste accessible.");
}
let verseCleanup=()=>{};
function render(){verseCleanup();verseCleanup=()=>{};atlasContent=null;current=route(location.hash);document.body.dataset.route=current;q="";limit=24;category=["missions","carrieres"].includes(current)?activitySector(current,location.hash):routeCategory(location.hash);document.body.dataset.zone=routeZone(current)||"public";const zone=routeZone(current)||"public";const extras=zone==="crew"?["marche","tableau-civil","tableau-militaire","administration"]:zone==="admin"?["equipage"]:["connexion","organisation","exercitus","menu-militaire","communaute","encyclopedie","marche","contact"];nav.innerHTML=extras.filter(id=>id!=="marche"||civilActivityAllowed(current,location.hash)).map(id=>NAV.find(x=>x[0]===id)).filter(Boolean).map(([id,name])=>`<a href="#/${id}" ${id===current?'aria-current="page"':""}>${e(id==="marche"?"Minage et magasins":name)}</a>`).join("");const headings={carrieres:["RECRUTEMENT","Carrières","Trouvez votre voie au sein des départements civils et de l'Exercitus."],flottes:fleetSurface(location.hash).showRegister?["REGISTRE","Flottes & équipages","Catalogue Star Citizen et préparation locale des flottes et équipages."]:["CATALOGUE","Flotte","Explorez les vaisseaux et véhicules de Star Citizen."],missions:["COMMANDement","Opérations","Missions collaboratives et exemples de préparation locale."],encyclopedie:["ARCHIVES","Encyclopédie","Systèmes, stations, vaisseaux et histoire de la faction."],marche:["ÉCONOMIE","Marché interne","Catégories et exemples d'annonces fictives. Aucun achat, paiement ou échange réel."]};
if(current==="connexion"){
 view.innerHTML='<div id="member-login-content"></div>';
 finishRouteChrome();mountDeferred("member-login-content",()=>import("./member-login-portal.mjs"),(m,r)=>m.mountMemberLoginPortal(r));
 return;
}
if(current==="marche"&&!civilActivityAllowed(current,location.hash)){
 view.innerHTML=title("EXERCITUS","Outils du secteur civil","Le minage, le commerce et les magasins sont réservés au parcours Civil.")+
   '<div class="actions"><a class="primary" href="#/marche?branche=civil">Basculer vers le Civil</a>'+link("missions","Voir les opérations Exercitus")+'</div>';
 finishRouteChrome();return;
}
if(current==="marche"){
 const mode=verseMode(location.hash);
 view.innerHTML=verseConsole(mode);
 finishRouteChrome();verseCleanup=mountVerseConsole(view.querySelector("[data-verse-mounted]"),mode);
 return;
}
const deckPlan=current==="flottes"?deckPlanState(location.hash):null;
if(deckPlan){view.innerHTML=title("FLOTTES / PLANS DE BORD","Plans de bord","Choisissez une variante et un pont, puis ouvrez le plan interactif sourcé.")+renderDeckPlans(deckPlan);finishRouteChrome();return;}
const needShips=(current==="flottes"||(current==="hangar"&&state.hangar.length>0))&&!shipModule;
const needCareers=current==="carrieres"&&!careerModule;
if(needShips||needCareers){const hash=location.hash;view.innerHTML=(current==="hangar"?title("ESPACE MEMBRE","Mon hangar","Gérez le registre serveur ou préparez vos sélections locales indépendantes."):title(...headings[current]))+'<section id="catalog-content"></section>';finishRouteChrome();mountDeferred("catalog-content",needShips?loadShips:loadCareers,()=>{if(location.hash===hash)render();});return;}
const surface=memberSurface(current,location.hash);
if(current==="accueil"){view.innerHTML=dashboard();}
else if(current==="briefing"){view.innerHTML=civilActivityAllowed(current,location.hash)?tabMarkup("briefing"):title("EXERCITUS","Préparer une sortie","Choisissez un exemple propre à la branche militaire.")+militaryBriefing(militaryDivision(current,location.hash));}
else if(current==="exercitus"){view.innerHTML=militaryLanding(militaryDivision(current,location.hash));}
else if(current==="menu-militaire"){
 const showRanks=new URLSearchParams((location.hash.split("?")[1]||"")).get("section")==="grades";
 view.innerHTML=title("EXERCITUS","Menu militaire","La navigation de l’Exercitus reprend l’organisation du site d’origine.")+cards([
 {name:"Les départements",category:"DISPONIBLE",description:"Consulter les carrières militaires.",actions:link("carrieres?secteur=Militaire","Voir les départements")},
 {name:"Les grades",category:"RÉFÉRENCE",description:"Consulter la liste des grades, sans rouvrir le chantier des insignes.",actions:link("menu-militaire?section=grades","Voir la liste")},
 {name:"Les brevets",category:"À RACCORDER",description:"La rubrique d’origine n’est pas reproduite à l’identique dans cette préversion."},
 {name:"Les tenues",category:"À RACCORDER",description:"Le vestiaire du site d’origine n’est pas réactivé."},
 {name:"Suivi des personnels",category:"ESPACE MEMBRE",description:"Opérations, affectations et académie de la préversion ; distinct du suivi historique.",actions:link("operations-membres?branche=exercitus","Ouvrir les opérations membres")},
 {name:"Tableau d’affichage militaire",category:"ÉQUIPAGE",description:"Retrouvez l’entrée militaire, séparée du tableau civil.",actions:link("tableau-militaire","Ouvrir le tableau")}
 ].map(card).join(""))+(showRanks?heading("RÉFÉRENCE","Les grades")+rankTable():"");
}
else if(current==="contact"){const context=legacyBranch(current,location.hash)==="exercitus"?"?branche=exercitus":"";
 view.innerHTML=title("CONTACT","Contacter les Primaris","Choisissez votre démarche sans envoyer de message depuis cette page.")+cards([
 {name:"Candidater sur RSI",category:"RECRUTEMENT",description:"Retrouvez le parcours et la fiche officielle EMGP.",actions:link("recrutement","Voir la candidature","primary")},
 {name:"Communications membres",category:"COMPTE",description:"Les conversations internes restent dans l’espace membre.",actions:link("canaux-membres"+context,"Ouvrir l’espace membre")}
 ].map(card).join(""));
}
else if(current==="tableau-civil"||current==="tableau-militaire"){
 const military=current==="tableau-militaire";
 view.innerHTML=title("TABLEAU D’AFFICHAGE","Tableau d’affichage "+(military?"militaire":"civil"),"Entrée héritée du site d’origine. Les vraies opérations et annonces restent dans les rubriques membres.")+cards([
 {name:"Opérations membres",category:"INSCRIPTIONS ET ÉQUIPAGES",description:"Accès soumis à la vérification du compte et des rôles.",actions:link("operations-membres?branche="+(military?"exercitus":"civil"),military?"Ouvrir les opérations de l’Exercitus":"Ouvrir les opérations civiles","primary")},
 {name:"Annonces de la corporation",category:"COMMUNICATIONS",description:"Le fil réel est distinct de la vitrine.",actions:link("canaux-membres"+(military?"?branche=exercitus":""),"Ouvrir le fil membre")}
 ].map(card).join(""))+heading("EXEMPLES FICTIFS","À quoi ressemble une sortie ?")+cards(MISSIONS.filter(m=>m.category===(military?"Militaire":"Civil")).slice(0,3).map(missionCard).join(""));
}
else if(surface){view.innerHTML=title("ESPACE ÉQUIPAGE",surface.title,surface.description)+surface.html;surface.launch(mountDeferred,location.hash);}
else if(current==="recrutement"){const civil=civilActivityAllowed(current,location.hash);view.innerHTML=title("RECRUTEMENT / EMGP",civil?"Prêt à embarquer ?":"Rejoindre l’Exercitus","Explore les rôles et candidate sur la fiche officielle des Primaris.")+(civil?'<div id="recruitment-public"></div>'+tabMarkup("recruitment"):militaryRecruitment(militaryDivision(current,location.hash)));}
else if(current==="organisation"){view.innerHTML=title("01 / CORPORATION","Organisation","Deux branches complémentaires, avec leurs propres métiers et leur chaîne de responsabilités.")+tabMarkup("organisation")+heading("CIVIL","Départements civils et métiers transversaux")+cards(DEPARTMENT_INDEX.filter(d=>d.category==="Civil").map(departmentCard).join(""))+heading("EXERCITUS","Divisions militaires")+cards(DEPARTMENT_INDEX.filter(d=>d.category==="Militaire").map(departmentCard).join(""))+heading("HIÉRARCHIE","Grades de l'Exercitus")+rankTable();}
else if(current==="encyclopedie"){view.innerHTML=title("ARCHIVES / ATLAS","Encyclopédie galactique","Explorer les systèmes stellaires, objets célestes et l’histoire de notre faction.")+atlasNav({economy:civilActivityAllowed(current,location.hash)})+'<label class="atlas-search" for="query">Rechercher dans cette vue<input id="query" type="search" placeholder="Nom, type ou affiliation…"></label><div id="results"></div>';mountAtlas();}
else if(headings[current]){const data=current==="missions"?activityExamples(MISSIONS,current,location.hash):current==="flottes"?SHIPS:current==="encyclopedie"?WIKI:current==="marche"?MARKET:[{category:"Civil"},{category:"Militaire"}];view.innerHTML=title(...headings[current])+(current==="missions"?'<div class="actions">'+link("operations-membres","Accéder aux opérations membres")+'</div>'+heading("DÉMONSTRATION LOCALE","Exemples de missions"):"")+(current==="flottes"?tabMarkup("fleet")+`<div class="actions"><a class="outline" href="${e(deckPlanHref())}">Plans de bord</a></div>`+catalogNotice()+(fleetSurface(location.hash).showRegister?fleetPanel():"")+(fleetSurface(location.hash).fromHangar?'<div class="actions">'+link("hangar","Retour à mon hangar")+'</div>':"")+heading("CATALOGUE","Vaisseaux et véhicules"):"")+(current==="carrieres"&&careerModule.departmentFromHash(location.hash)?'<div class="actions career-back">'+link("carrieres?secteur="+category,"Tous les départements")+'</div>':"")+toolbar(data);listResults();}
else if(current==="hangar"){view.innerHTML=title("ESPACE MEMBRE","Mon hangar","Gérez le registre serveur ou préparez vos sélections locales indépendantes.")+'<section class="trade-panel remote-member" id="remote-member"></section>'+`<div class="actions">${link("flottes?depuis=hangar","Ajouter des vaisseaux","primary")}</div>`+heading("REGISTRE LOCAL","Vaisseaux sélectionnés")+cards(SHIPS.filter(s=>state.hangar.includes(s.id)).map(shipCard).join("")||'<div class="empty">Votre hangar de démonstration est vide. Ajoutez un vaisseau depuis le catalogue.</div>');}
else if(current==="communaute"){view.innerHTML=title("VIE DE LA CORPORATION","Communauté","Découvrez comment les membres préparent leurs sorties et s’organisent en équipage.")+cards([
 {name:"Faire connaissance",category:"RECRUTEMENT",description:"Choisir un rôle et préparer sa candidature sur RSI.",actions:link("recrutement","Rejoindre les Primaris","primary")},
 {name:"Salon Général et messages privés",category:"ACCÈS MEMBRE",description:"Les conversations ne font pas partie de la vitrine. Elles se trouvent dans l’espace équipage.",actions:link("canaux-membres","Ouvrir les communications membres")}
 ].map(card).join(""));}
else if(current==="profil"){view.innerHTML=title("DOSSIER PERSONNEL","Espace personnel","Préparez votre identité RP, votre flotte et vos opérations.")+'<section class="trade-panel remote-member" id="remote-member"></section><section class="trade-panel" id="recruit-candidate"></section>'+heading("BROUILLON HORS COMPTE","Données locales distinctes")+renderMember(profile,state,fleetPlan,memberWarning)+heading("DONNÉES LOCALES","Réinitialisation")+`<div class="info"><p>Efface uniquement les sélections du hangar et des opérations sur cet appareil, pas le dossier RP ni les anciennes données du site.</p><div class="actions">${btn("reset","local","Réinitialiser les sélections")}</div></div>`;}
else if(current==="administration"){view.innerHTML=title("ACCÈS RESTREINT","Administration","Gestion des membres, des grades et des affectations officielles.")+'<section class="trade-panel remote-member" id="admin-member"></section><section class="trade-panel" id="recruit-admin"></section>'+cards([["Modération","Forum privé et suivi des signalements."],["Documents","Règlement, procédures, archives et dossiers."]].map(x=>card({name:x[0],category:"À développer",description:x[1]})).join(""));}
if(current==="administration"){mountDeferred("admin-member",()=>import("./admin-client.mjs"),(m,r)=>m.mountAdmin(r));mountDeferred("recruit-admin",()=>import("./recruitment-client.mjs"),(m,r)=>m.mountRecruitment(r,true));}
if(current==="recrutement")mountDeferred("recruitment-public",()=>import("./recruitment-guide.mjs"),(m,r)=>m.mountRecruitmentGuide(r));
if(current==="profil")mountDeferred("recruit-candidate",()=>import("./recruitment-client.mjs"),(m,r)=>m.mountRecruitment(r));
if(current==="profil"||current==="hangar"){const mode=current==="hangar"?"hangar":"profile";mountDeferred("remote-member",()=>import("./member-client.mjs"),(m,r)=>m.mountRemoteMember(r,mode));}
finishRouteChrome();openLinkedShip();}
function openRecord(item){if(!item)return;detail.innerHTML=`${tag(item.category||"Dossier")}<h2 id="detail-title">${e(item.name)}</h2><p>${e(item.detail||item.role||"Dossier de démonstration.")}</p>${item.maker?`<div class="detail-list"><div>Constructeur : <strong>${e(item.maker)}</strong></div><div>Rôle : <strong>${e(item.role)}</strong></div></div>`:""}${item.location?`<div class="detail-list"><div>Système : <strong>${e(item.location)}</strong></div><div>Disponibilité : <strong>${e(item.slots)}</strong></div></div>`:""}<div class="info" style="margin-top:1rem">Données de démonstration, à qualifier avant intégration au référentiel réel.</div>`;dialog.showModal();}
function refresh(){if(document.querySelector("#results"))listResults();else render();}
view.addEventListener("input",ev=>{if(ev.target.id==="query"){if(current==="encyclopedie"&&atlasRoute(location.hash).mode==="trade")return;q=ev.target.value;limit=24;listResults();}});
view.addEventListener("submit",ev=>{const f=ev.target;if(f.id==="member-form"){ev.preventDefault();const p=cleanProfile(Object.fromEntries(new FormData(f)));if(!p){notify("Dossier invalide : vérifiez les champs.");return;}profile=p;const saved=save();render();if(saved)notify("Brouillon RP enregistré sur cet appareil.");return;}if(f.id!=="trade-form"&&f.id!=="refine-form")return;ev.preventDefault();const values=Object.fromEntries(new FormData(f));const r=document.getElementById(f.id==="trade-form"?"trade-result":"refine-result");if(r&&atlasContent?.hash===location.hash&&atlasContent.trade)r.innerHTML=f.id==="trade-form"?atlasContent.trade.tradeResult(values):atlasContent.trade.refineResult(values);});
view.addEventListener("change",ev=>{if(ev.target.matches("#trade-form select[name=ship]")){const s=SHIPS.find(x=>x.id===ev.target.value);if(s&&s.cargo>0)ev.target.form.elements.capacity.value=s.cargo;return;}if(ev.target.matches("select[data-fleet-ship]")){fleetPlan=assignFleet(fleetPlan,ev.target.dataset.fleetShip,ev.target.value,state.hangar);if(save())notify("Affectation locale mise à jour.");return;}if(ev.target.id==="category"){category=ev.target.value;limit=24;listResults();}});
view.addEventListener("click",ev=>{const b=ev.target.closest("button[data-action]");if(!b)return;const {action,id}=b.dataset;if(action==="reload-module"){location.reload();return;}if(action==="member-export"||action==="member-import"){const field=document.getElementById("member-backup"),status=document.getElementById("member-backup-status");if(!field||!status)return;if(action==="member-export"){const backup=buildBackup(profile,state,fleetPlan);if(!backup){status.textContent="Sauvegarde invalide.";return;}field.value=JSON.stringify(backup,null,2);field.focus();field.select();status.textContent="JSON prêt à copier. Aucun envoi réseau.";return;}const backup=parseBackup(field.value);if(!backup){status.textContent="JSON invalide ou incompatible. Aucune donnée modifiée.";return;}if(!window.confirm("Remplacer le brouillon et les sélections locales par cette sauvegarde ?"))return;const previous={profile,state,fleetPlan};profile=backup.profile;state=backup.state;fleetPlan=backup.fleetPlan;if(!save()){profile=previous.profile;state=previous.state;fleetPlan=previous.fleetPlan;status.textContent="Restauration annulée : stockage indisponible.";return;}render();notify("Sauvegarde locale restaurée.");return;}if(action==="more"&&current==="flottes"){limit+=24;listResults();return;}if(action==="save"||action==="hangar"){const key=action==="save"?"saved":"hangar",allowed=(action==="save"?MISSIONS:SHIP_INDEX).map(x=>x.id);state[key]=toggleId(state[key],id,allowed);const saved=save();refresh();if(saved)notify("Sélection locale mise à jour.");}else if(action==="mission")openRecord(MISSIONS.find(m=>m.id===id));else if(action==="ship")openShip(SHIPS.find(s=>s.id===id));else if(action==="career"){const j=careerModule?.DEPARTMENTS.flatMap(d=>d.jobs).find(x=>x.id===id);if(!j)return;detail.innerHTML=`${tag("Carrière historique")}<h2 id="detail-title">${e(j.name)}</h2>${j.icon?`<img class="career-detail-icon" src="${e(j.icon)}" alt="" width="100" height="100">`:""}<p>${e(j.detail)}</p><div class="detail-list"><div>Spécialité : <strong>${e(j.specialty||"Non renseignée")}</strong></div><div>Évolution : <strong>${e(j.advancement||"Non renseignée")}</strong></div></div><p class="micro">Organisation roleplay historique · disponibilité en jeu non garantie</p>`;dialog.showModal();}else if(action==="record"){const list=[...WIKI,...MARKET,...CIVIL.map((name,i)=>({id:"c"+i,name,category:"Civil",detail:"Présentation du département."})),...MILITARY.map((name,i)=>({id:"e"+i,name,category:"Militaire",detail:"Présentation de la division."}))];openRecord(list.find(x=>x.id===id));}else if(action==="reset"){if(window.confirm("Effacer les sélections de démonstration sur cet appareil ?")){state={saved:[],hangar:[]};fleetPlan={};const saved=save();render();if(saved)notify("Sélections locales réinitialisées.");}}});
detail.addEventListener("click",async ev=>{if(ev.target.closest('button[data-action="reload-module"]')){location.reload();return;}const btn=ev.target.closest("button[data-ship3d-open]");if(!btn||btn.disabled)return;const panel=detail.querySelector("[data-ship3d-panel]");if(!panel)return;btn.disabled=true;panel.setAttribute("aria-busy","true");panel.textContent="Chargement des options 3D…";try{const m=await import("./ship-3d-client.mjs");if(dialog.open&&panel.isConnected)m.mountShip3d(panel,dialog,btn.dataset.shipId);}catch{if(dialog.open&&panel.isConnected){panel.innerHTML='<p role="alert">Visionneuse indisponible. Le visuel 2D reste accessible.</p><button class="outline" type="button" data-action="reload-module">Recharger la page pour réessayer</button>';}}finally{if(panel.isConnected)panel.removeAttribute("aria-busy");}});
document.querySelector("#closeDialog").addEventListener("click",()=>dialog.close());menu.addEventListener("click",()=>{const open=sidebar.classList.toggle("open");menu.setAttribute("aria-expanded",String(open));if(open)nav.querySelector("a")?.focus();});
document.addEventListener("keydown",ev=>{if(ev.key!=="Escape"||dialog.open||!sidebar.classList.contains("open"))return;ev.preventDefault();sidebar.classList.remove("open");menu.setAttribute("aria-expanded","false");menu.focus();});
document.querySelector(".skip").addEventListener("click",ev=>{ev.preventDefault();document.querySelector("#main").focus();});
document.addEventListener("error",ev=>{const img=ev.target;if(!img.matches?.("img[data-ship-image]"))return;const figure=img.closest("figure");if(!figure||img.hidden)return;img.hidden=true;const fallback=document.createElement("div");fallback.className="ship-unavailable";fallback.textContent="Visuel momentanément indisponible";figure.prepend(fallback);const credit=figure.querySelector("figcaption");if(credit)credit.textContent="Source : FleetYards";},true);
new MutationObserver(()=>scopeLegacyLinks(view,legacyBranch(current,location.hash),militaryDivision(current,location.hash))).observe(view,{childList:true,subtree:true,attributes:true,attributeFilter:["href"]});
window.addEventListener("hashchange",()=>{openedShipRoute="";if(dialog.open)dialog.close();render();window.scrollTo(0,0);if(!dialog.open)document.querySelector("#main").focus({preventScroll:true});});render();mountGuide(document.getElementById("primaris-guide"));
mountSpaceTraffic();
import("./ship-cursor.mjs").then(({mountShipPointer})=>mountShipPointer()).catch(()=>{});
})();

