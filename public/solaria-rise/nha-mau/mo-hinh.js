import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
export async function createModel(host,url){
 const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.localClippingEnabled=true;host.append(renderer.domElement);
 const scene=new THREE.Scene();scene.background=new THREE.Color('#eef0ed');
 const camera=new THREE.PerspectiveCamera(40,1,.05,200),controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.maxPolarAngle=Math.PI*.49;
 let mesh,observer,dead=false;
 function dispose(){if(dead)return;dead=true;renderer.setAnimationLoop(null);observer?.disconnect();controls.dispose();scene.traverse(o=>{o.geometry?.dispose();if(o.material)[].concat(o.material).forEach(m=>{m.map?.dispose();m.dispose()})});renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove()}
 try{mesh=(await new GLTFLoader().loadAsync(url)).scene;}catch(e){dispose();throw e;}
 scene.add(mesh);const box=new THREE.Box3().setFromObject(mesh),center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3()),plane=new THREE.Plane(new THREE.Vector3(0,-1,0),box.min.y+size.y*.66);
 function cut(enabled){mesh.traverse(o=>{if(o.material)[].concat(o.material).forEach(m=>{m.clippingPlanes=enabled?[plane]:[];m.side=THREE.DoubleSide;m.needsUpdate=true})})}
 function reset(){const aspect=host.clientWidth/Math.max(1,host.clientHeight),half=Math.min(THREE.MathUtils.degToRad(20),Math.atan(Math.tan(THREE.MathUtils.degToRad(20))*aspect)),d=size.length()*.5/Math.sin(half)*1.05;controls.target.copy(center);camera.position.copy(center).add(new THREE.Vector3(.5,1,.7).normalize().multiplyScalar(d));controls.minDistance=1;controls.maxDistance=d*3;controls.update()}
 cut(document.getElementById('cut-model').checked);reset();
 observer=new ResizeObserver(()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()});observer.observe(host);
 renderer.setAnimationLoop(()=>{if(dead)return;controls.update();renderer.render(scene,camera)});
 host.dataset.ready='true';return {reset,cut,dispose};
}
