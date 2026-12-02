import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import {pathToFileURL} from "node:url";
import {SHIP_CATALOG} from "./public/catalog.mjs";
import {validateLocalGlb,MAX_GLB_BYTES} from "./public/ship-3d-policy.mjs";
export const ARCHIVE_SHA="ad32115e3501e8db1f04de46a12e7aee51c122be89a367ce922e562924f094c2";
export function validateModelEntry(item){
 const ship=SHIP_CATALOG.find(x=>x.id===item?.id);
 if(!ship||!/^[a-z0-9-]+$/.test(item.id)||!Number.isInteger(item.bytes)||item.bytes<28||item.bytes>MAX_GLB_BYTES||!Number.isInteger(item.vertices)||item.vertices<3||!Number.isInteger(item.triangles)||item.triangles<1||!/^[a-f0-9]{64}$/.test(item.sha256)||!/^[a-f0-9]{64}$/.test(item.sourceSha256)||typeof item.name!=="string"||typeof item.sourceFile!=="string"||!item.sourceFile.endsWith(".ctm")||/[\\/]/.test(item.sourceFile))throw Error("Invalid Fankit entry");
 return {...item,query:ship.name,path:"/fankit-models/"+item.id+".glb"};
}
export async function stageFankit(source,destination,lodSource){

 const src=path.resolve(source),dst=path.resolve(destination),pub=path.resolve("public");
 if(dst===pub||dst.startsWith(pub+path.sep)||dst===src||dst.startsWith(src+path.sep))throw Error("Stage must be outside source and tracked public directory");
 const manifest=JSON.parse(await fs.readFile(path.join(src,"manifest.json"),"utf8"));
 if(manifest.archiveSha256!==ARCHIVE_SHA||!Array.isArray(manifest.entries)||manifest.entries.length!==14||manifest.failures?.length!==0)throw Error("Invalid or incomplete provenance");
 const entries=manifest.entries.map(validateModelEntry);if(new Set(entries.map(x=>x.id)).size!==entries.length)throw Error("Duplicate ship IDs");
 const hash=b=>crypto.createHash("sha256").update(b).digest("hex");
 for(const item of entries){const b=await fs.readFile(path.join(src,item.id+".glb"));if(b.length!==item.bytes||hash(b)!==item.sha256)throw Error("Model hash mismatch "+item.id);const doc=validateLocalGlb(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));const triangles=doc.meshes.flatMap(x=>x.primitives).reduce((n,p)=>n+doc.accessors[p.indices].count/3,0);if(triangles!==item.triangles)throw Error("Triangle count mismatch");}
 // Verify the optional LOD pack completely before making the stage visible.
 const lodFiles=new Map();
 if(lodSource){
  const lodDir=path.resolve(lodSource);
  if(dst===lodDir||dst.startsWith(lodDir+path.sep))throw Error("Unsafe stage destination");
  const lm=JSON.parse(await fs.readFile(path.join(lodDir,"manifest.json"),"utf8"));
  if(lm.archiveSha256!==ARCHIVE_SHA||!Array.isArray(lm.entries)||lm.entries.length!==entries.length||lm.failures?.length!==0||new Set(lm.entries.map(x=>x.id)).size!==entries.length)throw Error("Invalid LOD manifest");
  for(const entry of entries){
   const item=validateModelEntry(lm.entries.find(x=>x.id===entry.id)),r=item.lod;
   if(!r?.accepted||r.sourceGlbSha256!==entry.sha256||item.sourceSha256!==entry.sourceSha256||r.candidateSha256!==item.sha256||r.candidateBytes!==item.bytes||r.candidateTriangles!==item.triangles||item.bytes>entry.bytes*.8||!Array.isArray(r.silhouette)||r.silhouette.length!==3||!r.silhouette.every(x=>Number.isFinite(x)&&x>=.97&&x<=1)||!Number.isFinite(r.boundsDrift)||r.boundsDrift>.01||r.boundsDrift<0||!Number.isFinite(r.relativeError)||r.relativeError>.00501||r.relativeError<0)throw Error("LOD provenance/quality mismatch "+entry.id);
   const p=path.join(lodDir,item.id+".glb"),bytes=await fs.readFile(p);
   if(bytes.length!==item.bytes||hash(bytes)!==item.sha256)throw Error("LOD hash mismatch "+item.id);
   const doc=validateLocalGlb(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
   if(doc.meshes.flatMap(x=>x.primitives).reduce((n,p)=>n+doc.accessors[p.indices].count/3,0)!==item.triangles)throw Error("LOD triangle count mismatch");
   entry.lod={path:"/fankit-models/"+item.id+"-lod.glb",bytes:item.bytes,sha256:item.sha256,triangles:item.triangles};lodFiles.set(item.id,p);
  }
 }
 // Exclusive new directory: no overwrite or removal of another stage.
 await fs.mkdir(dst);
 await fs.cp(pub,dst,{recursive:true});
 await fs.mkdir(path.join(dst,"fankit-models"));
 for(const item of entries){await fs.copyFile(path.join(src,item.id+".glb"),path.join(dst,"fankit-models",item.id+".glb"));if(lodFiles.has(item.id))await fs.copyFile(lodFiles.get(item.id),path.join(dst,"fankit-models",item.id+"-lod.glb"));}
 await fs.writeFile(path.join(dst,"fankit-models","manifest.json"),JSON.stringify({...manifest,entries},null,2)+"\n");
 const index=Object.fromEntries(entries.map(({id,name,bytes,sha256,triangles,path,lod})=>[id,{name,bytes,sha256,triangles,path,...(lod?{lod}:{})}]));
 await fs.writeFile(path.join(dst,"ship-3d-index.mjs"),"// Generated release-stage index; no model binaries in public Git.\nexport const SHIP_MODELS=Object.freeze("+JSON.stringify(index)+");\n");
 console.log("STAGE_READY "+JSON.stringify({entries:entries.length,bytes:entries.reduce((n,x)=>n+x.bytes,0),path:dst}));
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url){if(![4,5].includes(process.argv.length))throw Error("Usage: node stage-fankit-models.mjs SOURCE_GLB_DIR NEW_STAGE_DIR [LOD_GLB_DIR]");await stageFankit(process.argv[2],process.argv[3],process.argv[4]);}
