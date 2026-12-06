import {communicationRequest,describeCommunicationError,messagingError,mountCommunication} from "./communication-client.mjs";

const idOk=x=>typeof x==="string"&&/^[a-f0-9-]{36}$/.test(x);
const common=p=>p&&idOk(p.id)&&typeof p.body==="string"&&p.body.length<=2000&&typeof p.mine==="boolean"&&Number.isSafeInteger(p.createdAt);
const message=p=>common(p)&&idOk(p.peerId)&&typeof p.senderName==="string"&&typeof p.recipientName==="string"&&(p.readAt===null||Number.isSafeInteger(p.readAt));
const loungeEntry=p=>common(p)&&typeof p.authorName==="string";
const contact=p=>p&&idOk(p.id)&&typeof p.callsign==="string"&&typeof p.rpName==="string";
const label=p=>p?.callsign||p?.rpName||"Sans indicatif";

async function loungeRequest(path="",body){
 const r=await fetch("/api/lounge"+path,{method:body?"PUT":"GET",credentials:"same-origin",redirect:"error",cache:"no-store",headers:body?{"Content-Type":"application/json","Accept":"application/json"}:{"Accept":"application/json"},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(12000)});
 if(!r.ok||r.headers.get("content-type")?.split(";")[0]!=="application/json")throw await messagingError(r);
 return await r.json();
}

export function conversationList(items,contacts,totals=[]){
 const people=new Map(),unread=new Map();
 for(const p of items){
  if(!people.has(p.peerId))people.set(p.peerId,{id:p.peerId,name:p.mine?p.recipientName:p.senderName,active:false});
  if(!p.mine&&p.readAt===null)unread.set(p.peerId,(unread.get(p.peerId)||0)+1);
 }
 for(const p of contacts) people.set(p.id,{id:p.id,name:label(p),active:true});
 for(const row of totals)unread.set(row.peerId,row.count);
 const rows=[...people.values()], duplicates=new Map();
 for(const p of rows)duplicates.set(p.name,(duplicates.get(p.name)||0)+1);
 return rows.map(p=>({...p,unread:unread.get(p.id)||0,label:p.name+(duplicates.get(p.name)>1?" · "+p.id.slice(0,8):"")}));
}

const natural=x=>Number.isSafeInteger(x)&&x>=0;
export function chatSyncPlan(mode,peer,current,version,force=false){
 if(!version||!natural(version.contacts)||!natural(version.lounge)||!natural(version.inbox)||!(peer?natural(version.thread):version.thread===null))throw Error("response");
 if(mode==="lounge")return {lounge:force||current.lounge!==version.lounge||current.loungeContacts!==version.contacts};
 const contacts=force||current.contacts!==version.contacts;
 return {contacts,inbox:force||current.inbox!==version.inbox||current.inboxContacts!==version.contacts,
  thread:Boolean(peer&&(force||current.threadPeer!==peer||current.thread!==version.thread||current.threadContacts!==version.contacts))};
}

