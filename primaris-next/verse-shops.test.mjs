import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createShopCatalog, searchShopOffers, shopOfferPage, verseShopQuery } from "./public/verse-shops.mjs";

const data=JSON.parse(readFileSync(new URL("./public/data/verse-shops.json",import.meta.url)));
const catalog=createShopCatalog(data);

test("le fichier reprend 25 064 offres NPC, 3 093 références et 576 terminaux",()=>{
  assert.equal(catalog.observed,"2026-12-06");
  assert.equal(catalog.offers.length,25064);
  assert.equal(catalog.products.length,3093);
  assert.equal(catalog.shops.length,576);
  assert.deepEqual(catalog.systems,["Nyx","Pyro","Stanton"]);
  assert.deepEqual(Object.fromEntries(catalog.kinds.map(kind=>[kind,searchShopOffers(catalog,{kind}).length])),{
    Article:24060,Marchandise:693,"Vaisseau ou véhicule":311,
  });
  assert(catalog.offers.every(x=>x.price>0 && x.shop.location && x.product.name));
});

test("recherche d'article insensible aux accents, par magasin exact et par catégorie",()=>{
  const results=searchShopOffers(catalog,{system:"Nyx",shop:"793",query:"argo òre"});
  assert(results.length>0);
  assert(results.every(x=>x.shop.id==="793" && x.shop.system==="Nyx" && x.product.name.toLowerCase().includes("argo ore")));
  assert(results.some(x=>x.price===21150 && x.product.category.includes("Container")));
  assert.equal(searchShopOffers(catalog,{system:"Stanton",shop:"793",query:"argo ore"}).length,0);
  assert.equal(searchShopOffers(catalog,{category:"pas une catégorie"}).length,0);
});

test("le filtre et le tri de fraîcheur utilisent la date du prix, pas du terminal",()=>{
  const result=searchShopOffers(catalog,{since:"2026-12-01",sort:"actualite"});
  assert(result.length>0 && result.length<catalog.offers.length);
  assert(result.every((x,i)=>x.updated>=Date.parse("2026-12-01")/1000 && (!i||x.updated<=result[i-1].updated)));
  assert(!searchShopOffers(catalog,{since:"2099-01-01"}).length);
});

test("la pagination reste bornée après un changement de filtres",()=>{
  assert.deepEqual(shopOfferPage([],999),{page:1,pages:1,start:0,end:0,rows:[]});
  assert.equal(shopOfferPage(catalog.offers,1).rows.length,24);
  const a=shopOfferPage(catalog.offers,99999);
  assert.equal(a.end,catalog.offers.length);
  assert(a.rows.length>0&&a.rows.length<24);
});

test("un lien marché préremplit le nom exact, sans accepter les doublons",()=>{
  assert.equal(verseShopQuery("#/marche?outil=magasins&q=Helix+II"),"Helix II");
  assert.equal(verseShopQuery("#/marche?outil=magasins&q=a&q=b"),"");
  assert.equal(verseShopQuery("#/marche?outil=magasins"),"");
  assert.equal(verseShopQuery("#/marche?q="+"a".repeat(200)).length,100);
});

test("un instantané obsolète ou un prix incorrect est refusé",()=>{
  assert.throws(()=>createShopCatalog({...data,schema:0}));
  assert.throws(()=>createShopCatalog({...data,offers:[[0,0,-1,0]]}));
  assert.throws(()=>createShopCatalog({...data,offers:[[10000,0,9,0]]}));
});
