import { esc } from "./model-core.mjs";

const source = "https://uexcorp.space/api/documentation/id/get_items_prices_all/?set_lang=fr_FR";
const dataset = new URL("./data/verse-shops.json", import.meta.url);
const comparer = new Intl.Collator("fr", { sensitivity:"base", numeric:true });
const num = new Intl.NumberFormat("fr-FR", {maximumFractionDigits:2});
const date = new Intl.DateTimeFormat("fr-FR", {dateStyle:"medium", timeZone:"UTC"});
const orderByText = (a,b) => comparer.compare(a ?? "",b ?? "");
const normalize = value => String(value ?? "").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().trim();
const sorters = {
  article:(a,b)=>orderByText(a.product.name,b.product.name) || orderByText(a.shop.name,b.shop.name) || a.price-b.price,
  magasin:(a,b)=>orderByText(a.shop.name,b.shop.name) || orderByText(a.product.name,b.product.name),
  systeme:(a,b)=>orderByText(a.shop.system,b.shop.system) || orderByText(a.shop.location,b.shop.location) || orderByText(a.shop.name,b.shop.name) || orderByText(a.product.name,b.product.name),
  categorie:(a,b)=>orderByText(a.product.category,b.product.category) || orderByText(a.product.name,b.product.name),
  actualite:(a,b)=>b.updated-a.updated || orderByText(a.product.name,b.product.name),
};
const labels = {
  article:"Article", magasin:"Magasin", systeme:"Système", categorie:"Catégorie", actualite:"Dernière mise à jour",
};
export const OFFERS_PER_PAGE = 24;
export function createShopCatalog(data) {
  const valid = condition => {if (!condition) throw new TypeError("Instantané UEX indisponible ou invalide");};
  valid(data?.schema===1 && /^\d{4}-\d{2}-\d{2}$/.test(data.observed) &&
    ["kinds","categories","shops","products","offers"].every(key=>Array.isArray(data[key])));
  const shops = data.shops.map(([id,system,location,name])=>{
    valid(Number.isInteger(id) && typeof system==="string" && typeof name==="string");
    return {id:String(id),system,location,name};
  }); // Keep source row offsets, not alphabetical order.
  valid(new Set(shops.map(s=>s.id)).size===shops.length);
  const products = data.products.map(([family,id,name,category])=>{
    valid(typeof data.kinds[family]==="string" && typeof data.categories[category]==="string" &&
      typeof name==="string" && Number.isInteger(id));
    return {family,id,name,kind:data.kinds[family],category:data.categories[category],query:normalize(name)};
  });
  const offers=data.offers.map(([shopIndex,productIndex,price,updated,quality])=>{
    valid(shops[shopIndex] && products[productIndex] && Number.isFinite(price) && price>0 &&
      Number.isInteger(updated) && updated>=0 && updated<8_640_000_000_000);
    return {shop:shops[shopIndex],product:products[productIndex],price,updated,quality};
  });
  offers.sort(sorters.article);
  return {
    observed:data.observed,shops,products,offers,
    systems:[...new Set(shops.map(x=>x.system))].sort(orderByText),
    categories:[...new Set(data.categories)].sort(orderByText),kinds:data.kinds,
  };
}

export function searchShopOffers(catalog,filters={}) {
  const terms=normalize(filters.query).split(/\s+/).filter(Boolean);
  const timestamp= /^\d{4}-\d{2}-\d{2}$/.test(filters.since ?? "") ? Date.parse(filters.since)/1000:0;
  let matches=catalog.offers.filter(({shop,product,updated})=>(
    (!filters.system || shop.system===filters.system) &&
    (!filters.shop || shop.id===String(filters.shop)) &&
    (!filters.kind || product.kind===filters.kind) &&
    (!filters.category || product.category===filters.category) &&
    (!timestamp || updated>=timestamp) &&
    terms.every(t=>product.query.includes(t))
  ));
  if (Object.hasOwn(sorters,filters.sort) && filters.sort!=="article") matches.sort(sorters[filters.sort]);
  return matches;
}

