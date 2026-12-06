import assert from "node:assert/strict";
import {makeFixture} from "./comm-link-d1.mjs";
const {mf,call}=await makeFixture();
try{
 const now=Math.floor(Date.now()/1000);
 const op={title:"Transport fictif de recette",sector:"Civil",kind:"Transport",location:"Hall de fret",description:"Exemple de validation isolé",startsAt:now+3600,capacity:4};
 const root="/api/operations";
 assert.equal((await call("qa-b",root+"/create",op)).status,403);
 const created=await call("qa-c",root+"/create",op);assert.equal(created.status,201);
 const {id}=created.body;
 assert.equal((await call("qa-b",root+"/join",{id})).status,200);
 const slot={id,target:"qa-b",crew:"Équipage de recette",modelId:"cutlass",position:"cargo",seat:2,revision:0};
 assert.equal((await call("qa-b",root+"/assign",slot)).status,403);
 assert.equal((await call("qa-c",root+"/assign",slot)).status,200);
 const own=(await call("qa-b",root+"/my-crew",{id})).body.assignment;
 assert.deepEqual([own.crew,own.modelId,own.position,own.seat],["Équipage de recette","cutlass","cargo",2]);
 assert.equal((await call("qa-a",root+"/my-crew",{id})).body.assignment,null);
 assert.equal((await call("qa-d",root+"/my-crew",{id})).status,403);
 console.log("D1 local : organisateur → inscription fictive → affectation Cutlass → poste visible au seul membre concerné.");
}finally{await mf.dispose();}
