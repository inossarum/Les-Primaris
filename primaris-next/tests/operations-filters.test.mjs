import {test} from 'node:test';
import assert from 'node:assert/strict';
import {operationRows,renderOperations} from '../public/operations-client.mjs';
const m=(title,status,startsAt,extra={})=>({title,status,startsAt,sector:"Civil",kind:"Test",location:"Lieu fictif",description:"Exemple de recette",capacity:4,participants:1,joined:false,...extra});
const get=(now)=>({canManage:true,truncated:true,items:[m("Passée","open",now-30),m("Close","closed",now+30),m("Pleine","open",now+30,{participants:4}),m("Déjà inscrit","open",now+30,{joined:true}),m("Libre","open",now+30)]});
test("date et disponibilité sont combinables sans réindexer les opérations",()=>{
 const now=1500,x=get(now);
 assert.deepEqual(operationRows(x,{slots:"joinable",status:"open",period:"future"},now).map(r=>r.i),[4]);
 assert.deepEqual(operationRows(x,{period:"past"},now).map(r=>r.i),[0]);
 assert.deepEqual(operationRows(x,{slots:"joinable",status:"closed"},now),[]);
 assert.equal(operationRows(x,{slots:"__proto__"},now).length,5);
});
test("le registre explique sa limite et cible l’index original",()=>{
 const x=get(Math.floor(Date.now()/1000));
 const s=renderOperations(x,{slots:"joinable"});
 assert.match(s,/100 opérations/);
 assert.match(s,/exemples et brouillons locaux/);
 assert.match(s,/data-op="join" data-op-index="4"/);
 assert.match(s,/data-op-results-count>1 \/ 5/);
 assert.doesNotMatch(s,/<h3>Pleine/);
 assert.match(renderOperations(x,{slots:"joinable",status:"closed"}),/ne correspond à ces filtres/);
});
