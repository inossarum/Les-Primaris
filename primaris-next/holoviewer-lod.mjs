// Private offline LOD: browser delivery constraints remain unchanged.
import {decodeCtmGeometry} from "./convert-holoviewer.mjs";
import {meshToGlb} from "./fankit-convert.mjs";
import {simplifyMesh,silhouetteIoU,meshBounds,readMesh} from "./fankit-lod.mjs";
import {validateLocalGlb} from "./public/ship-3d-policy.mjs";
export async function qualifyCtmLod(raw,expected,{heavy=false}={}){
 const source=await decodeCtmGeometry(raw,expected,{offlineLod:heavy===true?"heavy":true}),bounds=meshBounds(source.vertices),scale=Math.max(...bounds.max.map((x,i)=>x-bounds.min[i]));
 if(!Number.isFinite(scale)||scale<=0)throw Error("Invalid source extent");
 const sourceTriangles=source.indices.length/3,sourceVertices=source.vertices.length/3,sourceGeometryBytes=source.vertices.byteLength+source.indices.byteLength+(source.normals?.byteLength||0);
 const attempts=[];
 for(const target of (heavy===true?[60000,120000,240000,360000,480000,600000]:[60000,120000,240000])){
  const mesh=await simplifyMesh(source,target);
  const result=meshToGlb(mesh);
  const drift=Math.max(...bounds.min.map((x,i)=>Math.abs(x-result.bounds.min[i])),...bounds.max.map((x,i)=>Math.abs(x-result.bounds.max[i])))/scale;
  const silhouette=[[0,1],[0,2],[1,2]].map(a=>silhouetteIoU(source,mesh,a));
  const reduction=1-result.buffer.byteLength/sourceGeometryBytes;
  const attempt={target,triangles:result.triangles,bytes:result.buffer.byteLength,silhouette,boundsDrift:drift,relativeError:mesh.error,removedDegenerate:mesh.sourceDegenerate,removedCandidateDegenerate:mesh.removedCandidateDegenerate,reduction};attempts.push(attempt);
  if(drift>.01||Math.min(...silhouette)<.97||mesh.error>.00501||reduction<.2)continue;
  try{validateLocalGlb(result.buffer);readMesh(result.buffer);}catch(e){attempt.rejection=e.message;continue;}
  return {...result,sourceTriangles,sourceVertices,sourceGeometryBytes,sourceBounds:bounds,sourceDegenerate:mesh.sourceDegenerate,removedCandidateDegenerate:mesh.removedCandidateDegenerate,...attempt,attempts};
 }
 throw Error("LOD quality or delivery budget rejected "+JSON.stringify(attempts));
}
