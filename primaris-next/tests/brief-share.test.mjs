import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sharedScenario,scenarioLink,formatCrewBrief} from '../public/brief-share.mjs';
test('only allowlisted scenarios are opened',()=>{
 for (const id of ['carrack','cutlass','prospector']) for (const route of ['accueil','briefing']) assert.equal(sharedScenario('#/'+route+'?sortie='+id),id);
 for (const bad of ['#/carrieres?sortie=cutlass','#/accueil?sortie=__proto__','#/accueil?sortie=cutlass&sortie=prospector','#/accueil?sortie=toString','#/accueil?sortie=','#/accueil']) assert.equal(sharedScenario(bad),'');
});
test('shared URL does not leak query, authentication, or local state and cannot switch origin',()=>{
 assert.equal(scenarioLink('https://x.example/site/?marker=private#/accueil?done=111','prospector'),'https://x.example/site/#/briefing?sortie=prospector');
 assert.equal(new URL(scenarioLink('https://x.example//outside.example/','carrack')).origin,'https://x.example');
 assert.equal(scenarioLink('file:///tmp/site.html','carrack'),'');
 assert.equal(scenarioLink('https://site.test','uncatalogued'),'');
});
test('brief formats only public scenario data',()=>{
 const s={title:'Route',kind:'Transport',name:'Cutlass Black',description:'Détails',steps:['Préparer'],notes:'PRIVATE_MEMO',checks:[true],status:'PRIVATE_STATUS'};
 const result=formatCrewBrief(s,'https://site.test/#/accueil?sortie=cutlass');
 assert.match(result,/Cutlass Black/);
 assert.match(result,/1\. Préparer/);
 assert.doesNotMatch(result,/PRIVATE|true|\[x\]/);
});
