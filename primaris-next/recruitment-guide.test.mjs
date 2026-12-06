import test from "node:test";
import assert from "node:assert/strict";
import {applicationDraft,routeChoice} from "./public/recruitment-guide.mjs";
import {route} from "./public/model-core.mjs";
test("la candidature possède sa propre route et accepte seulement les voies prévues",()=>{
 assert.equal(route("#/recrutement?voie=transport"),"recrutement");
 assert.equal(routeChoice("#/recrutement?voie=transport"),"transport");
 assert.equal(routeChoice("#/recrutement?voie=industrie"),"industrie");
 for(const bad of ["#/accueil?voie=transport","#/recrutement?voie=__proto__","#/recrutement?voie=transport&voie=industrie"])assert.equal(routeChoice(bad),"decouvrir");
});
test("le brouillon peut être utilisé sans pseudo ni motivation et reflète le rôle choisi",()=>{
 const plain=applicationDraft({path:"transport"});
 assert.match(plain,/convois/);
 assert.doesNotMatch(plain,/indicatif|Ce qui me motive/);
 assert.match(applicationDraft({path:"industrie",pseudo:"Balise",reason:"J’aime les sorties en groupe"}),/Balise\.[\s\S]*gisement[\s\S]*sorties en groupe/);
});
test("les ajouts sont bornés et les retours saisis ne créent pas de nouvelles lignes",()=>{
 const plain=applicationDraft({path:"unknown",pseudo:"A\nB",reason:"ț".repeat(300)});
 assert.match(plain,/indicatif RSI : A B/);
 assert.match(plain,/pas encore choisi/);
 assert.equal(plain.match(/ț/g).length,280);
});
