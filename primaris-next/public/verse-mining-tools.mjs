const KEY='primaris-refinery-jobs-v1';
const DAY=86400000;
const LIMIT=30;
const plain=v=>typeof v==='string'?v.trim():'';
function number(value){
 const raw=String(value??'').trim();
 if(!/^\d{1,12}(?:[.,]\d{1,4})?$/.test(raw))return NaN;
 return Number(raw.replace(',','.'));
}
export function calculateMiningRevenue({scu,price,costs,crew}){
 const volume=number(scu), unit=number(price), expense=String(costs??'').trim()===''?0:number(costs), people=number(crew);
 if(!(volume>0&&volume<=100000)||!(unit>=0&&unit<=1000000000)||!(expense>=0&&expense<=1000000000000))
  throw new Error('Vérifiez le volume, le prix et les coûts. Le volume doit être supérieur à zéro.');
 if(!Number.isInteger(people)||people<1||people>100)throw new Error('Indiquez de 1 à 100 membres.');
 const gross=volume*unit, net=gross-expense;
 return {gross,net,share:net/people,crew:people};
}
export function parseRefineryJob({station,ore,end,hours,minutes},now=Date.now()){
 station=plain(station);ore=plain(ore);
 if(!station||!ore||station.length>80||ore.length>80)throw new Error('Renseignez la station et la ressource (80 caractères maximum chacune).');
 const exact=plain(end), h=String(hours??'').trim(), m=String(minutes??'').trim();
 if(exact&&(h||m))throw new Error('Indiquez une heure de fin ou une durée, pas les deux.');
 let endAt;
 if(exact){
  // datetime-local is the time zone of the current device. Reject rollover/DST gaps.
  const parts=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(exact);
  if(!parts)throw new Error('Indiquez une date et une heure de fin valides.');
  const [y,mo,d,hh,mm]=parts.slice(1).map(Number);
  const local=new Date(y,mo-1,d,hh,mm);
  if(local.getFullYear()!==y||local.getMonth()!==mo-1||local.getDate()!==d||local.getHours()!==hh||local.getMinutes()!==mm)
   throw new Error('Indiquez une date et une heure de fin valides.');
  endAt=+local;
 }else{
  const uh=h?number(h):0, um=m?number(m):0;
  if(!Number.isInteger(uh)||uh<0||uh>720||!Number.isInteger(um)||um<0||um>59)
   throw new Error('Saisissez des heures entières et des minutes de 0 à 59.');
  endAt=now+(uh*60+um)*60000;
 }
 if(!(endAt>now&&endAt-now<=30*DAY))throw new Error('La fin doit être à venir, dans les 30 prochains jours.');
 return {station,ore,endAt};
}
export function readRefineryJobs(raw){
 let values;try{values=JSON.parse(raw)}catch{return []}
 if(!Array.isArray(values))return [];
 const seen=new Set(), jobs=[];
 for(const x of values.slice(0,LIMIT)){
  if(!x||typeof x.id!=='string'||!/^[-a-zA-Z0-9]{1,80}$/.test(x.id)||seen.has(x.id)||!plain(x.station)||!plain(x.ore)
   ||x.station.length>80||x.ore.length>80||!Number.isSafeInteger(x.endAt)||x.endAt<0||x.endAt>8640000000000000)continue;
  seen.add(x.id);jobs.push({id:x.id,station:plain(x.station),ore:plain(x.ore),endAt:x.endAt});
 }
 return jobs;
}
export function refineryRemaining(endAt,now=Date.now()){
 const left=Math.ceil((endAt-now)/1000);
 if(left<=0)return 'Fin estimée atteinte';
 const hour=Math.floor(left/3600), minute=Math.floor((left%3600)/60), second=left%60;
 return (hour?hour+' h ':'')+minute+' min '+String(second).padStart(2,'0')+' s';
}
const money=new Intl.NumberFormat('fr-FR',{maximumFractionDigits:2});
const time=new Intl.DateTimeFormat('fr-FR',{dateStyle:'short',timeStyle:'short'});
const markup={
 profit:`<section class="vm-tools-panel" aria-label="Estimation de rentabilité">
 <h2>Rentabilité de la sortie</h2><p>Estimation à partir de vos saisies. Aucun prix ni stock n’est relevé en jeu.</p>
 <form data-vm-profit class="vm-tools-form"><div class="vm-tools-fields">
 <label>Volume vendable (SCU)<input required name="scu" inputmode="decimal" maxlength="17" placeholder="Ex. 10"></label>
 <label>Prix de vente par SCU (aUEC)<input required name="price" inputmode="decimal" maxlength="17" placeholder="Ex. 12000"></label>
 <label>Coûts totaux (aUEC)<input name="costs" inputmode="decimal" maxlength="17" placeholder="0"></label>
 <label>Membres, vous compris<input required name="crew" inputmode="numeric" maxlength="3" value="1"></label>
 </div><button type="submit">Calculer la part</button><p hidden role="alert" data-vm-error></p>
 <output aria-live="polite" data-vm-result></output></form></section>`,
 timer:`<section class="vm-tools-panel" aria-label="Suivi du raffinage">
 <h2>Suivi du raffinage</h2><p>Ajoutez vos traitements à la main. Le suivi reste sur ce navigateur et n’est pas synchronisé avec le jeu. La fin indiquée est une estimation, pas une confirmation du serveur.</p>
 <form data-vm-timer class="vm-tools-form"><div class="vm-tools-fields">
 <label>Station<input name="station" required maxlength="80" placeholder="Ex. ARC-L1"></label>
 <label>Ressource<input name="ore" required maxlength="80" placeholder="Ex. Quantainium"></label>
 </div><fieldset><legend>Heure de fin locale ou durée restante</legend><div class="vm-tools-fields">
 <label>Date et heure de fin<input type="datetime-local" name="end"></label>
 <label>Heures<input name="hours" inputmode="numeric" maxlength="3" placeholder="0"></label>
 <label>Minutes<input name="minutes" inputmode="numeric" maxlength="2" placeholder="0"></label>
 </div></fieldset><button type="submit">Ajouter le traitement</button><p hidden role="alert" data-vm-error></p></form>
 <p hidden data-vm-storage role="status">Le stockage du navigateur est indisponible. Le suivi sera perdu en quittant la page.</p>
 <p hidden data-vm-notice role="status"></p><ul data-vm-jobs class="vm-tools-jobs"></ul><p data-vm-empty>Aucun traitement enregistré.</p></section>`,
};
const style=`<style>
.vm-tools-panel{min-width:0;margin:1rem 0;padding:clamp(.65rem,2vw,1.25rem);border:1px solid var(--border,#77848d);border-radius:.7rem;overflow-wrap:anywhere}
.vm-tools-form,.vm-tools-fields{display:grid;gap:.65rem}
.vm-tools-fields{grid-template-columns:repeat(auto-fit,minmax(min(100%,13rem),1fr))}
.vm-tools-form label{display:grid;gap:.25rem;min-width:0}
.vm-tools-form input{box-sizing:border-box;width:100%;min-width:0;min-height:44px;padding:.45rem;color:inherit;background:var(--panel,#101923);border:1px solid #718590;border-radius:.3rem}
.vm-tools-form fieldset{margin:0;min-width:0;padding:.5rem;border:1px solid #718590}
.vm-tools-form button,.vm-tools-jobs button{justify-self:start;min-height:44px;padding:.45rem .8rem;max-width:100%;white-space:normal}
.vm-tools-form :focus-visible,.vm-tools-jobs :focus-visible{outline:2px solid currentColor;outline-offset:3px}
.vm-tools-form [role=alert]{color:#ffb1b1;margin:0}
.vm-tools-jobs{list-style:none;padding:0;display:grid;gap:.6rem}
.vm-tools-jobs li{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:.6rem;padding:.5rem;border-bottom:1px solid #718590}
.vm-tools-jobs p{margin:.12rem 0}
.vm-tools-form output{display:block}
</style>`;
export function mountVerseMiningTools(container,mode='all'){
 if(!container?.querySelector)return ()=>{};
 const showProfit=['all','rentabilite','profit'].includes(mode);
 const showTimer=['all','raffinage','timer'].includes(mode);
 if(!showProfit&&!showTimer)return ()=>{};
 container.innerHTML=style+(showProfit?markup.profit:'')+(showTimer?markup.timer:'');
 const destroy=[];
 const alert=(form,message)=>{const box=form.querySelector('[data-vm-error]');box.textContent=message;box.hidden=!message};
 if(showProfit){
  const form=container.querySelector('[data-vm-profit]'),output=form.querySelector('output');
  const onSubmit=e=>{
   e.preventDefault();alert(form,'');output.textContent='';
   try{
    const x=calculateMiningRevenue(Object.fromEntries(new FormData(form)));
    output.textContent=`Brut : ${money.format(x.gross)} aUEC. Net : ${money.format(x.net)} aUEC. Part égale estimée : ${money.format(x.share)} aUEC par membre.`;
   }catch(error){alert(form,error.message)}
  };
  form.addEventListener('submit',onSubmit);destroy.push(()=>form.removeEventListener('submit',onSubmit));
 }
 if(showTimer){
  const doc=container.ownerDocument, win=doc.defaultView;
  const form=container.querySelector('[data-vm-timer]'),list=container.querySelector('[data-vm-jobs]');
  const empty=container.querySelector('[data-vm-empty]'),storageNote=container.querySelector('[data-vm-storage]');
  const notice=container.querySelector('[data-vm-notice]');
  let jobs=[], storage;
  try{storage=win.localStorage;jobs=readRefineryJobs(storage.getItem(KEY))}catch{storageNote.hidden=false}
  const persist=()=>{try{storage.setItem(KEY,JSON.stringify(jobs))}catch{storageNote.hidden=false}};
  const announce=message=>{notice.textContent=message;notice.hidden=false};
  const paintTimers=()=>{const now=Date.now(); for(const node of list.querySelectorAll('[data-vm-end]')) node.textContent=refineryRemaining(Number(node.dataset.vmEnd),now)};
  const render=()=>{
   list.replaceChildren();empty.hidden=jobs.length>0;
   for(const job of [...jobs].sort((a,b)=>a.endAt-b.endAt)){
    const row=doc.createElement('li'),info=doc.createElement('div'),label=doc.createElement('strong');
    const due=doc.createElement('p'), remaining=doc.createElement('p'), remove=doc.createElement('button');
    label.textContent=job.ore+' · '+job.station;due.textContent='Fin estimée : '+time.format(job.endAt);
    remaining.dataset.vmEnd=String(job.endAt); remove.type='button';remove.textContent='Retirer';
    remove.setAttribute('aria-label','Retirer '+job.ore+' à '+job.station);
    remove.addEventListener('click',()=>{jobs=jobs.filter(x=>x.id!==job.id);persist();render();form.elements.station.focus();announce('Traitement retiré.')});
    info.append(label,due,remaining);row.append(info,remove);list.append(row);
   }
   paintTimers();
  };
  const onSubmit=e=>{
   e.preventDefault();alert(form,'');
   try{
    if(jobs.length>=LIMIT)throw new Error('Limite de 30 traitements atteinte. Retirez d’abord un traitement.');
    const job=parseRefineryJob(Object.fromEntries(new FormData(form)));
    jobs.push({...job,id:win.crypto?.randomUUID?.()??Date.now().toString(36)+Math.random().toString(36).slice(2)});
    persist();form.reset();render();announce('Traitement ajouté au suivi local.');
   }catch(error){alert(form,error.message)}
  };
  form.addEventListener('submit',onSubmit);render();
  const interval=win.setInterval(paintTimers,1000);
  destroy.push(()=>{form.removeEventListener('submit',onSubmit);win.clearInterval(interval)});
 }
 return ()=>{for(const cleanup of destroy)cleanup()};
}
