// Original QA geometry only; never presented as a Star Citizen model.
export function makeGlb(overrides={}){
 const positions=new Float32Array([0,1,0,-1,-1,0,1,-1,0,0,0,1]);
 const indices=new Uint16Array([0,1,2,0,3,1,0,2,3,1,3,2]);
 const bin=new Uint8Array(positions.byteLength+indices.byteLength);
 bin.set(new Uint8Array(positions.buffer));bin.set(new Uint8Array(indices.buffer),positions.byteLength);
 const json={asset:{version:"2.0"},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],meshes:[{primitives:[{attributes:{POSITION:0},indices:1}]}],buffers:[{byteLength:bin.length}],bufferViews:[{buffer:0,byteOffset:0,byteLength:positions.byteLength,target:34962},{buffer:0,byteOffset:positions.byteLength,byteLength:indices.byteLength,target:34963}],accessors:[{bufferView:0,componentType:5126,count:4,type:"VEC3",min:[-1,-1,0],max:[1,1,1]},{bufferView:1,componentType:5123,count:12,type:"SCALAR"}],...overrides};
 const raw=new TextEncoder().encode(JSON.stringify(json)),size=(raw.length+3)&~3;
 const out=new Uint8Array(28+size+bin.length),v=new DataView(out.buffer);
 v.setUint32(0,0x46546c67,true);v.setUint32(4,2,true);v.setUint32(8,out.length,true);v.setUint32(12,size,true);v.setUint32(16,0x4e4f534a,true);out.fill(32,20,20+size);out.set(raw,20);v.setUint32(20+size,bin.length,true);v.setUint32(24+size,0x004e4942,true);out.set(bin,28+size);return out.buffer;
}
