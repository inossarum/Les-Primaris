import test from "node:test";
import assert from "node:assert/strict";
import {meshToGlb} from "./fankit-convert.mjs";
import {validateLocalGlb} from "./public/ship-3d-policy.mjs";
const positions=new Float32Array([0,0,0,1,0,0,0,1,0]),indices=new Uint32Array([0,1,2]),normals=new Float32Array([0,0,1,0,0,1,0,0,1]);
test("conversion preserves positions indices and normals in self contained GLB",()=>{const {buffer}=meshToGlb({vertices:positions,indices,normals});const doc=validateLocalGlb(buffer);assert.equal(doc.accessors[0].count,3);assert.deepEqual(doc.accessors[0].max,[1,1,0]);const base=28+new DataView(buffer).getUint32(12,true);const get=(i,Type)=>new Type(buffer,base+(doc.bufferViews[doc.accessors[i].bufferView].byteOffset||0),doc.accessors[i].count*(doc.accessors[i].type==="VEC3"?3:1));assert.deepEqual([...get(0,Float32Array)],[0,0,0,1,0,0,0,1,0]);const p=doc.meshes[0].primitives[0];assert.deepEqual([...get(p.indices,Uint32Array)],[0,1,2]);assert.deepEqual([...get(p.attributes.NORMAL,Float32Array)],[0,0,1,0,0,1,0,0,1]);});
test("reject nonfinite coordinates and invalid indices",()=>{assert.throws(()=>meshToGlb({vertices:new Float32Array([Infinity,0,0]),indices}));assert.throws(()=>meshToGlb({vertices:positions,indices:new Uint32Array([0,1,3])}));});
