// Offline, bounded LOD generation. Preserve the authorized source; no browser dependency.
import {MeshoptSimplifier} from "meshoptimizer";
import {validateLocalGlb} from "./public/ship-3d-policy.mjs";
export function readMesh(buffer){
 const d=validateLocalGlb(buffer),base=28+new DataView(buffer).getUint32(12,true);
 if(d.meshes.length!==1||d.nodes.length!==1)throw Error("Expected converted Holoviewer");
 const prim=d.meshes[0].primitives,attr=prim[0].attributes;
 function read(i,Type,components,componentType){const a=d.accessors[i],b=d.bufferViews[a?.bufferView];if(!a||!b||a.componentType!==componentType||a.type!==(components===3?"VEC3":"SCALAR")||b.byteStride||a.byteOffset)throw Error("Unsupported accessor");const offset=b.byteOffset??0,size=a.count*components*Type.BYTES_PER_ELEMENT;if(offset%Type.BYTES_PER_ELEMENT||size>b.byteLength||base+offset+size>buffer.byteLength)throw Error("Accessor bounds");return new Type(buffer,base+offset,a.count*components);}
 const vertices=read(attr.POSITION,Float32Array,3,5126),normals=attr.NORMAL===undefined?undefined:read(attr.NORMAL,Float32Array,3,5126);
 const parts=prim.map(p=>{if(p.attributes.POSITION!==attr.POSITION||p.attributes.NORMAL!==attr.NORMAL)throw Error("Inconsistent vertex data");return read(p.indices,Uint32Array,1,5125);});
 const indices=new Uint32Array(parts.reduce((n,x)=>n+x.length,0));let n=0;for(const p of parts){indices.set(p,n);n+=p.length;}return {vertices,indices,normals};
}
export function meshBounds(v){const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<v.length;i++){if(!Number.isFinite(v[i]))throw Error("Invalid position");const k=i%3;min[k]=Math.min(min[k],v[i]);max[k]=Math.max(max[k],v[i]);}return {min,max};}
function clean(mesh){const {vertices:v,indices:i,normals}=mesh;if(!v?.length||v.length%3||!i?.length||i.length%3)throw Error("Invalid mesh");meshBounds(v);if(normals&&(normals.length!==v.length||normals.some(x=>!Number.isFinite(x))))throw Error("Invalid normals");const out=new Uint32Array(i.length);let n=0;for(let p=0;p<i.length;p+=3){const a=i[p],b=i[p+1],c=i[p+2];for(const k of [a,b,c])if(!Number.isInteger(k)||k<0||k>=v.length/3)throw Error("Invalid index");const x=v[b*3]-v[a*3],y=v[b*3+1]-v[a*3+1],z=v[b*3+2]-v[a*3+2],u=v[c*3]-v[a*3],w=v[c*3+1]-v[a*3+1],t=v[c*3+2]-v[a*3+2];if((y*t-z*w)===0&&(z*u-x*t)===0&&(x*w-y*u)===0)continue;out[n++]=a;out[n++]=b;out[n++]=c;}if(!n)throw Error("Empty mesh");return {indices:out.subarray(0,n),degenerate:(i.length-n)/3};}
export async function simplifyMesh(mesh,target=60000){
 if(!Number.isInteger(target)||target<1||target>1000000)throw Error("Invalid triangle budget");
 const {indices,degenerate}=clean(mesh);await MeshoptSimplifier.ready;
 const [result,error]=MeshoptSimplifier.simplify(indices,mesh.vertices,3,Math.min(indices.length,target*3),.005);
 if(!Number.isFinite(error)||error>.00501||!result.length)throw Error("Simplification error");
 const filtered=clean({...mesh,indices:result});const remap=new Map(),vertices=[],normals=[],out=new Uint32Array(filtered.indices.length);
 for(let i=0;i<out.length;i++){const old=filtered.indices[i];if(!remap.has(old)){remap.set(old,vertices.length/3);vertices.push(...mesh.vertices.subarray(old*3,old*3+3));if(mesh.normals)normals.push(...mesh.normals.subarray(old*3,old*3+3));}out[i]=remap.get(old);}
 return {vertices:Float32Array.from(vertices),indices:out,normals:mesh.normals?Float32Array.from(normals):undefined,error,sourceDegenerate:degenerate,removedCandidateDegenerate:filtered.degenerate};
}
// Orthographic projected occupancy, independent of lighting and normals.
export function silhouetteIoU(source,candidate,axes,res=128){
 const [x,y]=axes,b=meshBounds(source.vertices),scale=Math.max(b.max[x]-b.min[x],b.max[y]-b.min[y])||1;
 function raster(m){const v=m.vertices,i=m.indices,px=new Float64Array(v.length/3),py=new Float64Array(v.length/3),mask=new Uint8Array(res*res);for(let n=0;n<px.length;n++){px[n]=(v[n*3+x]-b.min[x])/scale*(res-4)+2;py[n]=(v[n*3+y]-b.min[y])/scale*(res-4)+2;}
 for(let n=0;n<i.length;n+=3){const a=i[n],b=i[n+1],c=i[n+2],ax=px[a],ay=py[a],bx=px[b],by=py[b],cx=px[c],cy=py[c],area=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);if(Math.abs(area)<1e-10)continue;const minx=Math.max(0,Math.floor(Math.min(ax,bx,cx))),maxx=Math.min(res-1,Math.floor(Math.max(ax,bx,cx))),miny=Math.max(0,Math.floor(Math.min(ay,by,cy))),maxy=Math.min(res-1,Math.floor(Math.max(ay,by,cy)));for(let yy=miny;yy<=maxy;yy++)for(let xx=minx;xx<=maxx;xx++){const pos=yy*res+xx;if(mask[pos])continue;const qx=xx+.5,qy=yy+.5,e0=(bx-ax)*(qy-ay)-(by-ay)*(qx-ax),e1=(cx-bx)*(qy-by)-(cy-by)*(qx-bx),e2=(ax-cx)*(qy-cy)-(ay-cy)*(qx-cx);if(area>0?e0>=0&&e1>=0&&e2>=0:e0<=0&&e1<=0&&e2<=0)mask[pos]=1;}}
 return mask;}
 const a=raster(source),c=raster(candidate);let intersection=0,union=0;for(let i=0;i<a.length;i++){intersection+=a[i]&c[i];union+=a[i]|c[i];}return union?intersection/union:1;
}
