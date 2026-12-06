import test from "node:test";
import assert from "node:assert/strict";
import {fleetSurface} from "./public/fleet-surface.mjs";

test("le catalogue civil ordinaire n’affiche ni registre ni contrôles d’inventaire",()=>{
 for(const hash of ["#/flottes","#/flottes?branche=civil","#/flottes?vaisseau=cutlass&voie=transport","#/flottes?depuis=hangar&depuis=operation"]){
  assert.deepEqual(fleetSurface(hash),{showRegister:false,showSelection:false,fromHangar:false});
 }
});

test("l’équipage peut toujours ouvrir la sélection depuis le hangar",()=>{
 assert.deepEqual(fleetSurface("#/flottes?depuis=hangar"),{showRegister:false,showSelection:true,fromHangar:true});
});

test("le registre et la sélection de l’Exercitus restent visibles",()=>{
 assert.deepEqual(fleetSurface("#/flottes?branche=exercitus&division=aerospatiale"),{showRegister:true,showSelection:true,fromHangar:false});
});
