import test from "node:test";
import assert from "node:assert/strict";
import {legacyBranch,legacyContextHref,legacyLinks,legacyTarget,scopeLegacyLinks} from "../public/legacy-navigation.mjs";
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

test("Exercitus conserve son contexte en quittant l’atlas ou en ouvrant une carte de l’espace équipage",()=>{
 const cases=[
 ["#/encyclopedie?system=STANTON","#/encyclopedie?system=STANTON&branche=exercitus"],
 ["#/encyclopedie?mode=lore","#/encyclopedie?mode=lore&branche=exercitus"],
 ["#/flottes?vaisseau=carrack","#/flottes?vaisseau=carrack&branche=exercitus"],
 ["#/operations-membres","#/operations-membres?branche=exercitus"],
 ["#/canaux-membres","#/canaux-membres?branche=exercitus"],
 ["#/recrutement?voie=transport","#/recrutement?voie=transport&branche=exercitus"]
 ];
 for(const [link,expected] of cases){
  assert.equal(legacyBranch(route(link),link),"civil","le lien brut perd le contexte");
  assert.equal(legacyContextHref(link,"exercitus"),expected);
  assert.equal(legacyContextHref(expected,"exercitus"),expected,"pas de paramètre dupliqué");
  assert.equal(legacyBranch(route(expected),expected),"exercitus");
  assert.equal(legacyContextHref(link,"civil"),link);
 }
});
test("un changement de branche explicite, une ancre, une URL externe et une route inconnue ne sont pas réécrits",()=>{
 for(const link of ["#/accueil","#/tableau-civil","#/carrieres?secteur=Civil","#/carrieres?secteur=Militaire","#/contact?branche=civil","#/contact?%62ranche=civil","#/administration","#/inconnue","#legal","https://robertsspaceindustries.com/orgs/EMGP","#/flottes?x=y#near"]){
  assert.equal(legacyContextHref(link,"exercitus"),link);
 }
});
test("seuls les liens internes de la zone ciblée sont réécrits",()=>{
 const hrefs=["#/contact","#/accueil","#/missions?voie=transport"];
 const nodes=hrefs.map((_,i)=>({getAttribute:()=>hrefs[i],setAttribute:(_,next)=>hrefs[i]=next}));
 scopeLegacyLinks({querySelectorAll(selector){assert.equal(selector,'a[href^="#/"]');return nodes;}},"exercitus");
 assert.deepEqual(hrefs,["#/contact?branche=exercitus","#/accueil","#/missions?voie=transport&branche=exercitus"]);
});


test("la barre principale garde cinq destinations, et l'équipage reste distinct",async()=>{
 const {primaryNavigation}=await import("../public/legacy-navigation.mjs");
 const a=primaryNavigation("accueil","#/accueil");
 assert.deepEqual(a.links.map(x=>x.label),["Accueil","Carrières","Flotte","Opérations","Rejoindre"]);
 assert.equal(a.links[0].current,"page");
 assert.equal(a.account.href,"#/equipage");
 const b=primaryNavigation("briefing","#/briefing?branche=exercitus&division=infanterie");
 assert.equal(b.links.find(x=>x.id==="operations").current,"location");
 assert.match(b.account.href,/division=infanterie$/);
 const c=primaryNavigation("canaux-membres","#/canaux-membres",{zone:"crew"});
 assert.equal(c.account.current,"location");assert.ok(c.links.every(x=>!x.current));
});
