import test from "node:test";
import assert from "node:assert/strict";
import {SHIP_CATALOG} from "./public/catalog.mjs";
import {texturedShipUrl,TEXTURED_CATALOG_COUNT} from "./public/ship-texture-viewer.mjs";
test("la couverture texturée correspond aux variantes exactes, pas aux familles",()=>{
 const catalog=SHIP_CATALOG;
 assert.equal(catalog.length,251);
 assert.equal(TEXTURED_CATALOG_COUNT,226);
 assert.equal(catalog.filter(x=>texturedShipUrl(x)).length,226);
 assert.equal(catalog.filter(x=>!x.ground&&texturedShipUrl(x)).length,198);
 assert.equal(catalog.filter(x=>!x.ground&&!texturedShipUrl(x)).length,19);
 for(const ship of catalog){
  const href=texturedShipUrl(ship);
  assert.equal(!!href,ship.status==="flight-ready",ship.slug);
  if(href){
   const u=new URL(href);
   assert.equal(u.origin,"https://fleetyards.net");
   assert.equal(u.pathname,`/ships/${ship.slug}/viewer/`);
   assert.equal(u.search,"?textured=1");
  }
 }
});
test("pas de lien inconnu, fabriqué ou vers une autre variante",()=>{
 for(const slug of ["constructor","__proto__","orig-400i/../anvl-carrack","rsi-zeus-mk-ii-mr","misc-hull-e"]){
  assert.equal(texturedShipUrl({slug}),null,slug);
 }
 assert.equal(texturedShipUrl({slug:"drak-cutlass-black"}),"https://fleetyards.net/ships/drak-cutlass-black/viewer/?textured=1");
 assert.notEqual(texturedShipUrl({slug:"drak-cutlass-black"}),texturedShipUrl({slug:"drak-cutlass-red"}));
 assert.equal(texturedShipUrl(null),null);
});
