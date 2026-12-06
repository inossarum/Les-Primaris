import test from 'node:test';
import assert from 'node:assert/strict';
import * as guide from './public/recruitment-guide.mjs';
import {sharedScenario} from './public/brief-share.mjs';

const career=(department,way)=>`#/carrieres?secteur=Civil&departement=${department}&voie=${way}`;

test('PRIM-NAV-05B: invalid or incompatible context offers no contextual fleet action',()=>{
 assert.equal(typeof guide.recruitmentFleetAction,'function');
 const bad=[
  '#/carrieres?secteur=Civil&departement=tradingDepartment',
  career('tradingDepartment','__proto__'),
  career('tradingDepartment','transport')+'&voie=exploration',
  career('tradingDepartment','exploration'),
  career('tradingDepartment','transport')+'&departement=industryDepartment',
  career('tradingDepartment','transport')+'&secteur=Militaire',
  career('tradingDepartment','transport')+'&branche=exercitus',
  '#/carrieres?secteur=Militaire&voie=transport',
  '#/carrieres?voie=decouvrir',
  '#/flottes?voie=transport',
  'https://other.invalid/#/carrieres?voie=transport'
 ];
 for(const hash of bad) assert.equal(guide.recruitmentFleetAction(hash),null,hash);
});

test('PRIM-NAV-05B: the three actual scenarios form a closed recruitment path',()=>{
 for(const [way,department,ship,name] of [
  ['transport','tradingDepartment','cutlass','Cutlass Black'],
  ['exploration','explorationDepartment','carrack','Carrack'],
  ['industrie','industryDepartment','prospector','Prospector']
 ]){
  const start=career(department,way);
  const link=guide.recruitmentFleetAction(start);
  assert.deepEqual(link,{href:`#/flottes?vaisseau=${ship}&voie=${way}`,label:`Voir la fiche du ${name}`});
  assert.equal(guide.linkedRecruitmentChoice(link.href),way);
  const route=guide.recruitmentRouteLinks(way);
  assert.equal(route.career,start);
  assert.equal(route.fleet,link.href);
  assert.equal(route.brief,`#/briefing?sortie=${ship}`);
  assert.equal(guide.recruitmentPathForBrief(sharedScenario(route.brief)),way);
  assert.equal(guide.recruitmentChoiceHash('civil',way),`#/recrutement?voie=${way}`);
  assert.equal(guide.routeChoice(guide.recruitmentChoiceHash('civil',way)),way);
 }
});

test('PRIM-NAV-05B: unknown scenario and private fields cannot fabricate a route',()=>{
 assert.equal(sharedScenario('#/briefing?sortie=cutlass&sortie=prospector'),'');
 assert.equal(sharedScenario('#/briefing?sortie=__proto__'),'');
 assert.equal(guide.recruitmentPathForBrief('unknown'),'decouvrir');
 assert.equal(guide.recruitmentRouteLinks('decouvrir').brief,null);
 assert.equal(guide.recruitmentChoiceHash('civil',{pseudo:'secret'}),'#/recrutement');
});
