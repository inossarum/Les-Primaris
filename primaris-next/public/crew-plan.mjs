export const CREW_PLAN_KEY="primaris.crew-plan.v1";
const roles=Object.freeze({
 carrack:["Exploration · Carrack","Pilote","Navigation","Journal de bord"],
 cutlass:["Transport · Cutlass Black","Pilote","Manutention","Suivi de la cargaison"],
 prospector:["Industrie · Prospector","Pilote / prospection","Navigation de soutien","Logistique de raffinerie"]
});
const examples=Object.freeze({
 carrack:["Rampe du hangar de départ","20 h 30 (heure de Paris)","Balises de repérage\nOutils de relevé\nTrousse de secours"],
 cutlass:["Hall des ascenseurs de fret","21 h (heure de Paris)","Tracteur de manutention\nInventaire de la cargaison"],
 prospector:["Hall d’accueil de la raffinerie","20 h (heure de Paris)","Équipement de prospection\nConteneurs de transport"]
});
const own=id=>typeof id==="string"&&Object.hasOwn(roles,id);
const trim=(x,max,multi=false)=>typeof x==="string"?[...x.replace(/\r\n?/g,"\n").replace(/[\x00-\x09\x0B-\x1F\x7F]/g," ").replace(/\n/g,multi?"\n":" ").trim()].slice(0,max).join(""):"";
export function crewPlanDraft(ship,input={}){
 if(!own(ship))return null;
 const x=input&&typeof input==="object"?input:{};
 return {place:trim(x.place,100),time:trim(x.time,64),gear:trim(x.gear,360,true),assigned:roles[ship].slice(1).map((_,i)=>trim(x.assigned?.[i],48))};
}
export function crewPlanReadiness(ship,input){
 const d=crewPlanDraft(ship,input);if(!d)return null;
 const missing=roles[ship].slice(1).filter((_,i)=>!d.assigned[i]).map(label=>"poste : "+label);
 if(!d.place)missing.push("rendez-vous");
 if(!d.time)missing.push("horaire et fuseau");
 if(!d.gear)missing.push("matériel");
 return {filled:6-missing.length,total:6,missing};
}
export function readCrewPlans(storage){
 try{const x=JSON.parse(storage.getItem(CREW_PLAN_KEY));return Object.fromEntries(Object.keys(roles).filter(id=>Object.hasOwn(x,id)).map(id=>[id,crewPlanDraft(id,x[id])]));}
 catch{return {};}
}
export function crewPlanBrief(ship,x,{includeCallsigns=false}={}){
 const d=crewPlanDraft(ship,x);if(!d)return "";
 const gear=d.gear.split("\n").map(v=>v.trim()).filter(Boolean);
 return ["PRIMARIS | Brouillon de sortie Star Citizen",roles[ship][0],"","Rendez-vous en jeu : "+(d.place||"à convenir"),"Horaire et fuseau : "+(d.time||"à convenir"),"","Postes :",...roles[ship].slice(1).map((r,i)=>"- "+r+" : "+(d.assigned[i]?(includeCallsigns===true?d.assigned[i]:"attribué (indicatif masqué)"):"à pourvoir")),"","Matériel :",...(gear.length?gear.map(x=>"- "+x):["- À définir"]),"","Brouillon d’équipage : ni opération publiée, ni inscription."].join("\n");
}
function grabStorage(){try{return window.localStorage;}catch{return null;}}
let session;let counter=0;
export function mountCrewPlan(root,ship,{storage=grabStorage(),clipboard=()=>navigator.clipboard}={}){
 if(!root||!own(ship))return;
 session??=readCrewPlans(storage);
 if(root.dataset.crewPlanShip===ship)return;
 const opened=root.querySelector("details.crew-work")?.open;
 root.dataset.crewPlanShip=ship;
 const title=roles[ship][0], ex=examples[ship], ident="crew-plan-"+(++counter);
 root.innerHTML=`<details class="crew-work"${opened?" open":""}><summary>Répartir les postes et le matériel</summary><div class="crew-work-body">
 <p><strong>Brouillon local · ${title}</strong><br>Préparez votre équipage sans publier d’opération. N’indiquez que des pseudonymes de jeu.</p>
 <details class="crew-work-example"><summary>Voir un exemple fictif</summary><p>${ex[0]} · ${ex[1]}<br>${ex[2].replace(/\n/g,", ")}</p><button class="outline" type="button" data-crew-example>Remplir les champs vides avec cet exemple</button></details>
 <p data-crew-readiness role="status" aria-live="polite"></p>
 <form autocomplete="off"><fieldset><legend>Postes à répartir</legend><div class="crew-work-fields">${roles[ship].slice(1).map((label,i)=>`<label for="${ident}-role-${i}">${label}<input id="${ident}-role-${i}" data-crew-role maxlength="48" placeholder="À pourvoir"></label>`).join("")}</div></fieldset>
 <div class="crew-work-fields"><label>Rendez-vous en jeu <input data-crew-place maxlength="100"></label><label>Horaire et fuseau <input data-crew-time maxlength="64"></label></div>
 <label>Matériel, un élément par ligne <textarea data-crew-gear maxlength="360" rows="3"></textarea></label>
 <fieldset><legend>Partage du briefing</legend><label class="crew-work-share-option"><input type="checkbox" data-crew-callsigns aria-describedby="${ident}-share-hint"> <span>Inclure les indicatifs dans le texte copié</span></label><p id="${ident}-share-hint">Seuls les champs de poste sont masqués. Vérifiez le rendez-vous et les notes de matériel avant de partager.</p></fieldset>
 <div class="crew-work-actions"><button class="outline" type="button" data-crew-copy>Copier le plan d’équipage</button><button class="outline" type="button" data-crew-clear>Vider ce brouillon</button></div>
 </form>
 <details data-crew-review><summary>Relire ce qui sera copié</summary><label>Plan à partager <textarea data-crew-output readonly rows="8"></textarea></label></details>
 <p data-crew-storage>Sur cet appareil uniquement. Rien n’est placé dans un lien ni envoyé par le site.</p><p data-crew-status role="status" aria-live="polite"></p>
 </div></details>`;
 const q=x=>root.querySelector(x), role=[...root.querySelectorAll("[data-crew-role]")],place=q("[data-crew-place]"),time=q("[data-crew-time]"),gear=q("[data-crew-gear]"),output=q("[data-crew-output]"),status=q("[data-crew-status]"),callsigns=q("[data-crew-callsigns]");
 let version=0;
 const showReadiness=d=>{
  const r=crewPlanReadiness(ship,d), field=q("[data-crew-readiness]");
  const message=r.missing.length?"Brouillon : "+r.filled+"/"+r.total+" champs renseignés. À compléter : "+r.missing.join(", ")+".":"Brouillon : 6/6 champs renseignés. Relisez le plan avant de le partager.";
  if(field.textContent!==message)field.textContent=message;
 };
 const updateOutput=d=>{output.value=crewPlanBrief(ship,d,{includeCallsigns:callsigns.checked});};
 const paint=(d=crewPlanDraft(ship,session[ship]))=>{place.value=d.place;time.value=d.time;gear.value=d.gear;role.forEach((v,i)=>{v.value=d.assigned[i];});updateOutput(d);showReadiness(d);};
 const fallback=()=>{q("[data-crew-storage]").textContent="Le navigateur ne permet pas l’enregistrement local. Le brouillon reste en mémoire pendant cette visite.";};
 if(!storage)fallback();
 const save=()=>{
  version++;status.textContent="";
  const d=crewPlanDraft(ship,{place:place.value,time:time.value,gear:gear.value,assigned:role.map(v=>v.value)});
  session[ship]=d;updateOutput(d);showReadiness(d);
  try{if(!storage)throw Error("unavailable");storage.setItem(CREW_PLAN_KEY,JSON.stringify(session));}catch{fallback();}
 };
 paint();
 q("form").addEventListener("submit",e=>e.preventDefault());
 q("form").addEventListener("input",e=>{
  if(e.target!==callsigns){save();return;}
  version++;status.textContent="";updateOutput(session[ship]);
 });
 q("[data-crew-example]").addEventListener("click",()=>{[place,time,gear].forEach((el,i)=>{if(!el.value.trim())el.value=ex[i];});save();status.textContent="Exemple repris dans les champs vides. Adaptez-le avant de le partager.";});
 q("[data-crew-clear]").addEventListener("click",()=>{if(!window.confirm("Vider ce brouillon d’équipage ?"))return;callsigns.checked=false;paint(crewPlanDraft(ship));save();status.textContent="Brouillon vidé.";place.focus();});
 q("[data-crew-copy]").addEventListener("click",async()=>{
  const attempt=++version,live=()=>attempt===version&&root.isConnected&&root.dataset.crewPlanShip===ship;
  try{await clipboard().writeText(output.value);if(live())status.textContent=callsigns.checked?"Plan copié avec les indicatifs. Rien n’a été envoyé.":"Plan copié sans les indicatifs. Rien n’a été envoyé.";}
  catch{if(live()){q("[data-crew-review]").open=true;output.focus();output.select();status.textContent="Copie automatique indisponible. Le plan est sélectionné : copiez-le manuellement.";}}
 });
}
if(typeof document!=="undefined"){
 let watched;const sync=()=>{
  const pre=document.querySelector("[data-preflight]");
  if(pre!==watched){observer.disconnect();watched=pre;if(pre)observer.observe(pre,{attributes:true,attributeFilter:["data-ship"]});}
  if(pre?.dataset.ship)mountCrewPlan(pre.querySelector("[data-crew-plan]"),pre.dataset.ship);
 };
 const observer=new MutationObserver(sync),v=document.querySelector("#view");
 if(v)new MutationObserver(sync).observe(v,{childList:true});
 sync();
}
