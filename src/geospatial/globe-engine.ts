import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { assetAnchor, distanceKm, mapStyles, assetStyleKey, type Asset, type MapStyleKey } from "@/src/domain/assets";
import { clampZoom, fitDistance, GLOBE_CENTER, greatCirclePoints, toCartesian, ZOOM_LIMITS } from "./sphere";
import { countryAt,countryCenter } from "./countries";
import type { PathSegment } from "@/src/domain/network";
import type { Coordinates } from "@/src/domain/scenario";
import type { CountryOverlay } from "@/src/domain/countries";
import { createTextures } from "./texture";

type Callbacks={ waypoint:(point:Coordinates)=>boolean; select:(asset:Asset)=>void; country:(id:string)=>void; zoom:(value:number)=>void; unavailable:()=>void };
export type GlobeEngine={ setAssets:(assets:readonly Asset[],boundaries:boolean)=>void; setPath:(segments:readonly PathSegment[])=>void; select:(id:string,focus?:boolean)=>void; setCountry:(id:string|null,overlay:CountryOverlay,focus?:boolean)=>void; setZoom:(zoom:number)=>void; reset:()=>void; dispose:()=>void };
const vector=(point:ReturnType<typeof toCartesian>)=>new THREE.Vector3(...point);

export function createGlobeEngine(canvas:HTMLCanvasElement, callbacks:Callbacks):GlobeEngine {
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:"high-performance"});
  renderer.setClearColor(0x000000,0);
  renderer.debug.onShaderError=()=>fail();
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
  const thematicMaterial=new THREE.MeshBasicMaterial({map:textures.thematic,transparent:true,depthWrite:false});
  const thematic=new THREE.Mesh(sphere,thematicMaterial);thematic.scale.setScalar(1.002);thematic.visible=false;scene.add(thematic);
  scene.add(new THREE.AmbientLight(0xb7dce9,1.5));
  const sunlight=new THREE.DirectionalLight(0xdaf4ff,2.1);sunlight.position.set(3,4,-4);scene.add(sunlight);
  const rimMaterial=new THREE.ShaderMaterial({
    uniforms:{glowColor:{value:new THREE.Color("#42c9fa")}},
    vertexShader:`varying vec3 worldNormal; varying vec3 viewDirection; void main(){vec4 p=modelViewMatrix*vec4(position,1.);worldNormal=normalize(normalMatrix*normal);viewDirection=normalize(-p.xyz);gl_Position=projectionMatrix*p;}`,
    fragmentShader:`uniform vec3 glowColor; varying vec3 worldNormal; varying vec3 viewDirection; void main(){float edge=pow(max(0.,1.-abs(dot(normalize(worldNormal),normalize(viewDirection)))),3.);gl_FragColor=vec4(glowColor,edge*.65);}`,
    side:THREE.BackSide,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
  });
  const atmosphere=new THREE.Mesh(sphere,rimMaterial);atmosphere.scale.setScalar(1.045);scene.add(atmosphere);
  const assetGroup=new THREE.Group();scene.add(assetGroup);
  const pathGroup=new THREE.Group();scene.add(pathGroup);
  const pathMaterial=new THREE.LineDashedMaterial({color:0x76e6f4,dashSize:.012,gapSize:.005,depthWrite:false});
  function clearPath(){for(const line of [...pathGroup.children]){pathGroup.remove(line);(line as THREE.Line).geometry.dispose();}}
  let renderedSegments:readonly PathSegment[]|undefined;
  function setPath(segments:readonly PathSegment[]){
    if(renderedSegments===segments)return;renderedSegments=segments;
    clearPath();
    for(const segment of segments){
      const count=Math.max(1,Math.ceil(distanceKm(segment.from,segment.to)/110));
      const points=greatCirclePoints(segment.from,segment.to,count,1.019).map(vector);
      const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),pathMaterial);line.computeLineDistances();line.renderOrder=2;pathGroup.add(line);
    }
    requestDraw();
  }
  const pinGeometry=new THREE.SphereGeometry(.014,12,8);
  const markerMaterials=Object.fromEntries(Object.entries(mapStyles).map(([status,style])=>[status,new THREE.MeshBasicMaterial({color:style.color})])) as Record<MapStyleKey,THREE.MeshBasicMaterial>;
  const lineMaterials=Object.fromEntries(Object.entries(mapStyles).map(([status,style])=>[status,new THREE.LineDashedMaterial({color:style.color,dashSize:style.dash.length?style.dash[0]*.002:10,gapSize:style.dash.length?.011:0})])) as Record<MapStyleKey,THREE.LineDashedMaterial>;
  const selectedPinMaterial=new THREE.MeshBasicMaterial({color:0xf1faff});
  const selectedLineMaterial=new THREE.LineDashedMaterial({color:0xffffff,dashSize:.018,gapSize:.011});
  const selectedSolidMaterial=new THREE.LineDashedMaterial({color:0xffffff,dashSize:10,gapSize:0});
  type RenderedAsset={asset:Asset;object:THREE.Mesh<THREE.SphereGeometry,THREE.MeshBasicMaterial>|THREE.Line<THREE.BufferGeometry,THREE.LineDashedMaterial>};
  const rendered=new Map<string,RenderedAsset>();
  const ringGeometry=new THREE.RingGeometry(.021,.027,32),ringMaterial=new THREE.MeshBasicMaterial({color:0x22d3ee,side:THREE.DoubleSide,transparent:true,opacity:.9});
  const ring=new THREE.Mesh(ringGeometry,ringMaterial);ring.visible=false;scene.add(ring);
  function removeAsset(entry:RenderedAsset){assetGroup.remove(entry.object);if(entry.object instanceof THREE.Line)entry.object.geometry.dispose();rendered.delete(entry.asset.id);}
  function addAsset(asset:Asset){
    let object:RenderedAsset["object"];
    if(asset.geometry.type==="Point"){
      const marker=new THREE.Mesh(pinGeometry,markerMaterials[assetStyleKey(asset)]);marker.position.copy(vector(toCartesian(asset.geometry.coordinates,1.023)));object=marker;
    }else{
      const coordinates=asset.geometry.coordinates;
      const points:THREE.Vector3[]=[];
      for(let i=1;i<coordinates.length;i++){
        // At most ~2-degree segment spacing; retain control vertices. Bounded by import limits.
        const segments=Math.max(1,Math.ceil(distanceKm(coordinates[i-1],coordinates[i])/220));
        const arc=greatCirclePoints(coordinates[i-1],coordinates[i],segments).map(vector);
        points.push(...(i===1?arc:arc.slice(1)));
      }
      const geometry=new THREE.BufferGeometry().setFromPoints(points);const line=new THREE.Line(geometry,lineMaterials[assetStyleKey(asset)]);line.computeLineDistances();object=line;
    }
    geometryBuilds++;object.userData.asset=asset;rendered.set(asset.id,{asset,object});assetGroup.add(object);
  }
  let zoom=1,baseDistance=3.2,disposed=false,frame=0,animation=0,selectedId="";
  let countryId:string|null=null;let overlayMode:CountryOverlay="none";
  let failed=false,drawCount=0,geometryBuilds=0,lastAssets:readonly Asset[]|undefined;
  function fail(){if(failed||disposed)return;failed=true;cancelFocus();if(frame)cancelAnimationFrame(frame);frame=0;callbacks.unavailable();}
  let pointerStart:{x:number;y:number}|null=null;
  const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
  raycaster.params.Line={threshold:.014};
  function draw(){
    frame=0;if(disposed||failed)return;
    try{renderer.render(scene,camera);}catch{fail();return;}
    if(failed)return;
    canvas.dataset.drawCount=String(++drawCount);canvas.dataset.geometryBuilds=String(geometryBuilds);
    canvas.dataset.camera=camera.position.toArray().map(n=>n.toFixed(4)).join(",");
    canvas.dataset.zoom=zoom.toFixed(3);
    canvas.dataset.selected=selectedId;
    canvas.dataset.country=countryId??"";canvas.dataset.overlay=overlayMode;
    canvas.dataset.visibleAssets=String(rendered.size);canvas.dataset.pathSegments=String(pathGroup.children.length);
  }
  function requestDraw(){if(!frame&&!disposed&&!failed)frame=requestAnimationFrame(draw);}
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
    selectedId=id;const selected=rendered.get(id);
    for(const entry of rendered.values()){
      const active=entry===selected;
      if(entry.object instanceof THREE.Mesh){entry.object.material=active?selectedPinMaterial:markerMaterials[assetStyleKey(entry.asset)];entry.object.scale.setScalar(active?1.25:1);}
      else entry.object.material=active?(assetStyleKey(entry.asset)==="sourced"?selectedSolidMaterial:selectedLineMaterial):lineMaterials[assetStyleKey(entry.asset)];
    }
    ring.visible=!!selected&&selected.asset.geometry.type==="Point";
    if(selected){
      const anchor=vector(toCartesian(assetAnchor(selected.asset),1.028));
      ring.position.copy(anchor);ring.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),anchor.clone().normalize());
      if(shouldFocus)focus(anchor);
    }
    requestDraw();
  }
  function setAssets(assets:readonly Asset[],boundaries:boolean){
    if(lastAssets===assets&&boundary.visible===boundaries)return;lastAssets=assets;
    const next=new Map(assets.map(asset=>[asset.id,asset]));
    for(const entry of [...rendered.values()])if(next.get(entry.asset.id)!==entry.asset)removeAsset(entry);
    for(const asset of assets)if(!rendered.has(asset.id))addAsset(asset);
    boundary.visible=boundaries;choose(selectedId);
  }
  function setCountry(id:string|null,overlay:CountryOverlay,shouldFocus=false){
    if(countryId!==id||overlayMode!==overlay){countryId=id;overlayMode=overlay;textures.updateCountry(id,overlay);thematic.visible=!!id||overlay!=="none";}
    if(id&&shouldFocus){const center=countryCenter(id);if(center)focus(vector(toCartesian(center)));}
    requestDraw();
  }
  function onPointerDown(event:PointerEvent){cancelFocus();pointerStart=event.isPrimary&&event.button===0?{x:event.clientX,y:event.clientY}:null;}
  function onPointerCancel(){pointerStart=null;}
  function onPointerUp(event:PointerEvent){
    if(!event.isPrimary||!pointerStart||Math.hypot(event.clientX-pointerStart.x,event.clientY-pointerStart.y)>5){pointerStart=null;return;}
    pointerStart=null;const bounds=canvas.getBoundingClientRect();
    pointer.set((event.clientX-bounds.left)/bounds.width*2-1,-(event.clientY-bounds.top)/bounds.height*2+1);
    raycaster.setFromCamera(pointer,camera);
    const surface=raycaster.intersectObject(earth)[0];
    if(surface){
      const p=surface.point.clone().normalize();
      const point:Coordinates=[Math.atan2(-p.z,p.x)*180/Math.PI,Math.asin(Math.max(-1,Math.min(1,p.y)))*180/Math.PI];
      if(callbacks.waypoint(point))return;
      if(countryId){const id=countryAt(point);if(id)callbacks.country(id);return;}
    }else if(countryId)return;
    const hits=raycaster.intersectObjects(assetGroup.children).filter(hit=>!(hit.object.userData.asset as Asset).id.startsWith("draft-")&&(!surface||hit.distance<=surface.distance+.025));
    const hit=hits.find(item=>item.object instanceof THREE.Mesh)??hits[0];
    if(hit)callbacks.select(hit.object.userData.asset as Asset);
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
  function onContextLost(event:Event){event.preventDefault();fail();}
  camera.position.copy(vector(toCartesian(GLOBE_CENTER,baseDistance)));
  controls.addEventListener("change",onControlChange);
  canvas.addEventListener("pointerdown",onPointerDown);canvas.addEventListener("pointerup",onPointerUp);canvas.addEventListener("pointercancel",onPointerCancel);
  canvas.addEventListener("keydown",onKeyDown);canvas.addEventListener("webglcontextlost",onContextLost);
  const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
  return {
    setAssets,
    setPath,
    select:choose,
    setCountry,
    setZoom(value){const next=clampZoom(value);if(Math.abs(next-zoom)<.001)return;zoom=next;setCamera(camera.position.clone(),baseDistance/zoom);},
    reset(){cancelFocus();zoom=1;setCamera(vector(toCartesian(GLOBE_CENTER)),baseDistance);callbacks.zoom(1);},
    dispose(){if(disposed)return;disposed=true;cancelFocus();if(frame)cancelAnimationFrame(frame);observer.disconnect();controls.removeEventListener("change",onControlChange);controls.dispose();
      canvas.removeEventListener("pointerdown",onPointerDown);canvas.removeEventListener("pointerup",onPointerUp);canvas.removeEventListener("pointercancel",onPointerCancel);canvas.removeEventListener("keydown",onKeyDown);canvas.removeEventListener("webglcontextlost",onContextLost);
      for(const entry of [...rendered.values()])removeAsset(entry);clearPath();pathMaterial.dispose();sphere.dispose();pinGeometry.dispose();ringGeometry.dispose();
      material.dispose();boundaryMaterial.dispose();rimMaterial.dispose();ringMaterial.dispose();selectedPinMaterial.dispose();selectedLineMaterial.dispose();selectedSolidMaterial.dispose();
      for(const item of [...Object.values(markerMaterials),...Object.values(lineMaterials)])item.dispose();textures.base.dispose();textures.boundary.dispose();textures.thematic.dispose();thematicMaterial.dispose();renderer.dispose();scene.clear();
    },
  };
}
