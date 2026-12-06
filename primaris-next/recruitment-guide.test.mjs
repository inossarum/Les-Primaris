import test from "node:test";
import assert from "node:assert/strict";
import {applicationDraft,linkedRecruitmentChoice,recruitmentPathForBrief,recruitmentRouteLinks,routeChoice} from "./public/recruitment-guide.mjs";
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

test("les quatre destinations existent, et chaque parcours ouvre le bon métier, vaisseau et brief",()=>{
 const examples=[["exploration","explorationDepartment","carrack"],["transport","tradingDepartment","cutlass"],["industrie","industryDepartment","prospector"]];
 for(const [path,department,ship] of examples){
  const links=recruitmentRouteLinks(path);
  assert.equal(links.career,"#/carrieres?secteur=Civil&departement="+department+"&voie="+path);
  assert.equal(links.fleet,"#/flottes?vaisseau="+ship+"&voie="+path);
  assert.equal(links.brief,"#/briefing?sortie="+ship);
  assert.equal(recruitmentPathForBrief(ship),path);
  for(const [key,dest] of [["career","carrieres"],["fleet","flottes"],["operations","missions"],["community","communaute"]]){
   assert.equal(route(links[key]),dest);
   assert.equal(linkedRecruitmentChoice(links[key]),path);
  }
 }
 assert.equal(recruitmentRouteLinks("decouvrir").brief,null);
 assert.equal(recruitmentRouteLinks("decouvrir").fleet,"#/flottes?voie=decouvrir");
});
test("le retour de rubrique n’embarque qu’un identifiant de voie autorisé",()=>{
 for(const bad of ["#/accueil?voie=transport","#/flottes?voie=__proto__","#/missions?voie=transport&voie=industrie","#/communaute?voie=transport#ancre","https://example.invalid/#/missions?voie=transport"])assert.equal(linkedRecruitmentChoice(bad),null);
 assert.deepEqual(recruitmentRouteLinks({pseudo:"Ne doit pas quitter le brouillon"}),recruitmentRouteLinks("decouvrir"));
 assert.equal(recruitmentPathForBrief("unknown"),"decouvrir");
});

