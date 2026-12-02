import test from "node:test";
import assert from "node:assert/strict";
import {meshToGlb} from "./fankit-convert.mjs";
import {readMesh,simplifyMesh,silhouetteIoU} from "./fankit-lod.mjs";
const vertices=new Float32Array([0,0,0,1,0,0,1,1,0,0,1,0]),indices=new Uint32Array([0,1,2,0,2,3]);
test("extract exact triangle geometry from known GLB",()=>{const m=readMesh(meshToGlb({vertices,indices}).buffer);assert.deepEqual([...m.vertices],[...vertices]);assert.deepEqual([...m.indices],[...indices]);});
test("silhouette comparison detects missing half of square",()=>{const full={vertices,indices},half={vertices,indices:new Uint32Array([0,1,2])};assert.equal(silhouetteIoU(full,full,[0,1]),1);assert.ok(silhouetteIoU(full,half,[0,1])<.6);});
test("simplification rejects invalid index and invalid budget",async()=>{await assert.rejects(()=>simplifyMesh({vertices,indices:new Uint32Array([0,1,99])},1));await assert.rejects(()=>simplifyMesh({vertices,indices},0));});
test("planar grid reduces triangles and preserves extent",async()=>{const v=[],i=[];for(let y=0;y<21;y++)for(let x=0;x<21;x++)v.push(x,y,0);for(let y=0;y<20;y++)for(let x=0;x<20;x++){const a=y*21+x;i.push(a,a+1,a+22,a,a+22,a+21);}const m={vertices:Float32Array.from(v),indices:Uint32Array.from(i)};const lod=await simplifyMesh(m,80);assert.ok(lod.indices.length<=240);assert.ok(lod.vertices.length<m.vertices.length);assert.ok(silhouetteIoU(m,lod,[0,1])>.98);});
