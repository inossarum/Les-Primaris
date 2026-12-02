import fs from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";
import crypto from "node:crypto";
import {meshToGlb} from "./fankit-convert.mjs";
import {validateLocalGlb} from "./public/ship-3d-policy.mjs";
import {SHIP_CATALOG} from "./public/catalog.mjs";
if(process.argv.length!==4)throw Error("Usage: node import-fankit-models.mjs EXTRACTED_CTM_DIR NEW_GLB_DIR");
const folder=path.resolve(process.argv[2]),output=path.resolve(process.argv[3]);if(output===folder||output.startsWith(path.resolve("public")+path.sep)||output===path.resolve("public"))throw Error("Output must be outside public");
const hash=b=>crypto.createHash("sha256").update(b).digest("hex");
const gitHash=b=>crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
const context=vm.createContext({}, {codeGeneration:{strings:false,wasm:false}});
for(const [file,expected] of [["vendor/openctm/lzma.js","33db535edfd85fea714d3320ad8876d8e82400aa"],["vendor/openctm/ctm.js","fa6527f2aaa70c150d54677429707dec42dda5f0"]]){
const b=await fs.readFile(file);if(gitHash(b)!==expected)throw Error("Decoder integrity mismatch "+file+" "+gitHash(b));vm.runInContext(b.toString("utf8"),context,{filename:file,timeout:1000});}
const mapping={"Aegis Sabre":"fy-aegs-sabre","Anvil F7C-M Super Hornet":"fy-anvl-f7c-m-super-hornet-mk-i","Aopoa Khartu-al":"fy-xnaa-khartu-al","ARGO MPUV Cargo":"fy-argo-mpuv-cargo","Banu Defender":"fy-banu-defender","CNOU Mustang Alpha":"fy-cnou-mustang-alpha","Crusader Mercury Starrunner":"fy-crus-mercury-star-runner","Drake Cutlass Black":"cutlass","Esperia Blade":"fy-espr-blade","Kruger P-52 Merlin":"fy-krig-p-52-merlin","MISC Freelancer MAX":"fy-misc-freelancer-max","Origin 600i Explorer":"fy-orig-600i-explorer","RSI Constellation Aquila":SHIP_CATALOG.find(x=>/aquila/i.test(x.name))?.id,"Tumbril Cyclone":"fy-tmbl-cyclone"};
await fs.mkdir(output);
const expectedSources={"Aegis Sabre":"10bb9a410f6eb01f47e24c896c8852622afa0b4c7f35b1d179e9fd823b391ac7","Anvil F7C-M Super Hornet":"da66749482da98e77833f982037923d2f311f28a4900b0c13cf4db79b38ebff9","Aopoa Khartu-al":"062f395ac99cb42cd9ec12e09c4dc135d3336bf37e2f2b4aaa1c7d0e3a7efa53","ARGO MPUV Cargo":"1826eb53ba121fbbc9092c33bb758bb03ace9888934f8f5d9043559c4c8342a5","Banu Defender":"9ee63c367f203ae832b06390dc87cab91af6c46f61dc7ac85e4f58e88ad47d62","CNOU Mustang Alpha":"bd68622a2841481593b62028f7e842fb3ef4420b2236fa4d5e9277d6bca36ba2","Crusader Mercury Starrunner":"e1ae0ca163ed31572a5d73c4c0b6aecf6730fae025404b39e77445762db81fe9","Drake Cutlass Black":"b46124a070c8c937782624f71384f537a0e4de443f7f7a5a0ef9c6c3dcc43ca7","Esperia Blade":"06d1f0902ad2340047c83e16bc4b4ff3d06c8048ff3171d16da431e51e08bbef","Kruger P-52 Merlin":"91ef6af463fbe9e4090904a5c13be88ebe26d520ec322cefbe5eaf54f65112e1","MISC Freelancer MAX":"bf7de26aa75dcf201e32c92adff1cef746d64bb5ebfdb347145be6e4f2a49db8","Origin 600i Explorer":"8be4a637f34031c3bfd32ba32c008f18359fa6f049b19c958dfdbea6707e3d4a","RSI Constellation Aquila":"db9fbed2502ae74fadf5762a744e70fdca90345c0cd383e6ee3ce66d267c24c7","Tumbril Cyclone":"dfda1284dbbe497d84c8e0c8669797f8c2fa769db7a4ec294ae4c6ba72c89b8e"};
const entries=[],failures=[];
for(const [name,id] of Object.entries(mapping)){
try{if(!SHIP_CATALOG.some(x=>x.id===id))throw Error("Unmapped catalog ID");
const raw=await fs.readFile(path.join(folder,name+".ctm"));if(hash(raw)!==expectedSources[name])throw Error("Fankit source SHA mismatch");if(raw.toString("ascii",0,4)!=="OCTM"||raw.readUInt32LE(4)!==5||raw.readUInt32LE(12)>1000000||raw.readUInt32LE(16)>1000000||raw.readUInt32LE(20)>2||raw.readUInt32LE(24)>2)throw Error("Invalid CTM header");
context.input=raw.toString("latin1");const decoded=vm.runInContext("new CTM.File(new CTM.Stream(input))",context,{timeout:30000});delete context.input;
const result=meshToGlb(decoded.body);if(result.vertices!==raw.readUInt32LE(12)||result.triangles!==raw.readUInt32LE(16))throw Error("Counts differ");
validateLocalGlb(result.buffer);const b=Buffer.from(result.buffer);await fs.writeFile(path.join(output,id+".glb"),b);
const row={id,name,sourceFile:name+".ctm",sourceSha256:hash(raw),bytes:b.length,sha256:hash(b),vertices:result.vertices,triangles:result.triangles,bounds:result.bounds,normals:result.normals};entries.push(row);console.log("CONVERTED "+JSON.stringify(row));
}catch(e){delete context.input;failures.push({name,error:e.message});console.log("FAILED "+name+" "+e.message);}
}
await fs.writeFile(path.join(output,"manifest.json"),JSON.stringify({archive:"Fankit_2025_11_19.zip",archiveSha256:"ad32115e3501e8db1f04de46a12e7aee51c122be89a367ce922e562924f094c2",format:"geometry-only, source normals retained when present, no textures, UV maps not exported",entries,failures},null,2)+"\n");
console.log("TOTAL "+JSON.stringify({pass:entries.length,fail:failures.length,bytes:entries.reduce((n,x)=>n+x.bytes,0)}));if(failures.length)process.exitCode=1;
