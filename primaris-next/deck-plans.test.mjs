import test from "node:test";
import assert from "node:assert/strict";
import {deckPlanState,deckPlanHref,deckPlanSource,deckPlanShipLink,renderDeckPlans} from "./public/deck-plans.mjs";
test("reprend le pont exact d’Idris-P et conserve la variante lors du changement de pont",()=>{
 const target={available:true,deck:"3",variant:"P"};
 assert.deepEqual(deckPlanState(deckPlanHref()),target);
 assert.deepEqual(deckPlanState("#/flottes?plan=idris&deck=3&variant=M&branche=exercitus"),{...target,variant:"M"});
 assert.equal(deckPlanSource("3","P"),"https://maps.adi.sc/?ship=idris&deck=3&variant=P");
 assert.equal(deckPlanShipLink("fy-aegs-idris-m"),"#/flottes?plan=idris&deck=3&variant=M");
 assert.equal(deckPlanShipLink("fy-aegs-idris-p"),deckPlanHref());
 assert.equal(deckPlanShipLink("cutlass"),null);
 assert.match(renderDeckPlans(target),/03 · Pont principal/);
 assert.equal((renderDeckPlans(target).match(/aria-current="true"/g)||[]).length,2);
});
test("aucun lien arbitraire, faux plan ou mauvaise variante",()=>{
 assert.equal(deckPlanState("#/flottes?vaisseau=cutlass"),null);
 for(const q of ["plan=unknown","plan=idris&deck=6","plan=idris&variant=other","plan=idris&deck=3&deck=2","plan=idris&variant=<img>","plan=idris&plan=idris"]){
  const state=deckPlanState("#/flottes?"+q);
  assert.deepEqual(state,{available:false});
  assert.doesNotMatch(renderDeckPlans(state),/data-external-deck-plan|iframe/);
 }
 assert.equal(deckPlanSource("3","<img>"),null);
});