export function shopOfferPage(matches,requested=1) {
  const pages=Math.max(1,Math.ceil(matches.length/OFFERS_PER_PAGE));
  const page=Math.min(pages,Math.max(1,Math.trunc(Number(requested)||1)));
  const start=(page-1)*OFFERS_PER_PAGE;
  return {page,pages,start,end:Math.min(start+OFFERS_PER_PAGE,matches.length),rows:matches.slice(start,start+OFFERS_PER_PAGE)};
}

const markup = `<section class="trade-panel verse-shops" aria-labelledby="verse-shops-heading">
  <p class="eyebrow">MARCHÉ DU ’VERSE / TERMINAUX NPC</p>
  <h2 id="verse-shops-heading">Magasins du ’verse</h2>
  <p>Choisissez un magasin pour voir ce qu’il vend, ou cherchez un article pour savoir où l’acheter.</p>
  <p class="verse-shops-source"><a href="${source}" target="_blank" rel="noopener noreferrer">Données communautaires UEX</a><span data-shop-snapshot></span>. Les prix sont ceux du dernier relevé. Le stock, les accès et les prix en session ne sont pas garantis.</p>
  <form class="verse-shops-filters" aria-label="Filtrer les offres" hidden>
    <label class="verse-shops-query">Article<input name="query" type="search" placeholder="Nom de l’article, du minerai ou du vaisseau" maxlength="100"></label>
    <label><span id="verse-shops-label-system">Système</span><select name="system" aria-labelledby="verse-shops-label-system"><option value="">Tous les systèmes</option></select></label>
    <label><span id="verse-shops-label-shop">Magasin</span><select name="shop" aria-labelledby="verse-shops-label-shop"><option value="">Tous les magasins</option></select></label>
    <label><span id="verse-shops-label-kind">Famille</span><select name="kind" aria-labelledby="verse-shops-label-kind"><option value="">Toutes les familles</option></select></label>
    <label><span id="verse-shops-label-category">Catégorie</span><select name="category" aria-labelledby="verse-shops-label-category"><option value="">Toutes les catégories</option></select></label>
    <label>Mis à jour depuis<input name="since" type="date"></label>
    <label><span id="verse-shops-label-sort">Trier par</span><select name="sort" aria-labelledby="verse-shops-label-sort">${Object.entries(labels).map(([v,l])=>`<option value="${v}">${l}</option>`).join("")}</select></label>
    <button class="outline" type="reset">Effacer les filtres</button>
  </form>
  <p role="status" aria-live="polite" data-shops-status>Chargement du catalogue des magasins…</p>
  <ul class="verse-shops-results" aria-label="Offres recensées"></ul>
  <nav class="verse-shops-pager" aria-label="Pages des offres" hidden>
    <button class="outline" type="button" data-shop-prev>Précédent</button><span data-shop-page></span><button class="outline" type="button" data-shop-next>Suivant</button>
  </nav>
</section>`;

function offerMarkup({shop,product,price,updated,quality}) {
  const unit=product.family===1?"aUEC/SCU":"aUEC";
  const location=[shop.location,shop.system].filter(Boolean).join(" · ");
  return `<li class="verse-shops-offer">
    <div><h3>${esc(product.name)}</h3><span>${esc(product.category)}${quality?` · Qualité ${esc(quality)}`:""}</span></div>
    <div><strong>${esc(shop.name)}</strong><span>${esc(location)}</span></div>
    <div><strong>${esc(num.format(price))} ${unit}</strong><span>${updated?`Relevé : ${esc(date.format(updated*1000))}`:"Date du relevé inconnue"}</span></div>
  </li>`;
}

export function verseShopQuery(hash) {
  const params=new URLSearchParams(String(hash||"").split("?")[1]||"");
  return params.getAll("q").length===1 ? params.get("q").trim().slice(0,100) : "";
}

