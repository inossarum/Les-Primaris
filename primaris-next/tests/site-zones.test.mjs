import test from "node:test";
import assert from "node:assert/strict";
import {NAV,route} from "../public/model-core.mjs";
import {zones,routeZone,navigationFor} from "../public/site-zones.mjs";
import {memberSurface} from "../public/member-surfaces.mjs";
const ids=routes=>routes.flatMap(x=>x.links.map(y=>y[0]));
test("chaque route a un seul espace ; les anciennes portes publiques sont stables",()=>{
 const declared=Object.values(zones).flatMap(x=>x.routes);
 assert.equal(new Set(declared).size,declared.length);
 assert.deepEqual([...declared].sort(),NAV.map(row=>row[0]).sort());
 for(const key of ["missions","communaute","recrutement"])assert.equal(routeZone(route("#/"+key)),"public");
 for(const key of ["operations-membres","canaux-membres","equipage"])assert.equal(routeZone(route("#/"+key)),"crew");
});
test("la vitrine ne monte ni données membres ni commandes d’administration",()=>{
 const visible=ids(navigationFor("accueil",NAV));
 assert.ok(visible.includes("equipage")&&!visible.includes("administration")&&!visible.includes("canaux-membres"));
 assert.equal(memberSurface("communaute"),null);
 assert.equal(memberSurface("missions"),null);
 assert.ok(memberSurface("canaux-membres"));
 assert.ok(memberSurface("operations-membres"));
 assert.deepEqual(ids(navigationFor("administration",NAV)),["administration","equipage"]);
 assert.equal(memberSurface("__proto__"),null);
});
test("l’ancien lien d’équipage ouvre toujours le Briefing, pas la page d’accueil",()=>{
 assert.equal(route("#/accueil"),"accueil");
 assert.equal(route("#/accueil?sortie=cutlass"),"briefing");
 assert.equal(route("#/briefing?sortie=prospector"),"briefing");
 assert.equal(route("#/accueil?sortie=cutlass&sortie=prospector"),"accueil");
});
