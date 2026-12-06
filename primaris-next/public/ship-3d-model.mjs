import {MAX_GLB_BYTES} from "./ship-3d-policy.mjs";
export async function readModel(item,id,signal,lod=false){
 if(!/^[a-z0-9-]+$/.test(id)||item.path!=="/fankit-models/"+id+(lod?"-lod":"")+".glb"||!Number.isInteger(item.bytes)||item.bytes<28||item.bytes>MAX_GLB_BYTES||!/^[a-f0-9]{64}$/.test(item.sha256))throw Error("Manifest invalide");
 const res=await fetch(item.path,{signal,redirect:"error",credentials:"same-origin",cache:"force-cache"});if(!res.ok||!res.body)throw Error("Modèle indisponible");
 const reader=res.body.getReader(),out=new Uint8Array(item.bytes);let offset=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;if(offset+value.length>out.length)throw Error("Taille inattendue");out.set(value,offset);offset+=value.length;}}finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
 if(offset!==out.length)throw Error("Modèle incomplet");
 const digest=[...new Uint8Array(await crypto.subtle.digest("SHA-256",out))].map(x=>x.toString(16).padStart(2,"0")).join("");if(digest!==item.sha256)throw Error("Empreinte invalide");return out.buffer;
}