export function mountVerseShops(host,{ fetcher=globalThis.fetch, query }={}) {
  host.innerHTML=markup;
  const panel=host.querySelector(".verse-shops");
  const form=panel.querySelector("form");
  const results=panel.querySelector(".verse-shops-results");
  const status=panel.querySelector("[data-shops-status]");
  const pager=panel.querySelector(".verse-shops-pager");
  const previous=panel.querySelector("[data-shop-prev]");
  const next=panel.querySelector("[data-shop-next]");
  const select=name=>form.elements.namedItem(name);
  if(query===undefined) query=verseShopQuery(host.ownerDocument.defaultView?.location.hash);
  select("query").value=String(query??"").trim().slice(0,100);
  const controller=new AbortController();
  const events={signal:controller.signal};
  let catalog,matches,page=1,timer;
  function fill(name,entries) {
    const field=select(name);
    const retained=field.value;
    for (const opt of Array.from(field.options).slice(1)) opt.remove();
    for (const [value,label] of entries) {
      const opt=host.ownerDocument.createElement("option");opt.value=value;opt.textContent=label;field.append(opt);
    }
    if (Array.from(field.options).some(option=>option.value===retained)) field.value=retained;
  }
  function shopsForSystem() {
    const system=select("system").value;
    const entries=catalog.shops.filter(x=>!system||x.system===system).slice().sort((a,b)=>orderByText(a.name,b.name)||orderByText(a.location,b.location));
    fill("shop",entries.map(({id,name,location})=>[id,location?`${name} · ${location}`:name]));
  }
  function draw() {
    const result=shopOfferPage(matches,page);page=result.page;
    results.innerHTML=result.rows.map(offerMarkup).join("");
    status.textContent=matches.length ? `${num.format(matches.length)} offres recensées. Résultats ${num.format(result.start+1)} à ${num.format(result.end)}.` : "Aucune offre ne correspond à ces filtres.";
    pager.hidden=result.pages<=1;
    panel.querySelector("[data-shop-page]").textContent=`Page ${page} / ${result.pages}`;
    previous.disabled=page<=1;next.disabled=page>=result.pages;
  }
  function runSearch() {
    clearTimeout(timer);
    matches=searchShopOffers(catalog,Object.fromEntries(new FormData(form)));
    page=1;draw();
  }
  form.addEventListener("submit",e=>{e.preventDefault();if(catalog)runSearch();},events);
  form.addEventListener("input",e=>{
    if(!catalog || e.target.name!=="query") return;
    clearTimeout(timer);timer=setTimeout(runSearch,150);
  },events);
  form.addEventListener("change",e=>{
    if(!catalog) return;
    if(e.target.name==="system") shopsForSystem();
    runSearch();
  },events);
  form.addEventListener("reset",()=>setTimeout(()=>{
    if(!catalog||controller.signal.aborted)return;
    shopsForSystem();runSearch();
  },0),events);
  previous.addEventListener("click",()=>{if(matches){page--;draw();}},events);
  next.addEventListener("click",()=>{if(matches){page++;draw();}},events);
  Promise.resolve().then(()=>fetcher(dataset,{signal:controller.signal}))
    .then(r=>{if(!r.ok)throw new Error("Catalogue UEX inaccessible");return r.json();})
    .then(data=>{
      if(controller.signal.aborted||!panel.isConnected)return;
      catalog=createShopCatalog(data);
      fill("system",catalog.systems.map(x=>[x,x]));
      fill("kind",catalog.kinds.map(x=>[x,x]));
      fill("category",catalog.categories.map(x=>[x,x]));
      shopsForSystem();
      panel.querySelector("[data-shop-snapshot]").textContent=` · Export du ${date.format(new Date(catalog.observed+"T00:00:00Z"))}`;
      form.hidden=false;runSearch();
    })
    .catch(()=>{
      if(!controller.signal.aborted && panel.isConnected) status.textContent="Catalogue indisponible pour le moment. Rechargez la page pour réessayer.";
    });
  return ()=>{clearTimeout(timer);controller.abort();};
}
