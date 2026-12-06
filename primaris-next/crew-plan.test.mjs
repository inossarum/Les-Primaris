import test from "node:test";
import assert from "node:assert/strict";
import {CREW_PLAN_KEY,crewPlanDraft,crewPlanBrief,readCrewPlans,crewPlanReadiness} from "./public/crew-plan.mjs";
test("pas de rôle arbitraire et aucun faux renseignement ajouté au brouillon",()=>{
 assert.equal(crewPlanDraft("__proto__",{}),null);
 assert.deepEqual(crewPlanDraft("carrack"),{place:"",time:"",gear:"",assigned:["","",""]});
});
test("champs bornés, pas de contrôles, aucune fuite de champ non autorisé dans le texte",()=>{
 const data={place:" Hall\nNord ",time:3,gear:"Balise\r\nTrousse",assigned:["A".repeat(90),"B\x01",null,"ignoré"],secret:"non-exporté"};
 const d=crewPlanDraft("cutlass",data);
 assert.deepEqual(d,{place:"Hall Nord",time:"",gear:"Balise\nTrousse",assigned:["A".repeat(48),"B",""]});
 const brief=crewPlanBrief("cutlass",data);assert.doesNotMatch(brief,/non-exporté/);assert.match(brief,/ni opération publiée, ni inscription/);
});
test("les brouillons enregistrés restent séparés entre scénarios et les données inutilisables sont ignorées",()=>{
 const result=readCrewPlans({getItem:key=>{assert.equal(key,CREW_PLAN_KEY);return JSON.stringify({carrack:{place:"A"},cutlass:{place:"B"},autre:{place:"C"}});}});
 assert.deepEqual(Object.keys(result),["carrack","cutlass"]);assert.equal(result.carrack.place,"A");assert.equal(result.cutlass.place,"B");
 assert.deepEqual(readCrewPlans({getItem(){throw Error("bloqué");}}),{});
});
test("la progression indique les champs manquants sans exposer les indicatifs",()=>{
 const r=crewPlanReadiness("cutlass",{assigned:["Alpha"," ","Beta"],time:"21 h UTC",gear:"\n\r\n"});
 assert.deepEqual(r,{filled:3,total:6,missing:["poste : Manutention","rendez-vous","matériel"]});
 assert.doesNotMatch(JSON.stringify(r),/Alpha|Beta/);
 assert.equal(crewPlanReadiness("alien",{}),null);
});

test("le plan copié masque les indicatifs sauf choix explicite, sans changer l’attribution",()=>{
 const data={assigned:["INDICATIF_ALPHA","","INDICATIF_BETA"],place:"À la rampe",time:"20 h UTC"};
 const standard=crewPlanBrief("cutlass",data);
 assert.doesNotMatch(standard,/INDICATIF_/);
 assert.match(standard,/Pilote : attribué \(indicatif masqué\)/);
 assert.match(standard,/Manutention : à pourvoir/);
 assert.match(standard,/À la rampe/);
 assert.match(crewPlanBrief("cutlass",data,{includeCallsigns:true}),/Pilote : INDICATIF_ALPHA/);
 assert.doesNotMatch(crewPlanBrief("cutlass",data,{includeCallsigns:"true"}),/INDICATIF_/);
 assert.equal(crewPlanDraft("cutlass",data).assigned[0],"INDICATIF_ALPHA");
});
