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

// R27.28: real admitted geometry, same renderer bundle; no new controls or dependencies.
export async function renderTrafficGlb(stage,bytes,isLive,maxTriangles=120000){
 const gltf=await new GLTFLoader().parseAsync(bytes,"");
 const model=gltf.scene;let renderer,frame=0,observer,disposed=false,canvas,last=-Infinity;
 function dispose(){if(disposed)return;disposed=true;cancelAnimationFrame(frame);observer?.disconnect();model.traverse(o=>{o.geometry?.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m?.dispose();});renderer?.dispose();renderer?.forceContextLoss();canvas?.remove();}
 if(!isLive()){dispose();return;}
 try{
  let triangles=0;
  model.traverse(o=>{if(o.isMesh){triangles+=(o.geometry.index?.count??o.geometry.getAttribute("position")?.count??0)/3;}});
  if(!Number.isFinite(triangles)||triangles<=0||triangles>maxTriangles)throw Error("Traffic geometry budget");
  const box=new THREE.Box3().setFromObject(model),center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3()).length();
  if(!Number.isFinite(size)||size<=0)throw Error("Empty model");
  const pivot=new THREE.Group();model.position.sub(center);pivot.add(model);pivot.scale.setScalar(2/size);
  model.traverse(o=>{if(o.isMesh&&!o.geometry.getAttribute("normal"))o.geometry.computeVertexNormals();});
  const scene=new THREE.Scene();scene.add(pivot,new THREE.HemisphereLight(0xcfe8ff,0x4d5260,2.4));
  const light=new THREE.DirectionalLight(0xffffff,3);light.position.set(3,5,4);scene.add(light);
  const camera=new THREE.PerspectiveCamera(36,1,.05,30);camera.position.set(3,1.8,3.8);camera.lookAt(0,0,0);
  renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:"low-power"});renderer.setClearColor(0,0);renderer.setPixelRatio(1);
  canvas=renderer.domElement;canvas.className="traffic-glb-canvas";canvas.setAttribute("aria-hidden","true");stage.append(canvas);
  function draw(){renderer.render(scene,camera);canvas.dataset.triangles=String(renderer.info.render.triangles);canvas.dataset.yaw=String(pivot.rotation.y);}
  function resize(){const w=Math.max(64,Math.min(320,stage.clientWidth||160)),h=Math.max(48,Math.min(220,stage.clientHeight||90));camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);draw();}
  observer=new ResizeObserver(resize);observer.observe(stage);resize();
  if(!renderer.info.render.triangles)throw Error("No traffic geometry drawn");
  function tick(now){if(disposed)return;if(!isLive()){dispose();return;}if(now-last>=1000/24){last=now;pivot.rotation.y=(stage.dataset.direction==="left"?Math.PI:0)+Math.sin(now/6500)*.32;pivot.rotation.z=Math.sin(now/8500)*.045;draw();}frame=requestAnimationFrame(tick);}
  canvas.addEventListener("webglcontextlost",event=>{event.preventDefault();if(isLive())delete stage.dataset.model3d;dispose();},{once:true});
  frame=requestAnimationFrame(tick);return dispose;
 }catch(error){dispose();throw error;}
}
