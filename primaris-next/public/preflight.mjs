import {sharedScenario,scenarioLink,formatCrewBrief} from './brief-share.mjs';
import {recruitmentPathForBrief,recruitmentRouteLinks,recruitmentChoiceHash} from './recruitment-guide.mjs';
const scenarios = Object.freeze({
 carrack:{name:'Carrack',number:'01',kind:'Exploration',title:'Cartographier la frontière',description:'Mettre en commun les observations d’un équipage et revenir avec un journal que les suivants pourront utiliser.',department:'explorationDepartment',career:'Métiers de l’exploration',steps:['Se mettre d’accord sur la zone à observer.','Répartir la navigation et la tenue du journal de bord.','Prévoir le rendez-vous de retour et le partage des relevés.']},
 cutlass:{name:'Cutlass Black',number:'02',kind:'Transport',title:'Relier deux stations',description:'Préparer un transport de groupe, du chargement à la remise de la cargaison.',department:'tradingDepartment',career:'Métiers du commerce et du transport',steps:['Lister la cargaison et sa destination.','Répartir le pilotage et la manutention.','Convenir du lieu de rendez-vous à l’arrivée.']},
 prospector:{name:'Prospector',number:'03',kind:'Industrie',title:'Du gisement à la raffinerie',description:'Préparer une sortie de prospection avec un objectif clair et une étape de raffinage.',department:'industryDepartment',career:'Métiers de l’industrie',steps:['Choisir une zone à prospecter et le minerai recherché.','Vérifier l’équipement du vaisseau et prévoir le retour.','Repérer la raffinerie et prévoir le transport du minerai traité.']}
});
const key='primaris.preflight.v1';
const own=id=>Object.hasOwn(scenarios,id);
const blank=()=>({ship:'carrack',checks:{carrack:[false,false,false],cutlass:[false,false,false],prospector:[false,false,false]}});
function read(){
 const clean=blank();
 try{
  const value=JSON.parse(localStorage.getItem(key));
  if(value&&typeof value==='object'){
   if(own(value.ship))clean.ship=value.ship;
   for(const id of Object.keys(scenarios)){
    const row=value.checks?.[id];if(Array.isArray(row)&&row.length===3&&row.every(x=>typeof x==='boolean'))clean.checks[id]=row;
   }
  }
 }catch{}
 return clean;
}
let state=read();
export function crewDraft(){
 const id=state.ship,checked=state.checks[id].filter(Boolean).length;
 return {id, title:scenarios[id].kind, checked};
}

