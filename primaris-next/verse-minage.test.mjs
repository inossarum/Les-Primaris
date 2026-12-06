import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {findDeposits,findSignatures,findRefineries} from "./public/verse-minage.mjs";
import {verseMode,verseConsole} from "./public/verse-console.mjs";
const d=JSON.parse(readFileSync(new URL("./public/data/verse-minage-4.10.3.json",import.meta.url)));
test("l'instantané LIVE garde les 33 ressources, 228 lieux et 2513 associations filtrables",()=>{
 assert.equal(d.version,"4.10.3-LIVE.13165946");
 assert.equal(d.resources.length,33);assert.equal(d.sites.length,228);assert.equal(d.deposits.length,2513);
 const rows=findDeposits(d,{q:"Daymar Quantainium",system:"Stanton",method:"Vaisseau"});
 assert.equal(d.resources[rows[0][0]][1],"quantainium-raw");
 assert(rows.some(([r,l,m])=>d.resources[r][1]==="quantainium-raw"&&d.sites[l][0]==="Daymar"&&m==="Vaisseau"));
 assert.equal(findDeposits(d,{q:"Daymar Quantainium",system:"Pyro"}).length,0);
 assert(findDeposits(d,{q:"Daymar",method:"À pied"}).some(([r])=>d.resources[r][1]==="hadanite"));
});
test("la recherche exacte de RS est indicative, valide le format et exclut les données nulles",()=>{
 assert.equal(findSignatures(d,"<svg>").length,0);assert.equal(findSignatures(d,"").length,0);assert.equal(findSignatures(d,"0").length,0);
 const match=findSignatures(d,"4\u202f000");
 assert(match.length>1);assert(match.every(x=>x[2]===4000));
 assert(!findSignatures(d,"4 000",{method:"Véhicule terrestre"}).some(x=>x[1]==="agricium-ore"));
});
test("la vue UEX conserve les bonus négatifs et n'invente aucune méthode",()=>{
 assert.equal(d.refineries.length,215);assert.equal(d.methods.length,9);
 assert(d.refineries.some(r=>r[3]<0));
 assert(findRefineries(d,"Tungsten").every((r,i,rows)=>i===0||rows[i-1][3]>=r[3]));
 assert.equal(findRefineries(d,"minerai-inconnu").length,0);
});
test("accès directs bornés et texte de source",()=>{
 assert.equal(verseMode("#/marche"),"magasins");
 assert.equal(verseMode("#/marche?outil=scanner&outil=magasins"),"magasins");
 assert.equal(verseMode("#/marche?outil=raffinage"),"raffinage");
 assert(!verseConsole("minage").includes("scminer.rocks"));
});
