import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {decodeAuthorizedCtm} from "./convert-holoviewer.mjs";
import {validateLocalGlb} from "./public/ship-3d-policy.mjs";
function rawTriangle(){const b=Buffer.alloc(100);b.write("OCTM",0);b.writeUInt32LE(5,4);b.write("RAW",8);b.writeUInt32LE(3,12);b.writeUInt32LE(1,16);b.write("INDX",36);[0,1,2].forEach((x,i)=>b.writeUInt32LE(x,40+i*4));b.write("VERT",52);[0,0,0,1,0,0,0,1,0].forEach((x,i)=>b.writeFloatLE(x,56+i*4));return b.subarray(0,92);}
const hash=b=>createHash("sha256").update(b).digest("hex");
test("local RAW CTM converts with exact triangle and no remote resources",async()=>{const b=rawTriangle(),r=await decodeAuthorizedCtm(b,hash(b));const g=validateLocalGlb(r.buffer);assert.equal(r.vertices,3);assert.equal(r.triangles,1);assert.deepEqual(g.accessors[0].max,[1,1,0]);});
test("rejects incorrect source digest",async()=>{await assert.rejects(()=>decodeAuthorizedCtm(rawTriangle(),"a".repeat(64)),/SHA256/);});
test("rejects truncated or impossible header before decoding",async()=>{const b=rawTriangle();await assert.rejects(()=>decodeAuthorizedCtm(b.subarray(0,40),hash(b.subarray(0,40))));const c=Buffer.from(b);c.writeUInt32LE(10000001,12);await assert.rejects(()=>decodeAuthorizedCtm(c,hash(c)));});
test("rejects invalid decoded triangle index",async()=>{const b=rawTriangle();b.writeUInt32LE(3,48);await assert.rejects(()=>decodeAuthorizedCtm(b,hash(b)),/index/i);});
