import {esc} from "./model-core.mjs";
import {DEPARTMENT_INDEX as DEPARTMENTS,RANK_INDEX as RANK_GROUPS} from "./catalog-index.mjs";
const path="/api/admin/members";
const roles={candidate:"Candidat",member:"Membre",moderator:"Modérateur",administrator:"Administrateur"};
const states={pending:"En attente",active:"Actif",suspended:"Suspendu"};
const e=esc;
const opt=(v,n,sel)=>'<option value="'+e(v)+'"'+(v===sel?' selected':'')+'>'+e(n)+'</option>';
const options=(obj,sel)=>Object.entries(obj).map(([v,n])=>opt(v,n,sel)).join("");
const deptOptions=sel=>opt("","Non attribué",sel??"")+DEPARTMENTS.map(d=>opt(d.id,d.name,sel)).join("");
const rankOptions=sel=>opt("","Non attribué",sel??"")+RANK_GROUPS.map(([g,rs])=>'<optgroup label="'+e(g)+'">'+rs.map(r=>opt(r,r,sel)).join("")+'</optgroup>').join("");
const error=code=>Object.assign(new Error(code),{code});
async function request(method="GET",body){let r;try{r=await fetch(path,{method,credentials:"same-origin",redirect:"error",cache:"no-store",headers:body?{"Accept":"application/json","Content-Type":"application/json"}:{"Accept":"application/json"},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(12000)});}catch{throw error("network");}if(!r.ok)throw error(String(r.status));if(!/^application\/json(?:;|$)/i.test(r.headers.get("content-type")||""))throw error("session");try{return await r.json();}catch{throw error("response");}}
export function renderAdminDirectory(data){
 const rows=data.items.map((m,i)=>{
  const name=m.callsign||m.rpName||"Indicatif non renseigné";
  const dept=DEPARTMENTS.find(d=>d.id===m.assignedDepartment)?.name||m.assignedDepartment||"Non attribué";
  const info='<h3>'+e(name)+'</h3><p>'+e(roles[m.role]||m.role)+' · '+e(states[m.status]||m.status)+' · '+e(dept)+' · '+e(m.rankId||"Sans grade")+' · Révision '+e(m.revision)+'</p>';
  if(!m.editable)return '<article class="remote-ship">'+info+'<p>Administrateur protégé — modification interdite depuis ce panneau.</p></article>';
  return '<article class="remote-ship">'+info+'<form class="member-form" data-admin-index="'+i+'"><label>Rôle<select name="role">'+options({candidate:roles.candidate,member:roles.member,moderator:roles.moderator},m.role)+'</select></label><label>Statut<select name="status">'+options(states,m.status)+'</select></label><label>Département officiel<select name="assignedDepartment">'+deptOptions(m.assignedDepartment)+'</select></label><label>Grade militaire<select name="rankId">'+rankOptions(m.rankId)+'</select></label><button type="submit">Enregistrer la décision</button></form></article>';
 }).join("");
 return '<p>'+data.items.length+' membre(s) affiché(s).'+(data.truncated?' Limite de 100 atteinte.':'')+'</p><p>Un candidat ne peut avoir ni grade ni affectation officielle. Un grade exige un département militaire. Les administrateurs sont protégés.</p>'+rows;
}
function validate(r){if(!r||!Array.isArray(r.items)||r.items.length>100||typeof r.truncated!=="boolean"||!r.items.every(x=>x&&typeof x.target==="string"&&x.target.length>0&&x.target.length<=200&&Object.hasOwn(roles,x.role)&&Object.hasOwn(states,x.status)&&typeof x.editable==="boolean"&&typeof x.callsign==="string"&&typeof x.rpName==="string"&&Number.isSafeInteger(x.revision)&&x.revision>=0&&[x.assignedDepartment,x.rankId].every(v=>v===null||typeof v==="string")))throw error("response");return r;}
export function mountAdmin(root){
 if(!root)return;
 root.innerHTML='<div class="section-head"><div><div class="eyebrow">ACCÈS ADMINISTRATEUR</div><h2>Annuaire et recrutement</h2></div></div><p>Seuls les administrateurs actifs peuvent accéder au registre. L’accès pilote reste réservé au propriétaire. Aucun compte n’est créé ici.</p><div class="actions"><a class="outline" href="/api/me" target="_blank" rel="noopener noreferrer">Connexion sécurisée ↗</a><button type="button" class="outline" data-admin-load>Charger les membres</button></div><p role="status" aria-live="polite" data-admin-status></p><div data-admin-list></div>';
 const list=root.querySelector("[data-admin-list]"),status=root.querySelector("[data-admin-status]");let data=null,busy=false;
 const lock=x=>{root.setAttribute("aria-busy",String(x));for(const c of root.querySelectorAll("button,input,select"))c.disabled=x;};
 const errors={"401":"Authentification requise.","403":"Accès administrateur refusé.","409":"Révision obsolète ou droits modifiés. Rechargez avant toute nouvelle décision.","400":"Combinaison rôle, statut, grade ou département invalide.","404":"Membre introuvable.",network:"Connexion interrompue ou session expirée.",session:"Connexion sécurisée requise.",response:"Réponse serveur inattendue."};
 async function run(body){
  if(busy||!root.isConnected)return;busy=true;lock(true);status.textContent=body?"Enregistrement de la décision…":"Lecture du registre…";let accepted=false;
  try{if(body){const r=await request("PUT",body);if(r?.revision!==body.revision+1)throw error("response");accepted=true;}const next=validate(await request());if(!root.isConnected)return;data=next;list.innerHTML=renderAdminDirectory(data);status.textContent=body?"Décision acceptée, registre relu.":"Registre serveur chargé.";}
  catch(e){if(!root.isConnected)return;data=null;list.replaceChildren();status.textContent=accepted?"Décision acceptée, relecture impossible. Rechargez.":(body?"Décision non confirmée. Rechargez avant toute nouvelle tentative. ":"")+(errors[e.code]||"Service indisponible.");}
  finally{busy=false;if(root.isConnected){lock(false);root.querySelector("[data-admin-load]").focus({preventScroll:true});}}
 }
 root.addEventListener("click",ev=>{if(ev.target.closest("[data-admin-load]"))run();});
 root.addEventListener("submit",ev=>{const f=ev.target;if(!f.matches("form[data-admin-index]"))return;ev.preventDefault();if(busy||!data)return;const m=data.items[Number(f.dataset.adminIndex)];if(!m?.editable)return;const v=Object.fromEntries(new FormData(f));if(!window.confirm("Confirmer cette décision administrative ? Elle sera journalisée."))return;run({target:m.target,revision:m.revision,role:v.role,status:v.status,assignedDepartment:v.assignedDepartment||null,rankId:v.rankId||null});});
}
