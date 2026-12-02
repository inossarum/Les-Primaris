import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {decodeCtmGeometry,decodeAuthorizedCtm} from "./convert-holoviewer.mjs";
const sha=b=>createHash("sha256").update(b).digest("hex");
function rawCtm(vc,tc){
 const b=Buffer.alloc(44+vc*12+tc*12);
 b.write("OCTM",0);b.writeUInt32LE(5,4);b.write("RAW",8);b.writeUInt32LE(vc,12);b.writeUInt32LE(tc,16);b.write("INDX",36);
 for(let i=40;i<40+tc*12;i+=12){b.writeUInt32LE(1,i+4);b.writeUInt32LE(2,i+8);}
 const p=40+tc*12;b.write("VERT",p);b.writeFloatLE(1,p+16);b.writeFloatLE(1,p+32);return b;
}
test("explicit heavy offline profile admits bounded triangle count without altering default paths",async()=>{
 const b=rawCtm(3,1600000),h=sha(b);
 await assert.rejects(()=>decodeAuthorizedCtm(b,h),/Invalid CTM header/);
 await assert.rejects(()=>decodeCtmGeometry(b,h,{offlineLod:true}),/Invalid CTM header/);
 const m=await decodeCtmGeometry(b,h,{offlineLod:"heavy"});
 assert.equal(m.indices.length,4800000);assert.deepEqual([...m.indices.slice(-3)],[0,1,2]);assert.equal(m.vertices.length,9);
});
test("heavy profile admits bounded vertex count only in explicit offline mode",async()=>{
 const b=rawCtm(1050000,1),h=sha(b);
 await assert.rejects(()=>decodeCtmGeometry(b,h,{offlineLod:true}),/Invalid CTM header/);
 const m=await decodeCtmGeometry(b,h,{offlineLod:"heavy"});
 assert.equal(m.vertices.length,3150000);assert.deepEqual([...m.indices],[0,1,2]);
});
test("heavy profile refuses excess vertices, triangles, allocation and wrong hash",async()=>{
 for(const [vc,tc,uv,attr,flags] of [[1100001,1,0,0,0],[3,2100001,0,0,0],[1100000,2100000,2,2,1]]){
  const b=rawCtm(3,1);b.writeUInt32LE(vc,12);b.writeUInt32LE(tc,16);b.writeUInt32LE(uv,20);b.writeUInt32LE(attr,24);b.writeUInt32LE(flags,28);
  await assert.rejects(()=>decodeCtmGeometry(b,sha(b),{offlineLod:"heavy"}),/Invalid CTM header/);
 }
 await assert.rejects(()=>decodeCtmGeometry(rawCtm(3,1),"0".repeat(64),{offlineLod:"heavy"}),/SHA256/);
});
