import test from "node:test";
import assert from "node:assert/strict";
import {legacyBranch,legacyLinks,legacyTarget} from "../public/legacy-navigation.mjs";
import {route,routeCategory} from "../public/model-core.mjs";
test("la navigation originale change par branche sans toucher aux permissions",()=>{
 assert.equal(legacyBranch("exercitus","#/exercitus"),"exercitus");
 assert.equal(legacyBranch("accueil","#/accueil?branche=exercitus"),"civil");
 assert.equal(legacyBranch("carrieres","#/carrieres?secteur=Civil&branche=exercitus"),"civil");
 assert.equal(legacyBranch("carrieres","#/carrieres?secteur=Militaire"),"exercitus");
 assert.equal(legacyBranch("contact","#/contact?branche=exercitus"),"exercitus");
 assert.deepEqual(legacyLinks("civil").map(x=>x[2]),["Départements civils","Accueil","Encyclopédie","Contact","Compte"]);
 assert.deepEqual(legacyLinks("exercitus").map(x=>x[2]),["Menu militaire","Accueil","Encyclopédie","Contact","Compte"]);
});
test("anciens liens allowlistés et destinations garanties, sans ouverture des pages non rachetées",()=>{
 assert.equal(route(legacyTarget("/militaryHome")),"exercitus");
 assert.equal(route(legacyTarget("/civilianBulletinBoard")),"tableau-civil");
 assert.equal(routeCategory(legacyTarget("/militaryCareers")),"Militaire");
 assert.equal(legacyTarget("/userHangar"),"#/hangar");
 for(const bad of ["//evil.test","/militaryPatents","/militaryOutfits","/battlefield","/__proto__"])assert.equal(legacyTarget(bad),"");
});
