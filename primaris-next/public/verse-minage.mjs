import {esc} from "./model-core.mjs";

const dataUrl=new URL("./data/verse-minage-4.10.3.json",import.meta.url);
const wiki="https://api.star-citizen.wiki";
const lim=16;
const fmt=new Intl.NumberFormat("fr-FR");
let pending;
function getData(){
 if(!pending) pending=fetch(dataUrl).then(r=>{if(!r.ok)throw Error("Données indisponibles");return r.json();}).catch(error=>{pending=null;throw error;});
 return pending;
}
export function normalize(s=""){return String(s).normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase().trim();}
function matches(hay,q){return normalize(q).split(/\s+/).every(token=>normalize(hay).includes(token));}
function primaryDepositTerms(data,[ri,li]){
 const r=data.resources[ri],l=data.sites[li];
 return [r[0],l[0],l[1],l[2],l[3]].join(" ");
}
export function findDeposits(data,{q="",system="",method=""}={}){
 const rows=data.deposits.filter(row=>{
  const [,li,m,rocks]=row,l=data.sites[li];
  return (!system||system===l[1])&&(!method||method===m)&&matches(primaryDepositTerms(data,row)+" "+rocks.flatMap(a=>a[5]).join(" "),q);
 });
 if(!normalize(q))return rows;
 return rows.sort((a,b)=>Number(matches(primaryDepositTerms(data,b),q))-Number(matches(primaryDepositTerms(data,a),q)));
}
export function findSignatures(data,rs,{system="",method=""}={}){
 const raw=String(rs??"").trim().replace(/[\s\u00a0\u202f]/g,"");
 if(!/^\d{1,8}$/.test(raw)||Number(raw)<=0)return [];
 const ids=new Set(findDeposits(data,{system,method}).map(a=>a[0]));
 return data.resources.filter((r,i)=>ids.has(i)&&r[2]===Number(raw));
}
export function findRefineries(data,term="",system=""){
 return data.refineries.filter(r=>matches(r[0]+" "+r[1],term)&&(!system||system===r[2])).sort((a,b)=>b[3]-a[3]||a[1].localeCompare(b[1]));
}
const options=(names,all)=>'<option value="">'+esc(all)+'</option>'+names.map(n=>'<option>'+esc(n)+'</option>').join("");
const systems=["Stanton","Pyro","Nyx"];
const ways=["Vaisseau","Véhicule terrestre","À pied"];
const modLabels={resistance:"Résistance",laser_instability:"Instabilité",optimal_charge_window_size:"Zone optimale",inert_materials:"Matière inerte",all_charge_rates:"Vitesses de charge",optimal_charge_rate:"Charge optimale",cluster_factor:"Groupe de dépôts"};
const link=(href,label)=>'<a href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>';
const source=(d,slug)=>wiki+'/api/commodities/'+encodeURIComponent(slug)+'?version='+encodeURIComponent(d.version);
const number=n=>typeof n==="number"?fmt.format(n):"Non renseigné";
const range=(min,max)=>min==null||max==null?"Non renseigné":min===max?number(min):number(min)+" à "+number(max);
const percent=n=>typeof n==="number"?(n>0?"+":"")+number(n)+" %":"Non renseigné";
const found=(n,singular,plural)=>fmt.format(n)+" "+(n===1?singular:plural);
const noResult='<p class="verse-empty">Aucun résultat avec ces filtres.</p>';
const forms={
 minage:'<label>Ressource ou lieu<input name="q" type="search" placeholder="Quantainium, Daymar…"></label><label>Système<select name="system">'+options(systems,"Tous les systèmes")+'</select></label><label>Méthode<select name="method">'+options(ways,"Toutes les méthodes")+'</select></label>',
 scanner:'<label>Signature indicative (RS)<input name="rs" inputmode="numeric" placeholder="4 700"></label><label>Système<select name="system">'+options(systems,"Tous les systèmes")+'</select></label><label>Méthode<select name="method">'+options(ways,"Toutes les méthodes")+'</select></label>',
 raffineries:'<label>Minerai ou station<input name="q" type="search" placeholder="Tungsten, Levski…"></label><label>Système<select name="system">'+options(systems,"Tous les systèmes")+'</select></label>',
 materiel:'<label>Nom du matériel<input name="q" type="search" placeholder="Helix, BoreMax…"></label><label>Type<select name="type">'+options(["Laser","Module","Gadget"],"Tous les types")+'</select></label>'
};
const notes={
 minage:"Une zone est un lieu de présence possible, pas la position d’un rocher. Les probabilités de preset ne sont pas un taux de réussite en jeu.",
 scanner:"La signature donnée par la source est associée à la ressource et peut se répéter. Aucun calcul de signature cumulée ni identification certaine d’un rocher.",
 raffineries:"Les bonus sont les valeurs déclarées à UEX. Les méthodes sont comparées sur une échelle relative de 1 à 3, pas en minutes ni en aUEC.",
 materiel:"Caractéristiques du patch LIVE. Pour une configuration de vaisseau, vérifiez la taille des emplacements ; les effets ne sont pas additionnés automatiquement."
};
function renderDeposit(d,row,q){
 const [ri,si,method,rocks]=row,r=d.resources[ri],l=d.sites[si];
 const relates=q&&!matches(primaryDepositTerms(d,row),q);

 return '<article class="verse-result"><p class="eyebrow">'+esc(l[1]+' · '+method)+'</p><h3>'+esc(r[0])+'</h3>'+(relates?'<p class="verse-note">Correspondance dans les ressources associées</p>':'')+'<p>'+esc(l[0])+(l[3]&&l[3]!==l[0]?' · '+esc(l[3]):"")+'</p><details><summary>Voir les profils de dépôt</summary><ul>'+rocks.map(([name,lo,hi,qlo,qhi,extras])=>'<li><strong>'+esc(name)+'</strong><br>Qualité : '+range(qlo,qhi)+(lo!=null&&hi!=null?' · poids relatif du preset : '+range(lo,hi)+' %':'')+(extras.length?'<br>Associations possibles : '+esc(extras.join(", ")):"")+'</li>').join("")+'</ul><p>'+link(source(d,r[1]),"Source de la ressource")+'</p></details></article>';
}
function renderRefinery([commodity,place,sys,bonus,date]){
 return '<article class="verse-result"><p class="eyebrow">'+esc(sys||"Système non renseigné")+'</p><h3>'+esc(place)+'</h3><p>'+esc(commodity)+' · <strong>'+percent(bonus)+'</strong></p><p class="verse-note">Relevé UEX : '+esc(date||"date non renseignée")+'</p></article>';
}
function renderEquipment(d,e,selection){
 const [name,slug,type,size,min,max,opt,far,slots,activation,charges,duration,mods]=e;
 const inShop='#/marche?outil=magasins&q='+encodeURIComponent(name);
 return '<article class="verse-result"><p class="eyebrow">'+esc(type)+(size!=null?' · Taille '+number(size):"")+'</p><h3>'+esc(name)+'</h3>'+
 (type==="Laser"?'<p>Puissance : '+range(min,max)+'<br>Portée optimale / maximale : '+number(opt)+' / '+number(far)+' m<br>Emplacements : '+number(slots)+'</p>':(activation?'<p>'+esc(activation)+(charges!=null?' · '+number(charges)+' charges':"")+(duration!=null?' · '+number(duration)+' s':"")+'</p>':""))+
 (mods.length?'<details><summary>Voir les modificateurs</summary><ul>'+mods.map(([k,v])=>'<li>'+esc(modLabels[k]??k.replaceAll("_"," "))+' : '+number(v)+'</li>').join("")+'</ul></details>':"")+
 '<div class="verse-actions"><a href="'+esc(inShop)+'">Où l’acheter ?</a>'+link(wiki+'/items/'+encodeURIComponent(slug)+'?version='+encodeURIComponent(d.version),"Fiche Wiki")+
 '<button type="button" class="outline" aria-pressed="'+selection.has(slug)+'" data-compare="'+esc(slug)+'">'+(selection.has(slug)?"Retirer de la comparaison":"Comparer")+'</button></div></article>';
}
const compareRows=[["Type",2],["Taille",3],["Puissance minimum",4],["Puissance maximum",5],["Portée optimale (m)",6],["Portée maximale (m)",7],["Emplacements",8],["Charges",10],["Durée (s)",11]];
function comparison(items){
 if(!items.length)return "";
 return '<div class="verse-methods"><h3>Comparaison de matériel</h3><p class="verse-note">Deux fiches maximum. Les tailles ne sont pas interchangeables.</p><div class="verse-table-wrap"><table><thead><tr><th>Mesure</th>'+items.map(x=>'<th scope="col">'+esc(x[0])+'</th>').join("")+'</tr></thead><tbody>'+compareRows.map(([label,i])=>'<tr><th scope="row">'+label+'</th>'+items.map(x=>'<td>'+esc(i===2?x[i]:number(x[i]))+'</td>').join("")+'</tr>').join("")+'</tbody></table></div></div>';
}
export function mountVerseMinage(container,mode="minage"){
 if(!Object.hasOwn(forms,mode))return ()=>{};
 let alive=true,selected=new Set(),page=0;
 container.innerHTML='<section class="verse-tool"><p class="verse-note">'+esc(notes[mode])+'</p><form class="verse-filters" aria-label="Filtres du minage">'+forms[mode]+'<button type="submit" class="primary">'+(mode==="scanner"?"Rechercher la signature":"Rechercher")+'</button></form><p data-verse-status role="status">Chargement des données…</p><div data-verse-results aria-busy="true"></div><div data-verse-pages class="verse-actions"></div></section>';
 const results=container.querySelector("[data-verse-results]"),form=container.querySelector("form"),status=container.querySelector("[data-verse-status]"),pages=container.querySelector("[data-verse-pages]");
 let dataset=null;
 function paint(){
  if(!dataset||!alive)return;
  const d=dataset,f=Object.fromEntries(new FormData(form)),skip=page*lim;
  const rows=mode==="minage"?findDeposits(d,f):mode==="scanner"?findSignatures(d,f.rs,f):mode==="raffineries"?findRefineries(d,f.q,f.system):d.equipment.filter(e=>(!f.type||f.type===e[2])&&matches(e[0],f.q));
  status.textContent=mode==="scanner"&&!f.rs?"Saisissez une signature pour voir les candidats.":found(rows.length,"résultat","résultats")+" · "+d.version+" · instantané "+d.snapshot;
  let markup="";
  if(mode==="scanner") markup=rows.map(r=>'<article class="verse-result"><p class="eyebrow">RS '+number(r[2])+'</p><h3>'+esc(r[0])+'</h3><p>'+esc(r[3].join(" / "))+'</p>'+link(source(d,r[1]),"Voir les zones et la source")+'</article>').join("");
  else if(mode==="minage") markup=rows.slice(skip,skip+lim).map(r=>renderDeposit(d,r,f.q)).join("");
  else if(mode==="raffineries") markup=rows.slice(skip,skip+lim).map(renderRefinery).join("");
  else markup=rows.slice(skip,skip+lim).map(e=>renderEquipment(d,e,selected)).join("");
  const refMethods=mode==="raffineries"?'<details class="verse-methods"><summary>Comparer les neuf méthodes</summary><p class="verse-note">Notes relatives telles que fournies par UEX, de 1 à 3. Aucun temps ni coût exact n’est déduit de ces notes.</p><div class="verse-table-wrap"><table><thead><tr><th>Méthode</th><th>Rendement</th><th>Coût</th><th>Vitesse</th></tr></thead><tbody>'+d.methods.map(m=>'<tr>'+m.map((v,i)=>i===0?'<th scope="row">'+esc(v)+'</th>':'<td>'+esc(v)+'/3</td>').join("")+'</tr>').join("")+'</tbody></table></div></details>':"";
  results.innerHTML=refMethods+(mode==="materiel"?comparison(d.equipment.filter(e=>selected.has(e[1]))):"")+(markup?'<div class="verse-results">'+markup+'</div>':mode==="scanner"&&!f.rs?"":noResult);
  results.setAttribute("aria-busy","false");
  pages.innerHTML=mode!=="scanner"&&rows.length>lim?'<button type="button" class="outline" data-page="-1" '+(page===0?"disabled":"")+'>Précédent</button><span>Page '+(page+1)+' / '+Math.ceil(rows.length/lim)+'</span><button type="button" class="outline" data-page="1" '+(skip+lim>=rows.length?"disabled":"")+'>Suivant</button>':"";
 }
 function reset(){page=0;paint();}
 function submit(e){e.preventDefault();reset();}
 function pageClick(e){
  const button=e.target.closest("[data-page]");
  if(button&&!button.disabled){const delta=Number(button.dataset.page);page+=delta;paint();(pages.querySelector('[data-page="'+delta+'"]:not([disabled])')??pages.querySelector('button:not([disabled])'))?.focus();}
 }
 function resultClick(e){
  const button=e.target.closest("[data-compare]");if(!button)return;
  const key=button.dataset.compare;
  if(selected.has(key))selected.delete(key);
  else if(selected.size>=2){status.textContent="Retirez un des deux matériels pour en comparer un autre.";return;}
  else selected.add(key);
  paint();[...results.querySelectorAll("[data-compare]")].find(b=>b.dataset.compare===key)?.focus();
 }
 form.addEventListener("submit",submit);form.addEventListener("change",reset);pages.addEventListener("click",pageClick);results.addEventListener("click",resultClick);
 getData().then(d=>{if(alive){dataset=d;paint();}}).catch(()=>{if(alive){status.textContent="Données indisponibles. Rechargez la page pour réessayer.";results.setAttribute("aria-busy","false");}});
 return ()=>{alive=false;form.removeEventListener("submit",submit);form.removeEventListener("change",reset);pages.removeEventListener("click",pageClick);results.removeEventListener("click",resultClick);};
}
