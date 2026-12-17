import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { hubs, illustrativeRoutes, type Hub, type LayerSettings } from "@/src/domain/scenario";
import { clampZoom, fitDistance, GLOBE_CENTER, greatCirclePoints, toCartesian, ZOOM_LIMITS } from "./sphere";
import { createTextures } from "./texture";

type Callbacks={ select:(hub:Hub)=>void; zoom:(value:number)=>void; unavailable:()=>void };
export type GlobeEngine={ setLayers:(layers:LayerSettings)=>void; select:(id:string,focus?:boolean)=>void; setZoom:(zoom:number)=>void; reset:()=>void; dispose:()=>void };
const vector=(point:ReturnType<typeof toCartesian>)=>new THREE.Vector3(...point);

export function createGlobeEngine(canvas:HTMLCanvasElement, callbacks:Callbacks):GlobeEngine {
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:"high-performance"});
  renderer.setClearColor(0x000000,0);
  renderer.debug.onShaderError=()=>callbacks.unavailable();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(40,1,.05,50);
  const controls=new OrbitControls(camera,canvas);
  controls.enablePan=false;controls.enableDamping=false;controls.rotateSpeed=.65;controls.zoomSpeed=.75;
  const sphere=new THREE.SphereGeometry(1,64,48);
  const size=Math.min(2048,renderer.capabilities.maxTextureSize);
  let textures:ReturnType<typeof createTextures>;
  try { textures=createTextures(size); } catch(error) { controls.dispose();sphere.dispose();renderer.dispose();throw error; }
  const material=new THREE.MeshPhongMaterial({map:textures.base,shininess:12,specular:0x284854});
  const earth=new THREE.Mesh(sphere,material);scene.add(earth);
  const boundaryMaterial=new THREE.MeshBasicMaterial({map:textures.boundary,transparent:true,opacity:.75,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const boundary=new THREE.Mesh(sphere,boundaryMaterial);boundary.scale.setScalar(1.001);scene.add(boundary);
  scene.add(new THREE.AmbientLight(0xb7dce9,1.5));
  const sunlight=new THREE.DirectionalLight(0xdaf4ff,2.1);sunlight.position.set(3,4,-4);scene.add(sunlight);
  const rimMaterial=new THREE.ShaderMaterial({
    uniforms:{glowColor:{value:new THREE.Color("#42c9fa")}},
    vertexShader:`varying vec3 worldNormal; varying vec3 viewDirection; void main(){vec4 p=modelViewMatrix*vec4(position,1.);worldNormal=normalize(normalMatrix*normal);viewDirection=normalize(-p.xyz);gl_Position=projectionMatrix*p;}`,
    fragmentShader:`uniform vec3 glowColor; varying vec3 worldNormal; varying vec3 viewDirection; void main(){float edge=pow(max(0.,1.-abs(dot(normalize(worldNormal),normalize(viewDirection)))),3.);gl_FragColor=vec4(glowColor,edge*.65);}`,
    side:THREE.BackSide,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
  });
  const atmosphere=new THREE.Mesh(sphere,rimMaterial);atmosphere.scale.setScalar(1.045);scene.add(atmosphere);
  const routeGroups={rail:new THREE.Group(),maritime:new THREE.Group(),energy:new THREE.Group()};
  const routeMaterials={
    rail:new THREE.LineDashedMaterial({color:0xfbbf24,dashSize:.018,gapSize:.011}),
    maritime:new THREE.LineDashedMaterial({color:0xfbbf24,dashSize:.006,gapSize:.009}),
    energy:new THREE.LineDashedMaterial({color:0xffb78c,dashSize:.004,gapSize:.009}),
  };
  for(const group of Object.values(routeGroups))scene.add(group);
  for(const route of illustrativeRoutes){
    for(let i=1;i<route.hubIds.length;i++){
      const from=hubs.find(h=>h.id===route.hubIds[i-1])!,to=hubs.find(h=>h.id===route.hubIds[i])!;
      const points=greatCirclePoints(from.coordinates,to.coordinates).map(vector);
      const geometry=new THREE.BufferGeometry().setFromPoints(points);
      const line=new THREE.Line(geometry,routeMaterials[route.layer]);line.computeLineDistances();routeGroups[route.layer].add(line);
    }
  }
  const markerGroup=new THREE.Group();scene.add(markerGroup);
  const pinGeometry=new THREE.SphereGeometry(.014,12,8);
  const pinMaterial=new THREE.MeshBasicMaterial({color:0x67e8f9});
  const selectedMaterial=new THREE.MeshBasicMaterial({color:0xf1faff});
  const pins=hubs.map(hub=>{
    const marker=new THREE.Mesh(pinGeometry,pinMaterial);marker.position.copy(vector(toCartesian(hub.coordinates,1.023)));marker.userData.hub=hub;
    markerGroup.add(marker);return marker;
  });
  const ringGeometry=new THREE.RingGeometry(.021,.027,32),ringMaterial=new THREE.MeshBasicMaterial({color:0x22d3ee,side:THREE.DoubleSide,transparent:true,opacity:.9});
  const ring=new THREE.Mesh(ringGeometry,ringMaterial);markerGroup.add(ring);
  let zoom=1,baseDistance=3.2,disposed=false,frame=0,animation=0,selectedId="";
  let pointerStart:{x:number;y:number}|null=null;
  const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
  function draw(){
    frame=0;if(disposed)return;
    renderer.render(scene,camera);
    canvas.dataset.camera=camera.position.toArray().map(n=>n.toFixed(4)).join(",");
    canvas.dataset.zoom=zoom.toFixed(3);
    canvas.dataset.selected=selectedId;
  }
  function requestDraw(){if(!frame&&!disposed)frame=requestAnimationFrame(draw);}
  function onControlChange(){
    if(disposed)return;
    const next=clampZoom(baseDistance/camera.position.length());
    if(Math.abs(next-zoom)>.001){zoom=next;callbacks.zoom(next);}
    requestDraw();
  }
  function setCamera(direction:THREE.Vector3,distance:number){camera.position.copy(direction).normalize().multiplyScalar(distance);camera.lookAt(0,0,0);controls.update();requestDraw();}
  function resize(){
    if(disposed)return;
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
    camera.aspect=w/h;camera.updateProjectionMatrix();baseDistance=fitDistance(camera.fov,camera.aspect);
    controls.minDistance=baseDistance/ZOOM_LIMITS.max;controls.maxDistance=baseDistance/ZOOM_LIMITS.min;
    renderer.setSize(w,h,false);
    setCamera(camera.position.lengthSq()>0?camera.position.clone():vector(toCartesian(GLOBE_CENTER)),baseDistance/zoom);
  }
  function cancelFocus(){if(animation)cancelAnimationFrame(animation);animation=0;}
  function focus(direction:THREE.Vector3){
    cancelFocus();
    const initial=camera.position.clone().normalize(),destination=direction.clone().normalize();
    const rotation=new THREE.Quaternion().setFromUnitVectors(initial,destination);
    if(window.matchMedia("(prefers-reduced-motion: reduce)").matches){setCamera(destination,baseDistance/zoom);return;}
    const start=performance.now(),identity=new THREE.Quaternion();
    const animate=(now:number)=>{
      if(disposed)return;
      const t=Math.min(1,(now-start)/420),eased=t*t*(3-2*t);
      const next=initial.clone().applyQuaternion(identity.clone().slerp(rotation,eased));
      setCamera(next,baseDistance/zoom);
      animation=t<1?requestAnimationFrame(animate):0;
    };
    animation=requestAnimationFrame(animate);
  }
  function choose(id:string,shouldFocus=false){
    selectedId=id;const selected=pins.find(pin=>pin.userData.hub.id===id);
    pins.forEach(pin=>{pin.material=pin===selected?selectedMaterial:pinMaterial;pin.scale.setScalar(pin===selected?1.25:1);});
    if(selected){
      ring.position.copy(selected.position).multiplyScalar(1.005);
      ring.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),selected.position.clone().normalize());
      if(shouldFocus)focus(selected.position);
    }
    requestDraw();
  }
  function onPointerDown(event:PointerEvent){cancelFocus();pointerStart={x:event.clientX,y:event.clientY};}
  function onPointerUp(event:PointerEvent){
    if(!pointerStart||Math.hypot(event.clientX-pointerStart.x,event.clientY-pointerStart.y)>5||!markerGroup.visible){pointerStart=null;return;}
    pointerStart=null;const bounds=canvas.getBoundingClientRect();
    pointer.set((event.clientX-bounds.left)/bounds.width*2-1,-(event.clientY-bounds.top)/bounds.height*2+1);
    raycaster.setFromCamera(pointer,camera);
    const surface=raycaster.intersectObject(earth)[0],pin=raycaster.intersectObjects(pins)[0];
    if(pin&&(!surface||pin.distance<=surface.distance+.025)){callbacks.select(pin.object.userData.hub as Hub);}
  }
  function onKeyDown(event:KeyboardEvent){
    const angle=.08;const direction=camera.position.clone().normalize();const spherical=new THREE.Spherical().setFromVector3(direction);
    if(event.key==="ArrowLeft")spherical.theta+=angle;
    else if(event.key==="ArrowRight")spherical.theta-=angle;
    else if(event.key==="ArrowUp")spherical.phi-=angle;
    else if(event.key==="ArrowDown")spherical.phi+=angle;
    else return;
    event.preventDefault();cancelFocus();spherical.makeSafe();setCamera(new THREE.Vector3().setFromSpherical(spherical),baseDistance/zoom);
  }
  function onContextLost(event:Event){event.preventDefault();callbacks.unavailable();}
  camera.position.copy(vector(toCartesian(GLOBE_CENTER,baseDistance)));
  controls.addEventListener("change",onControlChange);
  canvas.addEventListener("pointerdown",onPointerDown);canvas.addEventListener("pointerup",onPointerUp);
  canvas.addEventListener("keydown",onKeyDown);canvas.addEventListener("webglcontextlost",onContextLost);
  const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
  return {
    setLayers(layers){for(const key of ["rail","maritime","energy"] as const)routeGroups[key].visible=layers[key];markerGroup.visible=layers.ports;boundary.visible=layers.boundaries;requestDraw();},
    select:choose,
    setZoom(value){const next=clampZoom(value);if(Math.abs(next-zoom)<.001)return;zoom=next;setCamera(camera.position.clone(),baseDistance/zoom);},
    reset(){cancelFocus();zoom=1;setCamera(vector(toCartesian(GLOBE_CENTER)),baseDistance);callbacks.zoom(1);},
    dispose(){if(disposed)return;disposed=true;cancelFocus();if(frame)cancelAnimationFrame(frame);observer.disconnect();controls.removeEventListener("change",onControlChange);controls.dispose();
      canvas.removeEventListener("pointerdown",onPointerDown);canvas.removeEventListener("pointerup",onPointerUp);canvas.removeEventListener("keydown",onKeyDown);canvas.removeEventListener("webglcontextlost",onContextLost);
      scene.traverse(object=>{if(object instanceof THREE.Line)object.geometry.dispose();});sphere.dispose();pinGeometry.dispose();ringGeometry.dispose();
      material.dispose();boundaryMaterial.dispose();rimMaterial.dispose();ringMaterial.dispose();pinMaterial.dispose();selectedMaterial.dispose();
      for(const item of Object.values(routeMaterials))item.dispose();textures.base.dispose();textures.boundary.dispose();renderer.dispose();scene.clear();
    },
  };
}
