import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import {meshToGlb} from "./fankit-convert.mjs";
import {readMesh,simplifyMesh,silhouetteIoU,meshBounds} from "./fankit-lod.mjs";
import {validateModelEntry,ARCHIVE_SHA} from "./stage-fankit-models.mjs";
const [srcArg,outArg]=process.argv.slice(2);
if(!srcArg||!outArg)throw Error("Usage: node generate-fankit-lod.mjs FULL_GLB_DIR NEW_LOD_DIR");
const src=path.resolve(srcArg),out=path.resolve(outArg),pub=path.resolve("public");
if(out===src||out.startsWith(src+path.sep)||out===pub||out.startsWith(pub+path.sep))throw Error("Unsafe destination");
const source=JSON.parse(await fs.readFile(path.join(src,"manifest.json"),"utf8"));
if(source.archiveSha256!==ARCHIVE_SHA||source.entries.length!==14||source.failures.length)throw Error("Source manifest invalid");
const hash=b=>crypto.createHash("sha256").update(b).digest("hex");
await fs.mkdir(out);
const entries=[],failures=[];
for(const raw of source.entries){let item;
 try{item=validateModelEntry(raw);const original=await fs.readFile(path.join(src,item.id+".glb"));if(original.length!==item.bytes||hash(original)!==item.sha256)throw Error("Source hash mismatch");
 const a=readMesh(original.buffer.slice(original.byteOffset,original.byteOffset+original.byteLength));
 let chosen=null;for(const target of [60000,120000]){const lod=await simplifyMesh(a,target);
 const b=meshToGlb(lod),bytes=Buffer.from(b.buffer),reparsed=readMesh(b.buffer);
 const silhouette=[[0,1],[0,2],[1,2]].map(axes=>silhouetteIoU(a,reparsed,axes));
 const bounds=meshBounds(a.vertices),scale=Math.max(...bounds.max.map((x,i)=>x-bounds.min[i]));const drift=Math.max(...bounds.max.map((x,i)=>Math.abs(x-b.bounds.max[i])),...bounds.min.map((x,i)=>Math.abs(x-b.bounds.min[i])))/scale;
 const ratio=bytes.length/item.bytes;
 const pass=Math.min(...silhouette)>=.97&&drift<=.01&&ratio<=.8&&lod.error<=.00501;
 const report={id:item.id,sourceBytes:item.bytes,sourceTriangles:item.triangles,sourceGlbSha256:item.sha256,candidateBytes:bytes.length,candidateTriangles:b.triangles,candidateVertices:b.vertices,candidateSha256:hash(bytes),relativeError:lod.error,silhouette,boundsDrift:drift,sourceDegenerate:lod.sourceDegenerate,removedCandidateDegenerate:lod.removedCandidateDegenerate,budget60000:b.triangles<=60000,accepted:pass};
 console.log("LOD "+JSON.stringify({...report,target}));if(pass){chosen={b,bytes,report:{...report,target}};break;}}
 if(!chosen)throw Error("LOD quality or savings threshold not met");const {b,bytes,report}=chosen;
 await fs.writeFile(path.join(out,item.id+".glb"),bytes);
 entries.push({...raw,bytes:bytes.length,triangles:b.triangles,vertices:b.vertices,bounds:b.bounds,sha256:hash(bytes),lod:report});
 }catch(e){failures.push({id:item?.id||raw.id,reason:e.message});console.log("REJECT "+raw.id+" "+e.message);}
}
await fs.writeFile(path.join(out,"manifest.json"),JSON.stringify({...source,entries,failures,format:"Mobile geometry LOD; derived from verified full GLB; meshoptimizer 0.25.0; source positions and available normals retained, zero-area triangles removed",policy:{targetTriangles:60000,fallbackTargetTriangles:120000,maxRelativeError:.00501,minSilhouetteIoU:.97,maxBoundsDrift:.01,maxBytesRatio:.8,viewResolution:128}},null,2)+"\n");
console.log("LOD_SUMMARY "+JSON.stringify({pass:entries.length,fail:failures.length,sourceBytes:source.entries.reduce((n,x)=>n+x.bytes,0),candidateBytes:entries.reduce((n,x)=>n+x.bytes,0)}));if(failures.length)process.exitCode=1;
