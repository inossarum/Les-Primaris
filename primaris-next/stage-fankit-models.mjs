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
export async function stageFankit(source,destination){
 const src=path.resolve(source),dst=path.resolve(destination),pub=path.resolve("public");
 if(dst===pub||dst.startsWith(pub+path.sep)||dst===src||dst.startsWith(src+path.sep))throw Error("Stage must be outside source and tracked public directory");
 const manifest=JSON.parse(await fs.readFile(path.join(src,"manifest.json"),"utf8"));
 if(manifest.archiveSha256!==ARCHIVE_SHA||!Array.isArray(manifest.entries)||manifest.entries.length!==14||manifest.failures?.length!==0)throw Error("Invalid or incomplete provenance");
 const entries=manifest.entries.map(validateModelEntry);if(new Set(entries.map(x=>x.id)).size!==entries.length)throw Error("Duplicate ship IDs");
 const hash=b=>crypto.createHash("sha256").update(b).digest("hex");
 for(const item of entries){const b=await fs.readFile(path.join(src,item.id+".glb"));if(b.length!==item.bytes||hash(b)!==item.sha256)throw Error("Model hash mismatch "+item.id);const doc=validateLocalGlb(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));const triangles=doc.meshes.flatMap(x=>x.primitives).reduce((n,p)=>n+doc.accessors[p.indices].count/3,0);if(triangles!==item.triangles)throw Error("Triangle count mismatch");}
 // Exclusive new directory: no overwrite or removal of another stage.
 await fs.mkdir(dst);
 await fs.cp(pub,dst,{recursive:true});
 await fs.mkdir(path.join(dst,"fankit-models"));
 for(const item of entries)await fs.copyFile(path.join(src,item.id+".glb"),path.join(dst,"fankit-models",item.id+".glb"));
 await fs.writeFile(path.join(dst,"fankit-models","manifest.json"),JSON.stringify({...manifest,entries},null,2)+"\n");
 const index=Object.fromEntries(entries.map(({id,name,bytes,sha256,triangles,path})=>[id,{name,bytes,sha256,triangles,path}]));
 await fs.writeFile(path.join(dst,"ship-3d-index.mjs"),"// Generated release-stage index; no model binaries in public Git.\nexport const SHIP_MODELS=Object.freeze("+JSON.stringify(index)+");\n");
 console.log("STAGE_READY "+JSON.stringify({entries:entries.length,bytes:entries.reduce((n,x)=>n+x.bytes,0),path:dst}));
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url){if(process.argv.length!==4)throw Error("Usage: node stage-fankit-models.mjs SOURCE_GLB_DIR NEW_STAGE_DIR");await stageFankit(process.argv[2],process.argv[3]);}
