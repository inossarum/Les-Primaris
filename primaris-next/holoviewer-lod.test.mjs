import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {decodeAuthorizedCtm} from "./convert-holoviewer.mjs";
import {validateLocalGlb,MAX_GLB_BYTES} from "./public/ship-3d-policy.mjs";
import * as lod from "./holoviewer-lod.mjs";
const hash=b=>createHash("sha256").update(b).digest("hex");
function grid(w,h){
 const vc=w*h,tc=(w-1)*(h-1)*2,b=Buffer.alloc(44+vc*12+tc*12);
 b.write("OCTM",0);b.writeUInt32LE(5,4);b.write("RAW",8);b.writeUInt32LE(vc,12);b.writeUInt32LE(tc,16);b.write("INDX",36);
 let p=40;for(let y=0;y<h-1;y++)for(let x=0;x<w-1;x++){const a=y*w+x;for(const i of [a,a+1,a+w+1,a,a+w+1,a+w]){b.writeUInt32LE(i,p);p+=4;}}
 b.write("VERT",p);p+=4;for(let y=0;y<h;y++)for(let x=0;x<w;x++){b.writeFloatLE(x,p);b.writeFloatLE(y,p+4);p+=12;}
 return b;
}
test("offline LOD admits an oversized source while the original browser export remains rejected",async()=>{
 const b=grid(710,705),sha=hash(b);
 await assert.rejects(()=>decodeAuthorizedCtm(b,sha),/Budget géométrique dépassé/);
 const r=await lod.qualifyCtmLod(b,sha);
 const d=validateLocalGlb(r.buffer);
 assert.ok(r.buffer.byteLength<MAX_GLB_BYTES);
 assert.equal(r.sourceTriangles,998272);
 assert.ok(r.triangles<r.sourceTriangles*.8);
 assert.ok(r.silhouette.every(x=>x>=.97));
 assert.ok(r.boundsDrift<=.01);
 assert.deepEqual(d.accessors[0].max,[709,704,0]);
});
test("LOD never accepts a wrong source digest",async()=>{await assert.rejects(async()=>lod.qualifyCtmLod(grid(10,10),"0".repeat(64)),/SHA256/);});
test("LOD rejects malformed geometry even before decimation",async()=>{const b=grid(10,10);b.writeUInt32LE(100,40);await assert.rejects(async()=>lod.qualifyCtmLod(b,hash(b)),/index/i);});

test("offline LOD accepts a bounded 1077512-triangle source without relaxing strict export",async()=>{
 const b=grid(735,735),sha=hash(b);
 await assert.rejects(()=>decodeAuthorizedCtm(b,sha),/Invalid CTM header/);
 const r=await lod.qualifyCtmLod(b,sha);const d=validateLocalGlb(r.buffer);
 assert.equal(r.sourceTriangles,1077512);assert.ok(r.triangles<=60000);
 assert.deepEqual(d.accessors[0].max,[734,734,0]);assert.ok(r.silhouette.every(x=>x>=.97));
});
test("offline LOD rejects a source above 1500000 triangles before decoding",async()=>{
 const tc=1500001,b=Buffer.alloc(44+tc*12+36);
 b.write("OCTM",0);b.writeUInt32LE(5,4);b.write("RAW",8);b.writeUInt32LE(3,12);b.writeUInt32LE(tc,16);b.write("INDX",36);
 for(let i=0;i<tc;i++){b.writeUInt32LE(1,44+i*12);b.writeUInt32LE(2,48+i*12);}
 const p=40+tc*12;b.write("VERT",p);b.writeFloatLE(1,p+16);b.writeFloatLE(1,p+32);
 await assert.rejects(()=>lod.qualifyCtmLod(b,hash(b)),/Invalid CTM header/);
});
