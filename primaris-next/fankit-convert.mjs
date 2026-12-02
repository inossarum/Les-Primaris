// Deterministic geometry-only GLB export for authorized Holoviewer meshes.
// No textures, network references, animation, or extension dependencies.
export function meshToGlb({vertices,indices,normals}){
 if(!vertices?.length||vertices.length%3||!indices?.length||indices.length%3)throw Error("Invalid geometry");
 const vc=vertices.length/3,tc=indices.length/3;
 if(vc>1000000||tc>1000000)throw Error("Geometry budget exceeded");
 const pos=Float32Array.from(vertices),idx=Uint32Array.from(indices),lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<pos.length;i++){const x=pos[i],k=i%3;if(!Number.isFinite(x))throw Error("Nonfinite position");lo[k]=Math.min(lo[k],x);hi[k]=Math.max(hi[k],x);}
 for(let i=0;i<indices.length;i++)if(!Number.isInteger(indices[i])||indices[i]<0||indices[i]>=vc)throw Error("Invalid triangle index");
 const doc={asset:{version:"2.0",generator:"Primaris geometry-only converter v1"},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],meshes:[{primitives:[]}],materials:[{pbrMetallicRoughness:{baseColorFactor:[.49,.62,.68,1],metallicFactor:.25,roughnessFactor:.65}}],buffers:[{byteLength:0}],bufferViews:[],accessors:[]};
 const parts=[];let total=0;
 function add(arr,type,componentType,target,count,limits={}){
 const b=new Uint8Array(arr.buffer,arr.byteOffset,arr.byteLength),view=doc.bufferViews.length,i=doc.accessors.length;
 doc.bufferViews.push({buffer:0,byteOffset:total,byteLength:b.length,target});doc.accessors.push({bufferView:view,componentType,count,type,...limits});parts.push(b);total+=b.length;return i;
 }
 const attributes={POSITION:add(pos,"VEC3",5126,34962,vc,{min:lo,max:hi})};
 if(normals?.length){if(normals.length!==pos.length)throw Error("Invalid normals");const n=Float32Array.from(normals);for(const v of n)if(!Number.isFinite(v))throw Error("Nonfinite normal");attributes.NORMAL=add(n,"VEC3",5126,34962,vc);}
 // Keep each accessor below the viewer's per-accessor limit, while retaining every triangle.
 for(let start=0;start<idx.length;start+=1499997){const chunk=idx.subarray(start,Math.min(idx.length,start+1499997));doc.meshes[0].primitives.push({attributes,indices:add(chunk,"SCALAR",5125,34963,chunk.length),material:0,mode:4});}
 doc.buffers[0].byteLength=total;
 const json=new TextEncoder().encode(JSON.stringify(doc)),pad=(json.length+3)&~3;
 const buffer=new ArrayBuffer(28+pad+total),out=new Uint8Array(buffer),v=new DataView(buffer);
 v.setUint32(0,0x46546c67,true);v.setUint32(4,2,true);v.setUint32(8,out.length,true);v.setUint32(12,pad,true);v.setUint32(16,0x4e4f534a,true);out.fill(32,20,20+pad);out.set(json,20);v.setUint32(20+pad,total,true);v.setUint32(24+pad,0x004e4942,true);let offset=28+pad;for(const b of parts){out.set(b,offset);offset+=b.length;}
 return {buffer,vertices:vc,triangles:tc,bounds:{min:lo,max:hi},normals:!!normals?.length};
}
