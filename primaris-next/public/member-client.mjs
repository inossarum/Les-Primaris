import {cleanProfile} from "./member.mjs";
import {esc} from "./model-core.mjs";
import {SHIP_INDEX as SHIPS,DEPARTMENT_INDEX as DEPARTMENTS} from "./catalog-index.mjs";
import {FLEETS} from "./fleet.mjs";
const roles={administrator:"Administrateur",moderator:"Modérateur",member:"Membre",candidate:"Candidat"};
const error=code=>Object.assign(new Error(code),{code});
const exact=(x,keys)=>x!==null&&typeof x==="object"&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const ship=id=>SHIPS.some(s=>s.id===id);
const fleet=id=>id===null||FLEETS.some(f=>f.id===id);
const revision=n=>Number.isSafeInteger(n)&&n>=0;
const fields=p=>({callsign:p.callsign,rpName:p.rpName,department:p.department,bio:p.bio});
function profileResponse(p){if(!exact(p,["callsign","rpName","department","bio","role","status","assignedDepartment","rankId","revision"])||!cleanProfile(fields(p))||!Object.hasOwn(roles,p.role)||!(p.role==="candidate"?p.status==="pending":p.status==="active")||!revision(p.revision)||![p.assignedDepartment,p.rankId].every(v=>v===null||typeof v==="string"&&v.length<=200))throw error("invalid_response");return {...p};}
function hangarResponse(p){if(!exact(p,["items"])||!Array.isArray(p.items)||p.items.length>SHIPS.length||!p.items.every(x=>exact(x,["modelId","fleetId"])&&ship(x.modelId)&&fleet(x.fleetId))||new Set(p.items.map(x=>x.modelId)).size!==p.items.length)throw error("invalid_response");return p.items.map(x=>({...x}));}
export function createMemberClient(fetcher=(...args)=>fetch(...args)){
 async function request(path,method="GET",body){let r;try{r=await fetcher(path,{method,credentials:"same-origin",redirect:"error",cache:"no-store",headers:body===undefined?{"Accept":"application/json"}:{"Accept":"application/json","Content-Type":"application/json"},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(12000)});}catch{throw error("network");}
 if(r.status===401)throw error("session_required");if(r.status===403)throw error("forbidden");if(r.status===409)throw error("conflict");if(!r.ok)throw error("server");if(!/^application\/json(?:;|$)/i.test(r.headers.get("content-type")||""))throw error("session_required");
 try{const raw=await r.text();if(raw.length>262144)throw error("invalid_response");return JSON.parse(raw);}catch{throw error("invalid_response");}}
 return {async load(){const p=profileResponse(await request("/api/me"));const items=hangarResponse(await request("/api/hangar"));return {profile:p,items};},
 async saveProfile(p,rev){const clean=cleanProfile(p);if(!clean||!revision(rev))throw error("invalid_input");const r=await request("/api/me","PUT",{profile:clean,revision:rev});if(!exact(r,["revision"])||r.revision!==rev+1)throw error("invalid_response");return r;},
 async putShip(modelId,fleetId){if(!ship(modelId)||!fleet(fleetId))throw error("invalid_input");const r=await request("/api/hangar","PUT",{modelId,fleetId});if(!exact(r,["ok"])||r.ok!==true)throw error("invalid_response");return r;},
 async deleteShip(modelId){if(!ship(modelId))throw error("invalid_input");const r=await request("/api/hangar","DELETE",{modelId});if(!exact(r,["ok"])||r.ok!==true)throw error("invalid_response");return r;}};
}
const e=esc;
const opt=(id,name,picked)=>'<option value="'+e(id)+'"'+(id===picked?' selected':'')+'>'+e(name)+'</option>';
const fleetOptions=id=>opt("","Sans affectation",id??"")+FLEETS.map(f=>opt(f.id,f.name,id)).join("");
const login='<a class="outline" href="/api/me" target="_blank" rel="noopener noreferrer">Ouvrir la connexion sécurisée ↗</a>';
const load='<button type="button" class="outline" data-remote="load">Charger mon compte</button>';
export function renderRemoteMember(snapshot,mode="profile"){
 const header='<header class="section-head"><div><div class="eyebrow">TRANSMISSION SÉCURISÉE / D1</div><h2>Mon compte Primaris</h2></div></header>';
 const intro='<p>Le registre serveur est indépendant du brouillon local. Aucun transfert automatique, aucune connexion RSI.</p><div class="actions">'+login+load+'</div><p role="status" aria-live="polite" data-remote-status></p>';
 if(!snapshot)return header+intro;
 const p=snapshot.profile,items=snapshot.items;
 const identity='<div class="member-banner"><img src="./brand/phoenix.webp" width="100" height="100" alt=""><div><span class="tag">'+e(roles[p.role])+' '+(p.status==="active"?"actif":"en attente")+'</span><h2>'+e(p.callsign||"Indicatif à définir")+'</h2><p>Grade officiel : '+e(p.rankId??"Non attribué")+' · Département officiel : '+e(p.assignedDepartment??"Non attribué")+'</p><p>Profil serveur · Révision '+p.revision+'</p></div></div>';
 const profile=mode==="hangar"?'':'<form id="remote-profile-form" class="member-form" data-remote-form="profile"><label>Indicatif RP<input name="callsign" maxlength="40" value="'+e(p.callsign)+'" autocomplete="off"></label><label>Nom du personnage<input name="rpName" maxlength="80" value="'+e(p.rpName)+'" autocomplete="off"></label><label>Département souhaité<select name="department">'+opt("","Non choisi",p.department)+DEPARTMENTS.map(d=>opt(d.id,d.name,p.department)).join("")+'</select></label><label class="member-wide">Présentation RP<textarea name="bio" maxlength="500" rows="4">'+e(p.bio)+'</textarea></label><button type="submit">Enregistrer sur le serveur</button></form>';
 const rows=items.map(x=>{const s=SHIPS.find(s=>s.id===x.modelId);return '<article class="remote-ship"><h3>'+e(s?.name||x.modelId)+'</h3><form class="trade-form" data-remote-form="fleet"><input type="hidden" name="modelId" value="'+e(x.modelId)+'"><label>Affectation personnelle<select name="fleetId">'+fleetOptions(x.fleetId)+'</select></label><button type="submit" class="outline">Enregistrer affectation</button></form><button type="button" class="outline" data-remote="remove" data-model="'+e(x.modelId)+'">Retirer '+e(s?.name||x.modelId)+'</button></article>';}).join("");
 const options=SHIPS.filter(s=>!items.some(i=>i.modelId===s.id)).map(s=>opt(s.id,s.name,"")).join("");
 return header+intro+identity+profile+'<h2>Hangar serveur ('+items.length+')</h2><p>Modèles déclarés et affectations personnelles, pas une preuve de possession RSI ni une affectation officielle.</p>'+(rows||'<p>Aucun vaisseau enregistré sur le serveur.</p>')+(options?'<form class="trade-form" data-remote-form="add"><label>Vaisseau à enregistrer<select name="modelId" required>'+opt("","Choisir un vaisseau","")+options+'</select></label><label>Affectation personnelle<select name="fleetId">'+fleetOptions(null)+'</select></label><button type="submit">Ajouter au hangar serveur</button></form>':'');
}
const messages={network:"Connexion interrompue ou session expirée. Ouvrez la connexion sécurisée puis rechargez le compte.",session_required:"Authentification requise. Ouvrez la connexion sécurisée.",forbidden:"Accès refusé pour ce compte.",conflict:"Le profil a changé depuis sa lecture. Copiez vos modifications si nécessaire, puis rechargez le compte avant de réessayer.",server:"Le serveur a refusé la requête.",invalid_input:"Données invalides.",invalid_response:"Réponse serveur inattendue. Rechargez le compte."};
export function mountRemoteMember(root,mode="profile"){
 if(!root)return;
 const client=createMemberClient();let snapshot=null,busy=false,needsReload=false;
 const status=msg=>{const p=root.querySelector("[data-remote-status]");if(p)p.textContent=msg;};
 const paint=()=>{root.innerHTML=renderRemoteMember(snapshot,mode);};
 const lock=value=>{root.setAttribute("aria-busy",String(value));for(const c of root.querySelectorAll("button,input,select,textarea"))c.disabled=value;if(!value&&needsReload)for(const c of root.querySelectorAll("form button, [data-remote=remove]"))c.disabled=true;};
 const execute=async(task,write=false)=>{
  if(busy||!root.isConnected||write&&needsReload)return;busy=true;lock(true);status(write?"Enregistrement serveur…":"Lecture du compte…");let written=false;
  try{if(write){await task();written=true;}const next=await client.load();if(!root.isConnected)return;snapshot=next;needsReload=false;paint();status(write?"Enregistrement accepté et compte relu depuis le serveur.":"Compte chargé depuis D1.");}
  catch(err){if(!root.isConnected)return;if(written){snapshot=null;needsReload=true;paint();status("Écriture acceptée, mais relecture impossible. Rechargez le compte avant toute nouvelle modification.");}else if(err.code==="conflict"){needsReload=true;status(messages.conflict);}else{if(!write){snapshot=null;paint();}else if(err.code!=="invalid_input")needsReload=true;status((write&&needsReload?"Écriture non confirmée. Ne réessayez pas sans recharger le compte. ":"")+(messages[err.code]||"Erreur inattendue."));}}
  finally{busy=false;if(root.isConnected){lock(false);root.querySelector("[data-remote=load]")?.focus({preventScroll:true});}}
 };
 root.addEventListener("click",ev=>{const b=ev.target.closest("button[data-remote]");if(!b||busy)return;if(b.dataset.remote==="load"){execute(()=>{});return;}if(b.dataset.remote==="remove"&&snapshot&&!needsReload&&window.confirm("Retirer ce modèle du hangar serveur ?"))execute(()=>client.deleteShip(b.dataset.model),true);});
 root.addEventListener("submit",ev=>{const form=ev.target,kind=form.dataset.remoteForm;if(!kind)return;ev.preventDefault();if(busy||!snapshot||needsReload)return;const data=Object.fromEntries(new FormData(form));if(kind==="profile"){const rev=snapshot.profile.revision;execute(()=>client.saveProfile(data,rev),true);}else if(kind==="add"||kind==="fleet"){execute(()=>client.putShip(data.modelId,data.fleetId||null),true);}});
 paint();
}
