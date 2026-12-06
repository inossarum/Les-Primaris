import test from "node:test";
import assert from "node:assert/strict";
import {operationBranch} from "../public/operation-zones.mjs";
import {memberSurface} from "../public/member-surfaces.mjs";
test("la branche choisie limite le registre sans modifier les rôles",()=>{
 assert.equal(operationBranch("#/operations-membres?branche=civil").sector,"Civil");
 assert.equal(operationBranch("#/operations-membres?branche=exercitus").sector,"Militaire");
 assert.equal(memberSurface("operations-membres","#/operations-membres?branche=exercitus").title,"Opérations de l’Exercitus");
 for(const bad of ["#/operations-membres","#/operations-membres?branche=__proto__","#/operations-membres?branche=civil&branche=exercitus"])assert.equal(operationBranch(bad),null);
 assert.equal(memberSurface("communaute", "#/communaute?branche=exercitus"),null);
});
