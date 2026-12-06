import assert from "node:assert/strict";
import {makeFixture} from "./comm-link-d1.mjs";
const {mf,db,call}=await makeFixture();
try{
 const root="/api/operations",now=Math.floor(Date.now()/1000);
 const core={kind:"Sortie RP",location:"Hall de départ",description:"Exercice de recette fictif",startsAt:now+86400,capacity:4};
 const civil=await call("qa-c",root+"/create",{...core,sector:"Civil",title:"Transport fictif"});
 const ex=await call("qa-c",root+"/create",{...core,sector:"Militaire",title:"Navigation fictive Exercitus",startsAt:now+3600});
 assert.equal(civil.status,201);assert.equal(ex.status,201);
 const seed=db.prepare("INSERT INTO operations(id,title,sector,kind,location,description,starts_at,capacity,creator,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)");
 for(let start=0;start<105;start+=35){
  await db.batch(Array.from({length:35},(_,i)=>seed.bind("aa000000-0000-4000-8000-"+String(start+i).padStart(12,"0"),"Recette Exercitus "+(start+i),"Militaire",core.kind,core.location,core.description,now+60+start+i,8,"qa-c",now)));
 }
 const all=(await call("qa-a",root)).body;
 assert.equal(all.items.length,100);assert.ok(all.truncated);assert.ok(!all.items.some(x=>x.sector==="Civil"));
 const civ=(await call("qa-a",root+"/civil")).body;
 assert.deepEqual(civ.items.map(x=>x.id),[civil.body.id]);assert.equal(civ.canManage,false);assert.equal(civ.truncated,false);
 const army=(await call("qa-c",root+"/exercitus")).body;
 assert.equal(army.items.length,100);assert.ok(army.items.every(x=>x.sector==="Militaire"));assert.equal(army.canManage,true);assert.ok(army.truncated);
 assert.equal((await call(null,root+"/civil")).status,401);
 assert.equal((await call("qa-d",root+"/exercitus")).status,403);
 assert.equal((await call("qa-s",root+"/civil")).status,403);
 assert.equal((await call("qa-a",root+"/civil",{sector:"Militaire"})).status,405);
 assert.equal((await call("qa-a",root+"/inconnu")).status,404);
 await call("qa-a",root+"/join",{id:civil.body.id});
 assert.equal((await call("qa-a",root+"/civil")).body.items[0].joined,true);
 console.log("D1 local : filtres avant limite, données par branche, inscriptions et droits inchangés.");
}finally{await mf.dispose();}
