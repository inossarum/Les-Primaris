import test from "node:test";
import assert from "node:assert/strict";
import {activityExamples,civilActivityAllowed,safeAtlasMode,militaryBriefing,militaryRecruitment} from "./public/activity-branches.mjs";
import {MISSIONS,route} from "./public/model-core.mjs";
import {atlasNav} from "./public/atlas-nav.mjs";
test("exemples publics distincts, mêmes IDs et sections privées indépendantes",()=>{
 assert.deepEqual(activityExamples(MISSIONS,"missions","#/missions").map(x=>x.id),["m1","m3"]);
 assert.deepEqual(activityExamples(MISSIONS,"missions","#/missions?branche=exercitus").map(x=>x.id),["m2","m4"]);
});
test("market routes directes et atlas économique civil",()=>{
 assert(!civilActivityAllowed("marche","#/marche?outil=magasins&branche=exercitus"));
 assert(civilActivityAllowed("marche","#/marche?outil=magasins&branche=civil"));
 assert.equal(safeAtlasMode({mode:"trade"},"encyclopedie","#/encyclopedie?mode=trade&branche=exercitus").mode,"map");
 assert.equal(safeAtlasMode({mode:"trade"},"encyclopedie","#/encyclopedie?mode=trade").mode,"trade");
 assert(!/mode=(trade|resources|shops)/.test(atlasNav({economy:false})));
});
test("l’Exercitus ne monte pas de scénario, métier ou commerce civil",()=>{
 for(const markup of [militaryBriefing("infanterie"),militaryRecruitment("infanterie")]){
  assert(/division=infanterie/.test(markup));
  assert(!/\b(?:prospector|transport|commerce|industrie|tradingDepartment)\b/i.test(markup));
 }
 assert.equal(route("#/connexion"),"connexion");
});
