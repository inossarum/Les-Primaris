// Separate pilot invitation UI; no external Access policy changes.
async function send(path,body){
 const r=await fetch(path,{method:"PUT",credentials:"same-origin",redirect:"error",cache:"no-store",headers:{"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(12000)});
 if(!r.ok||!/^application\/json(?:;|$)/i.test(r.headers.get("content-type")||""))throw Error("request_failed");
 return await r.json();
}
export function mountRecruitment(root,admin=false){
 if(!root)return;
 root.innerHTML=admin?'<h2>Invitations de recrutement</h2><p>Préparer une invitation nominative à usage unique, valable sept jours. La transmission du code et l’autorisation Access sont deux opérations distinctes. Le pilote reste réservé au propriétaire. Aucun courriel automatique.</p><form class="member-form" data-recruit="issue"><label>Adresse de connexion du candidat<input type="email" name="email" maxlength="254" required autocomplete="off"></label><button type="submit">Créer une invitation</button></form><label class="member-json">Code et référence à conserver (affichés une seule fois)<textarea data-recruit-output readonly rows="4"></textarea></label><form class="member-form" data-recruit="revoke"><label>Référence de l’invitation à révoquer<input name="id" maxlength="36" required></label><button type="submit" class="outline">Révoquer</button></form><p role="status" aria-live="polite" data-recruit-status></p>':'<h2>Candidature sur invitation</h2><p>Le recrutement externe n’est pas encore ouvert. Après autorisation Access, connectez-vous avec l’adresse désignée par le recruteur et saisissez le code. L’inscription ne confère aucun rôle privilégié.</p><a class="outline" href="/api/me" target="_blank" rel="noopener noreferrer">Connexion sécurisée ↗</a><form class="member-form" data-recruit="redeem"><label>Code d’invitation<input name="code" maxlength="64" pattern="[a-f0-9]{64}" required autocomplete="off" spellcheck="false"></label><button type="submit">Déposer ma candidature</button></form><p role="status" aria-live="polite" data-recruit-status></p>';
 let busy=false;
 root.addEventListener("submit",async ev=>{
  const f=ev.target,kind=f.dataset.recruit;if(!kind)return;ev.preventDefault();if(busy)return;
  const data=Object.fromEntries(new FormData(f)),status=root.querySelector("[data-recruit-status]"),out=root.querySelector("[data-recruit-output]");
  if(kind==="revoke"&&!window.confirm("Révoquer définitivement cette invitation non utilisée ?"))return;
  busy=true;for(const c of root.querySelectorAll("button,input"))c.disabled=true;status.textContent="Requête en cours…";
  try{
   const r=await send(kind==="issue"?"/api/admin/invitations":kind==="revoke"?"/api/admin/invitations/revoke":"/api/recruitment",data);
   if(kind==="issue"){if(typeof r.code!=="string"||!/^[a-f0-9]{64}$/.test(r.code)||typeof r.id!=="string"||!/^[a-f0-9-]{36}$/.test(r.id))throw Error("bad_response");out.value="Référence : "+r.id+"\nCode : "+r.code+"\nExpiration : "+new Date(r.expiresAt*1000).toISOString();status.textContent="Invitation créée. Copiez le code avant de quitter cette page. Ne le publiez pas.";}
   else if(kind==="revoke"){if(r.ok!==true)throw Error("bad_response");status.textContent="Invitation révoquée.";}
   else{if(r.status!=="pending"||r.role!=="candidate")throw Error("bad_response");status.textContent="Candidature enregistrée. Chargez votre compte ci-dessus pour compléter le dossier.";}
   f.reset();
  }catch{status.textContent="Opération non confirmée. Vérifiez la connexion et les droits. Ne renvoyez pas automatiquement la demande.";}
  finally{busy=false;for(const c of root.querySelectorAll("button,input"))c.disabled=false;}
 });
}
