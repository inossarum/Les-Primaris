import * as THREE from "three";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";
export async function renderShipGlb(stage,bytes,isLive){
 // Loader input has already passed strict local-only validation. No decoders or external assets.
 const gltf=await new GLTFLoader().parseAsync(bytes,"");
 const model=gltf.scene;let renderer,controls,observer,disposed=false;
 function dispose(){if(disposed)return;disposed=true;observer?.disconnect();controls?.dispose();model.traverse(o=>{o.geometry?.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m?.dispose();});renderer?.dispose();renderer?.forceContextLoss();renderer?.domElement.remove();}
 if(!isLive()){dispose();return dispose;}
 try{
 const box=new THREE.Box3().setFromObject(model),center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3()).length();if(!Number.isFinite(size)||size<=0)throw Error("Empty model");
 model.position.sub(center);model.scale.multiplyScalar(2/size);model.position.multiplyScalar(2/size);
 model.traverse(o=>{if(o.isMesh&&!o.geometry.getAttribute("normal"))o.geometry.computeVertexNormals();});
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x101b28);scene.add(model,new THREE.HemisphereLight(0xcfe8ff,0x4d5260,2.4));
 const light=new THREE.DirectionalLight(0xffffff,3);light.position.set(3,5,4);scene.add(light);
 const camera=new THREE.PerspectiveCamera(42,1,.01,100);camera.position.set(3,2,3);
 renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:"low-power"});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
 const canvas=renderer.domElement;canvas.style.width="100%";canvas.style.height="auto";canvas.setAttribute("role","img");canvas.setAttribute("aria-label","Modèle 3D local, rotation et zoom avec les boutons");
 const toolbar=document.createElement("div");toolbar.className="actions";
 const button=(label,attr,fn)=>{const b=document.createElement("button");b.type="button";b.className="outline";b.textContent=label;b.setAttribute(attr,"");b.addEventListener("click",fn);toolbar.append(b);};
 stage.append(canvas,toolbar);controls=new OrbitControls(camera,canvas);controls.enableDamping=false;controls.enablePan=false;controls.minDistance=1.5;controls.maxDistance=10;controls.update();
 function draw(){if(disposed||!isLive())return;renderer.render(scene,camera);canvas.dataset.triangles=String(renderer.info.render.triangles);canvas.dataset.orbit=String(controls.getAzimuthalAngle());}
 const resize=()=>{const w=Math.max(160,Math.min(800,stage.clientWidth||480)),h=Math.round(w*.7);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);draw();};
 button("Tourner","data-ship3d-turn",()=>{const v=camera.position.clone().sub(controls.target).applyAxisAngle(new THREE.Vector3(0,1,0),Math.PI/6);camera.position.copy(controls.target).add(v);controls.update();draw();});
 button("Zoom +","data-ship3d-zoom-in",()=>{camera.position.lerp(controls.target,.15);controls.update();draw();});
 button("Zoom −","data-ship3d-zoom-out",()=>{camera.position.sub(controls.target).multiplyScalar(1.18).add(controls.target);controls.update();draw();});
 button("Réinitialiser","data-ship3d-reset",()=>{camera.position.set(3,2,3);controls.target.set(0,0,0);controls.update();draw();});
 controls.addEventListener("change",draw);observer=new ResizeObserver(resize);observer.observe(stage);resize();if(!renderer.info.render.triangles)throw Error("No geometry drawn");return dispose;
 }catch(e){dispose();throw e;}
}
