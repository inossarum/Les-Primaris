const modes=Object.freeze({
 minage:["Gisements","Où trouver un minerai ? Filtrez les zones de présence, par système et méthode."],
 scanner:["Scanner RS","Retrouvez les ressources associées à une signature indicative, sans la confondre avec celle du groupe."],
 raffineries:["Raffineries","Comparez les bonus rapportés par minerai et les méthodes de raffinage."],
 materiel:["Matériel","Comparez lasers, modules et gadgets, puis cherchez un magasin."],
 raffinage:["Suivi du raffinage","Suivez les traitements que vous ajoutez manuellement, sur cet appareil."],
 rentabilite:["Rentabilité","Estimez votre sortie et la part de chaque membre à partir de vos chiffres."],
 magasins:["Magasins PNJ","Trouvez un article, un vaisseau ou une marchandise et comparez les prix connus."]
});
export function verseMode(hash=""){
 const params=new URLSearchParams(String(hash).split("?")[1]||"");
 const v=params.get("outil");
 return params.getAll("outil").length===1&&Object.hasOwn(modes,v)?v:"magasins";
}
export function verseConsole(mode){
 const [title,description]=modes[mode]||modes.magasins;
 return `<header class="verse-hero"><p class="eyebrow">LES PRIMARIS / LOGISTIQUE</p><h1>Minage et magasins</h1><p>Préparer votre sortie, du gisement à la vente.</p></header>
   <nav class="verse-tabs" aria-label="Outils du ’verse">${Object.entries(modes).map(([id,[label]])=>`<a href="#/marche?outil=${id}"${mode===id?' aria-current="page"':''}>${label}</a>`).join("")}</nav>
   <section aria-labelledby="verse-title"><h2 id="verse-title">${title}</h2><p>${description}</p><div data-verse-mounted aria-busy="true"><p role="status">Chargement…</p></div></section>
   <p class="verse-note">Sources : <a href="https://api.star-citizen.wiki/developers" target="_blank" rel="noopener noreferrer">Star Citizen Wiki</a> et <a href="https://uexcorp.space/api/documentation/" target="_blank" rel="noopener noreferrer">UEX</a>. Aucune donnée de compte ni télémétrie du jeu.</p><p class="verse-note"><a href="#/encyclopedie?mode=trade">Retrouver le calculateur commercial de l’Atlas</a></p>`;
}
export function mountVerseConsole(container,mode){
 let alive=true,stop=()=>{};
 (mode==="magasins"?import("./verse-shops.mjs"):mode==="raffinage"||mode==="rentabilite"?import("./verse-mining-tools.mjs"):import("./verse-minage.mjs")).then(m=>{
  if(!alive||!container.isConnected)return;
  stop=(mode==="magasins"?m.mountVerseShops(container):mode==="raffinage"||mode==="rentabilite"?m.mountVerseMiningTools(container,mode):m.mountVerseMinage(container,mode))||(()=>{});
  container.setAttribute("aria-busy","false");
 }).catch(()=>{
  if(!alive||!container.isConnected)return;
  container.innerHTML='<p role="alert">Cet outil est indisponible. Rechargez la page pour réessayer.</p>';
  container.setAttribute("aria-busy","false");
 });
 return ()=>{alive=false;stop();};
}