// Presentation only; transport, isolation and mutation rules remain authoritative.
export function chatViewState({mode,open,pending,blocked,lastReadFailed,hasData,hasPeer,threadReady,rowCount,peopleCount}){
 if(blocked)return "unavailable";
 if(lastReadFailed&&!pending)return hasData?"stale":"unavailable";
 if(!open)return "idle";
 if(!hasData)return pending?"loading":"idle";
 if(mode==="dm"){
  if(!hasPeer)return peopleCount?"choose-peer":"no-contacts";
  if(!threadReady)return "thread-pending";
 }
 return rowCount?"ready":"empty";
}
export function mountCrewChat(root){
 if(!root)return;
 root.setAttribute("aria-label","Discussions de l’équipage");
 root.innerHTML=`<header class="crew-chat-head"><h2>Discussions de l’équipage</h2><p>Le salon est visible par les membres actifs. Les messages privés sont réservés aux interlocuteurs, sans chiffrement de bout en bout.</p></header>
 <div class="crew-chat-tabs" role="group" aria-label="Canal de discussion"><button type="button" class="outline" data-mode="lounge" aria-pressed="true">Salon Général</button><button type="button" class="outline" data-mode="dm" aria-pressed="false">Messages privés <span data-unread hidden></span></button></div>
 <div class="crew-chat-workspace">
  <div class="crew-chat-tools"><div><h3 data-title>Salon Général</h3><span data-meta>Réservé aux membres actifs</span></div><div class="actions"><button type="button" class="outline" data-load>Ouvrir le salon</button><a class="outline" href="/api/me" target="_blank" rel="noopener noreferrer">Connexion sécurisée ↗</a></div></div>
  <div data-peer-field hidden><label for="crew-chat-peer">Conversation avec</label><select id="crew-chat-peer" data-peer><option value="">Choisir un membre</option></select></div>
  <p data-chat-state></p>
  <p data-chat-status role="status" aria-live="polite"></p>
  <div class="crew-chat-history-actions"><button type="button" class="outline" data-older hidden>Charger les messages précédents</button><button type="button" class="outline" data-read-thread hidden>Marquer la conversation comme lue</button></div>
  <section class="crew-chat-thread" aria-label="Messages de la conversation" tabindex="0" data-thread hidden></section>
  <form data-chat-form hidden><label for="crew-chat-draft" data-draft-label>Message au salon Général</label><textarea id="crew-chat-draft" name="body" maxlength="1000" rows="3" required></textarea><button type="submit" class="primary">Envoyer</button></form>
  <details data-chat-staff hidden><summary>Signalements du fil communautaire</summary><section data-staff></section></details>
 </div>`;
 const q=(s)=>root.querySelector(s),field=q("[data-peer]"), status=q("[data-chat-status]"), thread=q("[data-thread]"),form=q("[data-chat-form]"),input=q("textarea");
 let mode="lounge",peer="",open=false,pending=false,blocked=false,requestNumber=0,stamp="",staffMounted=false,failedDraft="",timer;
 let lastReadFailed=false;
 let lobby=null,inbox=null,contacts=[],outcomes={lounge:"",dm:""};
 let recent=[],older=[],nextOlder=null,threadReady=false,removalRevision=null,readThrough=null;
 let currentVersions={};
 const clearThread=()=>{recent=[];older=[];nextOlder=null;threadReady=false;removalRevision=null;readThrough=null;};
 const privateRows=()=>[...new Map([...older,...recent].map(x=>[x.id,x])).values()].sort((a,b)=>a.createdAt-b.createdAt||(a.id<b.id?-1:a.id>b.id?1:0));
 const currentRows=()=>mode==="dm"?privateRows():lobby?.items||[];
 async function readThread(who,before=null){
  const r=await communicationRequest("/thread",{peer:who,before});
  if(!(r.readThrough===null||idOk(r.readThrough))||!Number.isSafeInteger(r.removed)||r.removed<0||!Array.isArray(r.items)||r.items.length>30||!r.items.every(p=>message(p)&&p.peerId===who)||!(r.next===null||(idOk(r.next)&&r.items.at(-1)?.id===r.next)))throw Error("response");
  return r;
 }
 function applyLatest(r){
  if(removalRevision!==null&&r.removed!==removalRevision){older=[];recent=[];nextOlder=null;}
  removalRevision=r.removed;
  if(threadReady&&recent.length&&r.items.length&&!r.items.some(p=>recent.some(x=>x.id===p.id)))older=[];
  if(older.length)older=[...new Map([...older,...recent].map(x=>[x.id,x])).values()].slice(-300);
  if(!older.length)nextOlder=r.next;
  recent=r.items;readThrough=r.readThrough;threadReady=true;
 }

 const drafts=new Map();
 const draftKey=()=>mode==="dm"?"dm:"+peer:"lounge";
 const activeData=()=>mode==="lounge"?lobby:inbox;
 const allowedPeer=()=>contacts.some(p=>p.id===peer);
 const node=(name,value)=>{const a=document.createElement(name);a.textContent=value;return a;};
 const notice=(v)=>{if(status.textContent!==v)status.textContent=v;};
 const clearLive=()=>{lobby=null;inbox=null;contacts=[];clearThread();currentVersions={};q("[data-staff]").replaceChildren();staffMounted=false;stamp="";};
 function syncInput(){input.value=drafts.get(draftKey())||"";}
 input.addEventListener("input",()=>drafts.set(draftKey(),input.value));
 function render(force=false){
  if(!root.isConnected)return;
  const dm=mode==="dm", data=activeData(), online=open&&!blocked&&!!data;
  for(const button of root.querySelectorAll("[data-mode]")){button.setAttribute("aria-pressed",String(mode===button.dataset.mode));button.setAttribute("aria-disabled",String(pending));}
  q("[data-title]").textContent=dm?"Messages privés":"Salon Général";
  q("[data-meta]").textContent=dm?"Entre interlocuteurs · sans chiffrement de bout en bout":"Visible par tous les membres actifs";
  const load=q("[data-load]");load.textContent=pending?"Chargement…":lastReadFailed?"Réessayer":online?"Actualiser":dm?"Ouvrir mes messages privés":"Ouvrir le salon";load.disabled=pending;
  q("[data-peer-field]").hidden=!(dm&&online);
  const unread=q("[data-unread]");unread.textContent=inbox?.unread?String(inbox.unread)+" non lus":"";unread.hidden=!inbox?.unread;
  const people=dm&&data?conversationList(data.items,contacts,data.unreadByPeer):[];
  const options=JSON.stringify(people.map(({id,label,unread})=>[id,label,unread]));
  if(dm&&field.dataset.options!==options){
   field.replaceChildren(new Option("Choisir un membre",""),...people.map(p=>new Option(p.label+(p.unread?" ("+p.unread+" non lu"+(p.unread>1?"s":"")+")":""),p.id)));
   field.dataset.options=options;
  }
  field.value=peer;field.disabled=pending;
  const currentPerson=people.find(p=>p.id===peer);
  q("[data-draft-label]").textContent=dm?"Message privé à "+(currentPerson?.label||"un membre"):"Message au salon Général";
  input.maxLength=dm?2000:1000;
  form.hidden=!online||(dm&&!allowedPeer());
  form.querySelector("button").disabled=pending||!!failedDraft&&failedDraft===draftKey();
  const staff=q("[data-chat-staff]");staff.hidden=!data?.canModerate||!online;
  if(staff.hidden)staff.open=false;
  const rows=online?currentRows():[];
  const shouldShow=online&&(!dm||!!currentPerson&&threadReady);
  const state=chatViewState({mode,open,pending,blocked,lastReadFailed,hasData:!!data,hasPeer:!!currentPerson,threadReady,rowCount:rows.length,peopleCount:people.length});
  const stateCopy={idle:dm?"Ouvrez vos messages privés pour choisir un interlocuteur.":"Ouvrez le salon pour lire les discussions.",loading:"Chargement initial…",unavailable:"Canal indisponible. Consultez le message ci-dessous avant de réessayer.",stale:"Actualisation interrompue. Le contenu éventuellement affiché n’est pas à jour.", "choose-peer":"Sélectionnez un interlocuteur pour ouvrir sa conversation.","no-contacts":"Aucun interlocuteur disponible pour le moment.","thread-pending":"Conversation en cours de chargement…",empty:dm?"Conversation vide.":"Le salon est vide.",ready:"Actualisation légère toutes les 20 secondes lorsque l’onglet est visible."};
  const stateNode=q("[data-chat-state]");stateNode.dataset.state=state;
  if(stateNode.textContent!==stateCopy[state])stateNode.textContent=stateCopy[state];
  thread.setAttribute("aria-busy",String(pending));
  const loadOlder=q("[data-older]");
  loadOlder.hidden=!(dm&&shouldShow&&nextOlder&&older.length<300);
  loadOlder.disabled=pending;
  const readThreadButton=q("[data-read-thread]");
  readThreadButton.hidden=!(dm&&shouldShow&&currentPerson?.unread>0&&readThrough);
  readThreadButton.disabled=pending;
  const next=JSON.stringify([shouldShow,mode,peer,rows,dm?older.length:data?.truncated,data?.canModerate]);
  thread.hidden=!shouldShow;
  if(stamp===next&&!force)return;
  stamp=next;
  const nearBottom=thread.scrollHeight-thread.scrollTop-thread.clientHeight<38;
  const priorTop=thread.scrollTop, focusId=document.activeElement?.dataset?.entry;
  const content=document.createDocumentFragment();
  if(shouldShow&&!dm&&data.truncated)content.append(node("p","50 derniers messages du salon."));
  if(dm&&older.length>=300)content.append(node("p","Limite d’affichage de la session atteinte."));
  if(shouldShow&&!rows.length)content.append(node("p",dm?"Aucun message dans cette conversation.":"Aucun message dans le salon Général."));
  for(const p of rows){
   const item=node("article","");item.className=p.mine?"crew-message is-mine":"crew-message";
   const meta=node("div","");meta.className="crew-message-meta";
   meta.append(node("strong",p.mine?"Vous":dm?p.senderName:p.authorName));
   const date=new Date(p.createdAt*1000);meta.append(node("span",Number.isFinite(date.getTime())?date.toLocaleString("fr-FR"):""));
   item.append(meta,node("p",p.body));
   if((dm&&(p.mine||p.readAt===null))||(!dm&&(p.mine||data.canModerate))){
    const b=node("button",dm?(p.mine?"Effacer pour tous":"Marquer comme lu"):"Retirer");b.type="button";b.className="outline";b.dataset.entry=p.id;b.dataset.action=dm&&!p.mine?"read":"remove";item.append(b);
   }
   content.append(item);
  }
  thread.replaceChildren(content);
  if(nearBottom||force)thread.scrollTop=thread.scrollHeight;else thread.scrollTop=priorTop;
  if(focusId){const replacement=[...thread.querySelectorAll("[data-entry]")].find(x=>x.dataset.entry===focusId);if(replacement)replacement.focus({preventScroll:true});else thread.focus({preventScroll:true});}
 }
 async function refresh({quiet=false,force=false}={}){
  if(!root.isConnected||pending)return;
  const mine=++requestNumber, requested=mode, who=peer;pending=true;render();
  if(!quiet)notice("Lecture du canal…");
  try{
   const choice=requested==="dm"&&who?who:null;
   const version=await communicationRequest("/sync",{peer:choice});
   const changes=chatSyncPlan(requested,choice,currentVersions,version,force||!activeData());
   if(requested==="lounge"&&changes.lounge){
    const r=await loungeRequest();if(!Array.isArray(r.items)||r.items.length>50||!r.items.every(loungeEntry))throw Error("response");
    if(mine===requestNumber){lobby=r;currentVersions={...currentVersions,lounge:version.lounge,loungeContacts:version.contacts};}
   }else if(requested==="dm"){
    const [r,people,latest]=await Promise.all([
     changes.inbox?communicationRequest():null,
     changes.contacts?communicationRequest("/contacts"):null,
     changes.thread?readThread(who):null
    ]);
    if(r&&(!Array.isArray(r.items)||r.items.length>50||!r.items.every(message)||!natural(r.unread)||!Array.isArray(r.unreadByPeer)||r.unreadByPeer.length>100||!r.unreadByPeer.every(x=>x&&idOk(x.peerId)&&Number.isSafeInteger(x.count)&&x.count>0&&x.count<=r.unread)))throw Error("response");
    if(people&&(!Array.isArray(people.items)||people.items.length>100||!people.items.every(contact)))throw Error("response");
    if(mine===requestNumber&&root.isConnected){
     if(r){inbox=r;currentVersions.inbox=version.inbox;currentVersions.inboxContacts=version.contacts;}
     if(people){contacts=people.items;currentVersions.contacts=version.contacts;}
     if(latest&&peer===who){applyLatest(latest);currentVersions.thread=version.thread;currentVersions.threadContacts=version.contacts;currentVersions.threadPeer=who;}
    }
   }
   if(mine!==requestNumber||!root.isConnected)return;
   blocked=false;lastReadFailed=false;
   if(!quiet||status.textContent.startsWith("Actualisation"))notice(outcomes[mode]||"Canal chargé.");
   if(!quiet&&failedDraft===draftKey()){
    failedDraft="";notice("Vérifiez la conversation avant de renvoyer le brouillon.");
   }
  }catch(err){
   if(mine!==requestNumber||!root.isConnected)return;
   if(["401","403","503"].includes(err?.message)){clearLive();blocked=true;drafts.clear();syncInput();}
   lastReadFailed=true;
   notice((quiet?"Actualisation interrompue. ":"")+describeCommunicationError(err,"Ce canal est temporairement indisponible."));
  }finally{if(mine===requestNumber){pending=false;render();}}
 }
 async function loadPrevious(){
  if(!nextOlder||pending||blocked||mode!=="dm"||!peer||older.length>=300)return;
  const who=peer,oldBottom=thread.scrollHeight-thread.scrollTop,mine=++requestNumber;
  const control=q("[data-older]");
  pending=true;render();notice("Chargement de l’historique…");
  try{
   const r=await readThread(who,nextOlder);
   if(mine!==requestNumber||!root.isConnected||peer!==who)return;
   if(r.removed!==removalRevision){
    recent=[];older=[];nextOlder=null;threadReady=false;render();
    const latest=await readThread(who);
    if(mine===requestNumber&&root.isConnected&&peer===who){applyLatest(latest);notice("Conversation actualisée après un effacement.");}
    return;
   }
   older=[...new Map([...older,...r.items].map(x=>[x.id,x])).values()];nextOlder=r.next;
   notice(r.items.length?"Messages précédents chargés.":"Plus de messages précédents.");
  }catch(err){
   if(mine===requestNumber&&root.isConnected){
    if(["401","403","503"].includes(err?.message)){clearLive();blocked=true;drafts.clear();syncInput();}
    notice(describeCommunicationError(err,"Historique indisponible."));
   }
  }finally{if(mine===requestNumber){pending=false;render();if(root.isConnected){thread.scrollTop=Math.max(0,thread.scrollHeight-oldBottom);(control.hidden?thread:control).focus({preventScroll:true});}}}
 }
 async function mutate(action,payload){
  if(!root.isConnected||pending||blocked||!activeData())return;
  const requested=mode,mine=++requestNumber,key=draftKey();
  pending=true;render();notice("Envoi au serveur…");
  let accepted=false;
  try{
   const r=await (requested==="lounge"?loungeRequest:communicationRequest)("/"+action,payload);
   if(action==="send"?!idOk(r.id):r.ok!==true)throw Error("response");
   accepted=true;
   if(action==="send"){drafts.delete(key);if(key===draftKey())syncInput();}
   if(action==="read"){for(const list of [recent,older])for(const entry of list)if(entry.id===payload.id&&entry.readAt===null)entry.readAt=Math.floor(Date.now()/1000);}
   if(action==="remove"){
    if(requested==="dm"){recent=recent.filter(p=>p.id!==payload.id);older=older.filter(p=>p.id!==payload.id);}
    else lobby={...lobby,items:lobby.items.filter(p=>p.id!==payload.id)};
   }
   outcomes[requested]=action==="send"?"Message envoyé.":action==="remove"?(requested==="dm"?"Message effacé pour les deux interlocuteurs.":"Message retiré."):action==="thread/read"?"Conversation marquée comme lue. Les nouveaux messages restent non lus.":"Message marqué comme lu.";
   if(root.isConnected&&mine===requestNumber)notice(outcomes[requested]);
  }catch(err){
   if(root.isConnected&&mine===requestNumber){
    if(["401","403","503"].includes(err?.message)){clearLive();blocked=true;drafts.clear();syncInput();}
    else if(action==="send"&&!/^[45][0-9]{2}$/.test(err?.message||""))failedDraft=key;
    notice((failedDraft===key?"Envoi non confirmé. Actualisez avant de réessayer. ":"")+describeCommunicationError(err,"Destinataire indisponible ou limite d’envoi atteinte."));
   }
  }finally{
   if(mine===requestNumber){pending=false;render();if(accepted)await refresh({quiet:true});}
  }
 }
 root.addEventListener("click",ev=>{
  const b=ev.target.closest("button");if(!b)return;
  if(b.dataset.mode&&b.dataset.mode!==mode&&!pending){mode=b.dataset.mode;lastReadFailed=blocked;stamp="";syncInput();notice("");render(true);if(open&&!blocked)void refresh();return;}
  if(b.hasAttribute("data-read-thread")){const through=readThrough;if(mode==="dm"&&through&&idOk(peer))void mutate("thread/read",{peer,through});return;}
  if(b.hasAttribute("data-older")){void loadPrevious();return;}
  if(b.hasAttribute("data-load")){open=true;void refresh({force:true});return;}
  if(b.dataset.entry&&idOk(b.dataset.entry)){
   const a=b.dataset.action,entry=currentRows().find(x=>x.id===b.dataset.entry);
   if(entry&&mode==="dm"&&entry.peerId===peer){
    if(a==="read"&&!entry.mine)void mutate(a,{id:entry.id});
    if(a==="remove"&&entry.mine&&!pending&&window.confirm("Effacer ce message chez vous et chez votre interlocuteur ? Cette action est définitive sur le site."))void mutate(a,{id:entry.id});
   }
   if(entry&&mode==="lounge"&&a==="remove"&&!pending&&(entry.mine||lobby.canModerate)&&window.confirm("Retirer ce message du salon ?"))void mutate(a,{id:entry.id});
  }
 });
 field.addEventListener("change",()=>{
  if(pending)return;
  peer=idOk(field.value)?field.value:"";clearThread();currentVersions.threadPeer=null;syncInput();render(true);
  if(peer)void refresh().then(()=>{if(root.isConnected&&document.activeElement===document.body)field.focus({preventScroll:true});});
 });
 form.addEventListener("submit",ev=>{
  ev.preventDefault();const body=input.value.trim();
  if(!body||body.length>input.maxLength||form.hidden||failedDraft===draftKey())return;
  void mutate("send",mode==="lounge"?{body}:{to:peer,body});
 });
 q("[data-chat-staff]").addEventListener("toggle",e=>{
  if(e.target.open&&!e.target.hidden&&!staffMounted){staffMounted=true;mountCommunication(q("[data-staff]"),{moderationOnly:true});}
 });
 timer=setInterval(()=>{if(!root.isConnected){clearInterval(timer);drafts.clear();return;}if(document.visibilityState==="visible"&&open&&!pending&&!blocked)void refresh({quiet:true});},20000);
 render();
}
