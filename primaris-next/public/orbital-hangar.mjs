const ships=[{"name":"Carrack","maker":"Anvil Aerospace","role":"Exploration","zone":"HANGAR 01","copy":"Cartographier l’inconnu, relever des points d’intérêt et préparer la route du retour.","mission":"Reconnaissance longue portée"},{"name":"Cutlass Black","maker":"Drake Interplanetary","role":"Transport","zone":"HANGAR 02","copy":"Une soute, une rampe et un équipage : le point de départ d’un convoi entre deux stations.","mission":"Logistique interstation"},{"name":"Prospector","maker":"MISC","role":"Industrie","zone":"HANGAR 03","copy":"Prospecter, extraire et ravitailler les chaînes de production de la communauté.","mission":"Prospection minière"}];
const shipIds=["carrack","cutlass","prospector"];
function show(root,index){
 const ship=ships[index];if(!ship)return;
 root.dataset.index=String(index);
 root.querySelectorAll('[data-orbital-select]').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===index)));
 root.querySelectorAll('[data-orbital-ship]').forEach((img,i)=>{
  img.hidden=i!==index;
  if(i===index&&img.dataset.src){img.src=img.dataset.src;delete img.dataset.src;}
 });
 root.querySelector('.orbital-fallback').hidden=!root.querySelector('[data-orbital-ship="'+index+'"]').dataset.failed;
 root.querySelector('[data-orbital-zone]').textContent=ship.zone;
 root.querySelector('.orbital-scale').textContent='+ 0'+(index+1)+' / 03';
 root.querySelector('.orbital-role').textContent=ship.maker+' · '+ship.role;
 root.querySelector('#orbital-title').textContent=ship.name;
 root.querySelector('[data-orbital-description]').textContent=ship.copy;
 root.querySelector('.orbital-mission b').textContent=ship.mission;
 const link=root.querySelector('[data-orbital-link]');
 link.setAttribute('href','#/flottes?vaisseau='+shipIds[index]);
 link.querySelector('[data-orbital-link-label]').textContent='Ouvrir la fiche : '+ship.name;
}
document.addEventListener('click',ev=>{
 const btn=ev.target.closest('button[data-orbital-select]'),root=btn?.closest('[data-orbital]');
 if(root)show(root,Number(btn.dataset.orbitalSelect));
});
document.addEventListener('error',ev=>{
 const im=ev.target;if(!im?.matches?.('[data-orbital-ship]'))return;
 im.dataset.failed='true';if(!im.hidden)im.closest('[data-orbital]').querySelector('.orbital-fallback').hidden=false;
},true);
document.querySelectorAll('[data-orbital-ship][src]').forEach(im=>{if(im.complete&&!im.naturalWidth)im.dispatchEvent(new Event('error'));});
const guide=document.getElementById('primaris-guide'),host=document.querySelector('[data-mobile-guide]');
if(guide&&host){
 const anchor=document.createComment('Primaris guide desktop');guide.before(anchor);
 const compact=matchMedia('(max-width:720px)');
 const place=()=>{const focused=guide.contains(document.activeElement)?document.activeElement:null;if(compact.matches)host.append(guide);else anchor.after(guide);focused?.focus({preventScroll:true});};
 if(compact.addEventListener)compact.addEventListener('change',place);else compact.addListener?.(place);place();
}
