import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import {projectAvailability,generate} from "./generate-ship-3d-availability.mjs";
import {SHIP_3D_EVIDENCE,describeShip3dAvailability} from "./public/ship-3d-availability.mjs";
function check(condition,label){if(!condition)throw Error(label);}
function suite(project,describe,registry,inventory){
 const results=[];const test=(name,fn)=>{try{fn();results.push({name,pass:true});}catch(e){results.push({name,pass:false,error:e.message});}};
 const mustReject=fn=>{let rejected=false;try{fn();}catch{rejected=true;}check(rejected,"Expected rejection");};
 const copy=()=>JSON.parse(JSON.stringify(registry));
 test("251 catalog IDs, exact status counts and Fankit not admitted",()=>{const p=project(registry,inventory);check(Object.keys(p).length===251,"count");const counts=Object.values(p).reduce((a,x)=>(a[x]=(a[x]||0)+1,a),{});for(const [k,n] of Object.entries({f:14,q:181,s:15,p:21,l:6,m:13,r:1}))check(counts[k]===n,"count "+k);check(p["fy-aegs-sabre"]==="f","Fankit");check(p["fy-orig-100i"]==="q","qualified");});
 test("shared references remain distinct from exact geometry",()=>{const p=project(registry,inventory);check(p["fy-rsi-aurora-mk-i-es"]==="s","shared");check(describe("fy-rsi-aurora-mk-i-es",p).includes("non vérifiée"),"shared label");});
 test("missing source leads and unresolved proof are not availability",()=>{const p=project(registry,inventory);check(p["fy-mrai-pulse"]==="l","lead");check(p["fy-argo-atls-ikti-akuma"]==="m","missing");check(p["fy-anvl-f7a-hornet-mk-i"]==="p","proof gap");check(p["fy-misc-starfarer-gemini"]==="r","rejection");});
 test("unknown and inherited IDs fail closed",()=>{const p=project(registry,inventory);for(const id of ["constructor","toString","__proto__","unknown",null,42])check(describe(id,p)==="État de qualification inconnu. Aucun modèle intégré à cette version.","unknown");});
 test("rejects release authorization in evidence registry",()=>{const r=copy();r.rows[0].releaseAuthorized=true;mustReject(()=>project(r,inventory));});
 test("rejects duplicate, missing and unknown identities",()=>{for(const edit of [r=>r.rows.pop(),r=>r.rows[1]={...r.rows[0]},r=>r.rows[0].id="unknown"]){const r=copy();edit(r);mustReject(()=>project(r,inventory));}});
 test("rejects invalid status, rights and contradictory source lead",()=>{for(const edit of [r=>r.rows[0].status="READY",r=>r.rows.find(x=>x.status==="PUBLISHED_LOCAL_QUALIFICATION").rights="APPROVED",r=>r.sourceRecovery.rows[0].releaseAuthorized=true,r=>r.sourceRecovery.rows[0].id=r.rows.find(x=>x.status==="PUBLISHED_LOCAL_QUALIFICATION").id]){const r=copy();edit(r);mustReject(()=>project(r,inventory));}});
 test("projection contains only IDs and status codes, no paths hashes or permission",()=>{const p=project(registry,inventory);check(Object.values(p).every(x=>typeof x==="string"&&/^[fqsplmr]$/.test(x)),"projection");const s=JSON.stringify(p);check(!/https?:|\.glb|releaseAuthorized|geometrySha256/.test(s),"private field");});
 return results;
}
const registry=JSON.parse(await fs.readFile(new URL("./HOLOVIEWER-PUBLISHED-EVIDENCE-REGISTRY.json",import.meta.url),"utf8"));
const inventory=JSON.parse(await fs.readFile(new URL("./HOLOVIEWER-INVENTORY.json",import.meta.url),"utf8")).rows;
for(const r of suite(projectAvailability,describeShip3dAvailability,registry,inventory))test(r.name,()=>assert.ok(r.pass,r.error));
test("shipped metadata is reproducible and never marks a model available",async()=>{assert.equal(await generate(),await fs.readFile(new URL("./public/ship-3d-availability.mjs",import.meta.url),"utf8"));assert.deepEqual({...SHIP_3D_EVIDENCE},{...projectAvailability(registry,inventory)});for(const id of Object.keys(SHIP_3D_EVIDENCE))assert.match(describeShip3dAvailability(id),/non intégré|Aucun modèle intégré/);});