let lastSharedHash='';
let clipboardSequence=0;
function jumpToBrief(root){
 root.querySelector('#preflight-heading')?.focus({preventScroll:true});
 root.scrollIntoView({block:'start',behavior:'instant'});
}
function updateShareText(root,kind){
 const link=scenarioLink(location.href,state.ship);
 const value=kind==='link'?link:formatCrewBrief(scenarios[state.ship],link);
 const field=root.querySelector('[data-brief-text]');
 field.value=value;
 root.querySelector('[data-brief-label]').textContent=kind==='link'?'Lien de scénario':'Texte du brief';
 return value;
}
async function requestCopy(root,kind){
 const id=++clipboardSequence;
 const value=updateShareText(root,kind);
 const notice=root.querySelector('[data-brief-status]');
 if(!value){notice.textContent='Ce fichier local n’a pas d’adresse web à partager.';return;}
 try{
  await navigator.clipboard.writeText(value);
  if(id===clipboardSequence&&root.isConnected)notice.textContent=kind==='link'?'Lien copié.':'Brief copié.';
 }catch{
  if(id!==clipboardSequence||!root.isConnected)return;
  root.querySelector('[data-brief-details]').open=true;
  const field=root.querySelector('[data-brief-text]');
  field.focus();field.select();
  notice.textContent='Copie automatique indisponible. Le texte est prêt à être copié manuellement.';
 }
}
function write(root,message){
 const notice=root.querySelector('[data-preflight-notice]');
 try{localStorage.setItem(key,JSON.stringify(state));notice.textContent=message;}
 catch{notice.textContent='Brouillon de session : le navigateur ne peut pas conserver les modifications.';}
}
function paint(root){
 const d=scenarios[state.ship], checked=state.checks[state.ship];
 root.dataset.ship=state.ship;
 for(const el of root.querySelectorAll('[data-preflight-select]'))el.setAttribute('aria-pressed',String(el.dataset.preflightSelect===state.ship));
 root.querySelector('[data-preflight-number]').textContent=d.number;
 root.querySelector('[data-preflight-kind]').textContent=d.kind+' / '+d.name;
 root.querySelector('[data-preflight-title]').textContent=d.title;
 root.querySelector('[data-preflight-description]').textContent=d.description;
 root.querySelectorAll('[data-preflight-check]').forEach((el,i)=>{el.checked=checked[i];el.nextElementSibling.textContent=d.steps[i];});
 const count=checked.filter(Boolean).length;
 root.querySelector('[data-preflight-count]').textContent=count+' / 3 étapes prêtes';
 root.querySelector('[data-preflight-progress]').value=count;
 root.querySelector('[data-preflight-reset]').disabled=count===0;
 const path=recruitmentPathForBrief(state.ship),links=recruitmentRouteLinks(path);
 const dossier=root.querySelector('[data-preflight-ship-link]');
 dossier.href=links.fleet;dossier.textContent='Fiche : '+d.name+' ↗';
 const career=root.querySelector('[data-preflight-career]');
 career.href=links.career;career.textContent=d.career+' ↗';
 const recruit=root.querySelector('[data-preflight-recruit]');
 if(recruit)recruit.href=recruitmentChoiceHash('civil',path);
 clipboardSequence++;
 root.querySelector('[data-brief-status]').textContent='';
 updateShareText(root,'brief');
}
function render(){
 const root=document.querySelector('[data-preflight]');
 if(!root)return;
 const hash=location.hash, linked=sharedScenario(hash);
 const jump=linked&&hash!==lastSharedHash;
 if(root.dataset.ready==='yes'&&!jump)return;
 if(jump){state.ship=linked;lastSharedHash=hash;}
 paint(root);root.dataset.ready='yes';
 if(jump)requestAnimationFrame(()=>{
  if(root.isConnected&&location.hash===hash)jumpToBrief(root);
 });
}
document.addEventListener('click',ev=>{
 const role=ev.target.closest('a.recruit-role[href]');
 if(role&&!ev.defaultPrevented&&ev.button===0&&!ev.ctrlKey&&!ev.metaKey&&!ev.shiftKey&&!ev.altKey&&role.hash===location.hash){
  const root=document.querySelector('[data-preflight]'), linked=sharedScenario(role.hash);
  if(root&&linked){ev.preventDefault();state.ship=linked;paint(root);jumpToBrief(root);return;}
 }
 const btn=ev.target.closest('button');
 if(!btn)return;
 const root=document.querySelector('[data-preflight]');
 if(!root)return;
 if(btn.matches('[data-preflight-jump]')){
  const index=Number(btn.closest('[data-orbital]')?.dataset.index),id=Object.keys(scenarios)[index];
  if(own(id)){state.ship=id;paint(root);write(root,'Parcours choisi depuis le hangar.');}
  jumpToBrief(root);return;
 }
 if(!root.contains(btn))return;
 const copy=btn.dataset.briefCopy;
 if(copy==='brief'||copy==='link'){void requestCopy(root,copy);return;}
 const id=btn.dataset.preflightSelect;
 if(id&&own(id)){state.ship=id;paint(root);write(root,'Parcours enregistré sur cet appareil.');}
 if(btn.matches('[data-preflight-reset]')){state.checks[state.ship]=[false,false,false];paint(root);write(root,'Liste de cette sortie remise à zéro.');root.querySelector('[data-preflight-check]').focus();}
});
document.addEventListener('change',ev=>{
 const input=ev.target;if(!input.matches?.('input[data-preflight-check]'))return;
 const root=input.closest('[data-preflight]'),i=Number(input.dataset.preflightCheck);
 if(!root||!Number.isInteger(i)||i<0||i>2)return;
 state.checks[state.ship][i]=input.checked;paint(root);write(root,'Liste enregistrée sur cet appareil.');
});
window.addEventListener('hashchange',()=>{lastSharedHash='';setTimeout(render,0);});
render();
const view=document.getElementById('view');
if(view)new MutationObserver(render).observe(view,{childList:true});
