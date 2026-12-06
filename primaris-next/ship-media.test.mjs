import test from "node:test";
import assert from "node:assert/strict";
import {SHIP_MEDIA as media,safeImage,renderMedia} from "./public/ship-media.mjs";
test("Carrack image source",()=>assert.ok((()=>safeImage("anvl-carrack")===media["anvl-carrack"])()));
test("unknown model returns no remote image",()=>assert.ok((()=>safeImage("missing")===null)()));
test("prototype key not resolved",()=>assert.ok((()=>safeImage("__proto__")===null)()));
test("card requests lazy 500px image",()=>assert.ok((()=>renderMedia({slug:"anvl-carrack",name:"Carrack"}).includes('loading="lazy"')&&renderMedia({slug:"anvl-carrack",name:"Carrack"}).includes(media["anvl-carrack"]))()));
test("alt text escaped",()=>assert.ok((()=>renderMedia({slug:"anvl-carrack",name:'A"<test>'}).includes('A&quot;&lt;test&gt;'))()));
test("missing image explicit fallback",()=>assert.ok((()=>renderMedia({slug:"missing",name:"Unknown"}).includes("Visuel indisponible")&&!renderMedia({slug:"missing",name:"Unknown"}).includes("<img"))()));
test("external images no referrer",()=>assert.ok((()=>renderMedia({slug:"anvl-carrack",name:"Carrack"}).includes('referrerpolicy="no-referrer"'))()));
test("detail image eager",()=>assert.ok((()=>renderMedia({slug:"anvl-carrack",name:"Carrack"},true).includes('loading="eager"'))()));
test("FleetYards color views stay bound to the exact catalog variant",()=>{
 assert.notEqual(safeImage("drak-cutlass-black"),safeImage("drak-cutlass-red"));
 assert.match(safeImage("drak-cutlass-red"),/flight_angled_colored\.webp\/$/);
 assert.match(safeImage("orig-400i"),/flight_angled_colored\.webp\/$/);
 assert.match(safeImage("drak-kraken-privateer"),/angled-v2-fleetchart-[a-f0-9-]+\.png\/$/);
 assert.match(safeImage("misc-hull-e"),/flight_angled\.webp\/$/);
 assert.equal(Object.keys(media).length,251);
 for(const url of Object.values(media)){
  assert.match(new URL(url).origin,/^https:\/\/(?:api\.)?fleetyards\.net$/);
 }
});
