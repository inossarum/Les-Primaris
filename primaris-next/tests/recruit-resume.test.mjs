import {test} from "node:test";
import assert from "node:assert/strict";
import {forgetRecruitmentChoice,recruitmentChoiceHash,recruitmentMemoryBranch,rememberRecruitmentChoice,rememberedRecruitmentChoice,resumeRecruitmentChoice} from "../public/recruitment-guide.mjs";
const memory=()=>{
 const items=new Map();
 return {items,getItem:k=>items.get(k)??null,setItem:(k,v)=>items.set(k,v),removeItem:k=>items.delete(k)};
};
test("une voie mémorisée est retrouvée sans propager de pseudo ni de brouillon",()=>{
 const storage=memory();
 assert.equal(rememberRecruitmentChoice(storage,"civil","transport"),true);
 assert.equal(rememberRecruitmentChoice(storage,"civil",{path:"industrie",pseudo:"Boréal",reason:"texte"}),false);
 assert.deepEqual([...storage.items.values()],["transport"]);
 assert.equal(resumeRecruitmentChoice("#/recrutement",storage),"transport");
 assert.equal(resumeRecruitmentChoice("#/recrutement?voie=industrie",storage),"industrie");
 assert.equal(rememberedRecruitmentChoice(storage,"civil"),"transport");
});
test("la reprise et l’oubli ne mélangent pas les branches",()=>{
 const storage=memory();
 rememberRecruitmentChoice(storage,"civil","transport");
 rememberRecruitmentChoice(storage,"exercitus","exploration");
 assert.equal(resumeRecruitmentChoice("#/recrutement?branche=exercitus",storage),"exploration");
 assert.equal(recruitmentMemoryBranch("#/recrutement?branche=exercitus&branche=civil"),"civil");
 assert.equal(forgetRecruitmentChoice(storage,"exercitus"),true);
 assert.equal(resumeRecruitmentChoice("#/recrutement?branche=exercitus",storage),"decouvrir");
 assert.equal(resumeRecruitmentChoice("#/recrutement",storage),"transport");
});
test("un stockage indisponible et un identifiant non prévu restent sans effet",()=>{
 const denied={getItem(){throw Error();},setItem(){throw Error();},removeItem(){throw Error();}};
 assert.equal(resumeRecruitmentChoice("#/recrutement?voie=exploration",denied),"exploration");
 assert.equal(resumeRecruitmentChoice("#/recrutement?voie=__proto__",denied),"decouvrir");
 assert.equal(rememberRecruitmentChoice(denied,"civil","transport"),false);
 assert.equal(forgetRecruitmentChoice(denied,"civil"),false);
 assert.equal(recruitmentChoiceHash("exercitus",null),"#/recrutement?branche=exercitus");
 assert.equal(recruitmentChoiceHash("exercitus","industrie"),"#/recrutement?voie=industrie&branche=exercitus");
 assert.equal(recruitmentChoiceHash("civil","__proto__"),"#/recrutement");
});
