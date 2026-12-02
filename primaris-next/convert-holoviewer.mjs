// Local qualification only: a verified digest is integrity evidence, not a copyright license.
import fs from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";
import crypto from "node:crypto";
import {pathToFileURL} from "node:url";
import {meshToGlb} from "./fankit-convert.mjs";
import {validateLocalGlb,MAX_GLB_BYTES} from "./public/ship-3d-policy.mjs";
import {SHIP_CATALOG} from "./public/catalog.mjs";
const hash=b=>crypto.createHash("sha256").update(b).digest("hex");
export async function decodeCtmGeometry(raw,expected,{offlineLod=false}={}){
 const heavy=offlineLod==="heavy";
 const triangleLimit=heavy?2100000:offlineLod===true?1500000:1000000,vertexLimit=heavy?1100000:1000000;
 if(!Buffer.isBuffer(raw)||raw.length<36||raw.length>MAX_GLB_BYTES)throw Error("Invalid CTM size");
 if(!/^[a-f0-9]{64}$/.test(expected)||hash(raw)!==expected)throw Error("Source SHA256 mismatch");
 const vc=raw.readUInt32LE(12),tc=raw.readUInt32LE(16),uv=raw.readUInt32LE(20),attr=raw.readUInt32LE(24),flags=raw.readUInt32LE(28),comment=raw.readUInt32LE(32);
 const method=raw.readUInt32LE(8),start=36+comment;
 if(raw.toString("ascii",0,4)!=="OCTM"||raw.readUInt32LE(4)!==5||![0x00574152,0x0031474d,0x0032474d].includes(method)||vc<3||vc>vertexLimit||tc<1||tc>triangleLimit||uv>2||attr>2||flags>1||comment>65536||start+4>raw.length||(vc*(3+(flags?3:0)+2*uv+4*attr)+3*tc)*4>64*1024*1024)throw Error("Invalid CTM header");
 const context=vm.createContext({input:raw.toString("latin1")},{codeGeneration:{strings:false,wasm:false}});
 for(const [file,expected] of [["lzma.js","33db535edfd85fea714d3320ad8876d8e82400aa"],["ctm.js","fa6527f2aaa70c150d54677429707dec42dda5f0"]]){
  const b=await fs.readFile(new URL("./vendor/openctm/"+file,import.meta.url));
  if(crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")!==expected)throw Error("Decoder integrity mismatch");
  vm.runInContext(b.toString("utf8"),context,{filename:file,timeout:1000});
 }
 const decoded=vm.runInContext(`
 // Bound reads and dictionary size, including malformed/truncated compressed chunks.
 const readByte=CTM.Stream.prototype.readByte;
 CTM.Stream.prototype.readByte=function(){if(this.offset<0||this.offset>=this.data.length)throw Error("Truncated CTM");return readByte.call(this);};
 const readString=CTM.Stream.prototype.readString;
 CTM.Stream.prototype.readString=function(){const at=this.offset;const n=this.readInt32();if(n<0||n>65536||this.offset+n>this.data.length)throw Error("Invalid CTM string");this.offset=at;return readString.call(this);};
 const setDict=LZMA.Decoder.prototype.setDictionarySize;
 LZMA.Decoder.prototype.setDictionarySize=function(n){if(n<0||n>32*1024*1024)throw Error("CTM dictionary budget exceeded");return setDict.call(this,n);};
 const stream=new CTM.Stream(input);const file=new CTM.File(stream);
 if(stream.offset<0||stream.offset>input.length)throw Error("Truncated CTM payload");
 file.body;
 `,context,{timeout:15000});
 const vertices=Float32Array.from(decoded.vertices),indices=Uint32Array.from(decoded.indices),normals=decoded.normals?.length?Float32Array.from(decoded.normals):undefined;
 if(vertices.length!==vc*3||indices.length!==tc*3||normals&&normals.length!==vertices.length)throw Error("CTM counts differ");
 if(vertices.some(x=>!Number.isFinite(x))||normals?.some(x=>!Number.isFinite(x)))throw Error("Nonfinite geometry");
 if(indices.some(x=>x>=vc))throw Error("Invalid triangle index");
 return {vertices,indices,normals};
}
export async function decodeAuthorizedCtm(raw,expected){
 const result=meshToGlb(await decodeCtmGeometry(raw,expected));validateLocalGlb(result.buffer);return result;
}
async function convert(source,id,expected,output){
 const ship=SHIP_CATALOG.find(x=>x.id===id);if(!ship)throw Error("Unknown catalog ID");
 const src=await fs.realpath(source),parent=await fs.realpath(path.dirname(path.resolve(output))),dst=path.join(parent,path.basename(output)),repo=await fs.realpath(new URL(".",import.meta.url));
 const within=(a,b)=>a===b||a.startsWith(b+path.sep);
 if(within(dst,repo)||within(dst,path.dirname(src))||path.extname(src).toLowerCase()!==".ctm")throw Error("Use a new private output directory outside repository and source directory");
 const stat=await fs.stat(src);if(!stat.isFile()||stat.size>MAX_GLB_BYTES)throw Error("CTM input size");
 const bytes=await fs.readFile(src),result=await decodeAuthorizedCtm(bytes,expected),glb=Buffer.from(result.buffer);
 await fs.mkdir(dst);
 await fs.writeFile(path.join(dst,id+".glb"),glb,{flag:"wx"});
 const manifest={schema:"primaris.local-holoviewer-qualification.v1",status:"LOCAL_ONLY_NOT_RELEASE_AUTHORIZED",id,name:ship.name,sourceSha256:hash(bytes),sha256:hash(glb),bytes:glb.length,vertices:result.vertices,triangles:result.triangles,bounds:result.bounds,normals:result.normals};
 await fs.writeFile(path.join(dst,"manifest.json"),JSON.stringify(manifest,null,2)+"\n",{flag:"wx"});console.log(JSON.stringify(manifest));
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url){
 if(process.argv.length!==6)throw Error("Usage: node convert-holoviewer.mjs LOCAL_CTM CATALOG_ID SOURCE_SHA256 NEW_PRIVATE_DIRECTORY");await convert(...process.argv.slice(2));
}
