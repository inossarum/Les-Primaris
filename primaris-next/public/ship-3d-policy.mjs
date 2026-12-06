// Pilot: self-contained, uncompressed static geometry only; no external resources.
export const MAX_GLB_BYTES=20*1024*1024;
export function validateLocalGlb(buffer){
 const bad=message=>{throw new Error(message);};
 if(!(buffer instanceof ArrayBuffer)||buffer.byteLength<28||buffer.byteLength>MAX_GLB_BYTES)bad("Taille GLB invalide");
 const v=new DataView(buffer);
 if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==buffer.byteLength)bad("En-tête GLB invalide");
 const n=v.getUint32(12,true),offset=20+n;
 if(n===0||n%4||n>2*1024*1024||offset+8>buffer.byteLength||v.getUint32(16,true)!==0x4e4f534a)bad("JSON GLB invalide");
 const bin=v.getUint32(offset,true);
 if(v.getUint32(offset+4,true)!==0x004e4942||bin%4||offset+8+bin!==buffer.byteLength)bad("Bloc binaire invalide");
 const doc=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(new Uint8Array(buffer,20,n)));
 if(doc?.asset?.version!=="2.0")bad("Version glTF non supportée");
 const stack=[doc];let inspected=0;
 while(stack.length){const item=stack.pop();if(!item||typeof item!=="object")continue;if(++inspected>50000)bad("Document trop complexe");
 for(const [key,value] of Object.entries(item)){if(key==="uri")bad("Ressource externe interdite");if(key==="extensions"||key==="extensionsUsed"||key==="extensionsRequired")bad("Extensions non supportées");if(value&&typeof value==="object")stack.push(value);}}
 if(doc.images?.length||doc.textures?.length||doc.animations?.length||doc.skins?.length)bad("Pilote limité aux géométries statiques sans textures");
 if(!Array.isArray(doc.buffers)||doc.buffers.length!==1||!Number.isInteger(doc.buffers[0].byteLength)||doc.buffers[0].byteLength<0||doc.buffers[0].byteLength>bin)bad("Tampon invalide");
 const arr=(key,max)=>{const a=doc[key]||[];if(!Array.isArray(a)||a.length>max)bad("Limite "+key);return a;};
 const views=arr("bufferViews",2048),access=arr("accessors",2048),nodes=arr("nodes",256),meshes=arr("meshes",256),scenes=arr("scenes",16);arr("materials",256);
 const index=(i,a)=>Number.isInteger(i)&&i>=0&&i<a.length;
 for(const b of views){const off=b.byteOffset??0;if(b.buffer!==0||!Number.isInteger(off)||off<0||!Number.isInteger(b.byteLength)||b.byteLength<0||off+b.byteLength>doc.buffers[0].byteLength)bad("Vue binaire invalide");}
 let budget=0;
 for(const a of access){if(!Number.isInteger(a.count)||a.count<1||a.count>1500000||a.sparse||!index(a.bufferView,views))bad("Accesseur non supporté");budget+=a.count;if(budget>3000000)bad("Budget géométrique dépassé");}
 let primitives=0;for(const m of meshes){if(!Array.isArray(m.primitives)||!m.primitives.length)bad("Maillage invalide");for(const p of m.primitives){if(++primitives>512||p.targets||!index(p.attributes?.POSITION,access)||(p.mode??4)!==4)bad("Primitive non supportée");}}
 // One parent per node, no cycles, bounded hierarchy (avoid amplified rendering).
 const parents=new Set(),done=new Set(),active=new Set();
 function visit(i,depth=0){if(!index(i,nodes)||depth>32||active.has(i))bad("Hiérarchie invalide");if(done.has(i))return;active.add(i);const node=nodes[i];if(node.mesh!==undefined&&!index(node.mesh,meshes))bad("Maillage inconnu");for(const child of node.children||[]){if(parents.has(child))bad("Instance multiple interdite");parents.add(child);visit(child,depth+1);}active.delete(i);done.add(i);}
 for(let i=0;i<nodes.length;i++)visit(i);if(!scenes.length||!index(doc.scene??0,scenes))bad("Scène invalide");
 for(const scene of scenes){const roots=new Set();for(const i of scene.nodes||[]){if(!index(i,nodes)||parents.has(i)||roots.has(i))bad("Racine invalide");roots.add(i);}}
 return doc;
}
