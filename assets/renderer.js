import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {source,world} from './calibration.js';
import {footprints,courtyard,segments,doors,stairs} from './building.js';
import {checkpoints,coordinates} from './network.js';
import {roomColor} from './room-colors.js';
export async function createMap(container,onSelect,rooms,onPoint){
 const scene=new T.Scene();scene.background=new T.Color('#edf1f5');
 const renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;container.append(renderer.domElement);
 const camera=new T.OrthographicCamera(-300,300,400,-400,.1,4000);
 const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.minZoom=.4;controls.maxZoom=8;controls.maxPolarAngle=Math.PI*.44;
 const architecture=new T.Group();scene.add(architecture);
 for(const polygon of footprints){const shape=new T.Shape(polygon.map(([x,y])=>new T.Vector2(x-640,425-y)));shape.holes.push(new T.Path(courtyard.map(([x,y])=>new T.Vector2(x-640,425-y))));const floor=new T.Mesh(new T.ShapeGeometry(shape),new T.MeshStandardMaterial({color:0xfafbfd,roughness:1,side:T.DoubleSide}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;architecture.add(floor);}
 const wallMaterial=new T.MeshStandardMaterial({color:0x64748b,roughness:1}),wallMeshes=[];
 function bar([x,y,a,b],height,width,material){const m=new T.Mesh(new T.BoxGeometry(Math.hypot(a-x,b-y),height,width),material);m.position.set(...world([(x+a)/2,(y+b)/2],height/2+.1));m.rotation.y=-Math.atan2(b-y,a-x);m.castShadow=true;m.receiveShadow=true;architecture.add(m);return m;}
 segments.forEach(s=>wallMeshes.push(bar(s,9,1.7,wallMaterial)));
 doors.forEach(s=>bar(s,.3,2.5,new T.MeshStandardMaterial({color:0x8da4bc})));
 for(const [x,y,a,b] of stairs)for(let i=0;i<7;i++)bar([x,y+(b-y)*i/7,a,y+(b-y)*i/7],.5+i*.6,(b-y)/7-.3,wallMaterial);
 scene.add(new T.HemisphereLight(0xffffff,0xb0bdcd,2));const light=new T.DirectionalLight(0xffffff,2.2);light.position.set(-300,700,-300);light.castShadow=true;light.shadow.mapSize.set(2048,2048);Object.assign(light.shadow.camera,{left:-650,right:650,top:600,bottom:-600,far:1800});light.shadow.bias=-.001;scene.add(light);
 const labels=new T.Group(),poiLabels=new T.Group();scene.add(labels,poiLabels);
 function symbol(room){
  const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;const ctx=canvas.getContext('2d');
  ctx.fillStyle='#ffffff';ctx.strokeStyle='#075875';ctx.lineWidth=6;ctx.beginPath();ctx.roundRect(8,8,112,112,22);ctx.fill();ctx.stroke();
  ctx.fillStyle='#075875';ctx.strokeStyle='#075875';ctx.lineWidth=7;ctx.lineCap='round';
  if(room.category==='elevator'){
   ctx.strokeRect(31,29,66,75);ctx.beginPath();ctx.moveTo(64,31);ctx.lineTo(64,103);ctx.stroke();
   ctx.beginPath();ctx.moveTo(47,21);ctx.lineTo(40,14);ctx.lineTo(33,21);ctx.moveTo(40,14);ctx.lineTo(40,28);ctx.moveTo(95,103);ctx.lineTo(88,111);ctx.lineTo(81,103);ctx.moveTo(88,111);ctx.lineTo(88,96);ctx.stroke();
  }else{
   const woman=room.id.endsWith('women');ctx.beginPath();ctx.arc(64,31,11,0,Math.PI*2);ctx.fill();
   if(woman){ctx.beginPath();ctx.moveTo(52,48);ctx.lineTo(76,48);ctx.lineTo(86,83);ctx.lineTo(42,83);ctx.closePath();ctx.fill();}
   else ctx.fillRect(49,47,30,39);
   ctx.beginPath();ctx.moveTo(53,82);ctx.lineTo(51,103);ctx.moveTo(75,82);ctx.lineTo(77,103);ctx.moveTo(48,55);ctx.lineTo(42,79);ctx.moveTo(80,55);ctx.lineTo(86,79);ctx.stroke();
  }
  return canvas;
 }
 for(const room of rooms.filter(r=>['room','entrance','restroom','elevator'].includes(r.category))){const poi=room.category==='restroom'||room.category==='elevator',entry=room.category==='entrance',c=poi?symbol(room):document.createElement('canvas');if(!poi){c.width=160;c.height=64;const ctx=c.getContext('2d');if(room.category==='room'||entry){ctx.fillStyle=entry?'#176b4d':roomColor(room.number);ctx.beginPath();ctx.roundRect(4,5,152,54,entry?26:14);ctx.fill();}ctx.font='900 38px sans-serif';ctx.textAlign='center';ctx.fillStyle=entry?'#ffffff':'#10243f';ctx.fillText(entry?'ENTRY '+room.id.slice(-1).toUpperCase():room.number,80,44);}const sprite=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),depthTest:false}));sprite.position.set(...world(room.point,11));sprite.scale.set(poi?19:entry?43:28,poi?19:entry?17:11,1);sprite.userData.point=room.point;sprite.userData.category=room.category;(poi?poiLabels:labels).add(sprite);}
 const colorTexture=await new T.TextureLoader().loadAsync('./room-color-overlay.png');colorTexture.colorSpace=T.SRGBColorSpace;
 const colorPlane=new T.Mesh(new T.PlaneGeometry(source.width,source.height),new T.MeshBasicMaterial({map:colorTexture,transparent:true,depthWrite:false,side:T.DoubleSide}));colorPlane.rotation.x=-Math.PI/2;colorPlane.position.set(...world([600,460.5],.35));scene.add(colorPlane);
 const texture=await new T.TextureLoader().loadAsync(source.url);texture.colorSpace=T.SRGBColorSpace;
 const plane=new T.Mesh(new T.PlaneGeometry(source.width,source.height),new T.MeshBasicMaterial({map:texture}));plane.rotation.x=-Math.PI/2;plane.position.set(...world([600,460.5],-.1));scene.add(plane);plane.visible=false;
 const hitPlane=new T.Mesh(new T.PlaneGeometry(source.width,source.height),new T.MeshBasicMaterial({visible:false}));hitPlane.rotation.x=-Math.PI/2;hitPlane.position.copy(plane.position);scene.add(hitPlane);
 const checkpointLayer=new T.Group();scene.add(checkpointLayer);
 const entranceLayer=new T.Group();scene.add(entranceLayer);
 const favoriteLayer=new T.Group();scene.add(favoriteLayer);
 for(const cp of checkpoints){const m=new T.Mesh(new T.RingGeometry(cp.kind==='entrance'?10:2,cp.kind==='entrance'?13:3,24),new T.MeshBasicMaterial({color:cp.kind==='entrance'?0x176b4d:0x8292a7,side:T.DoubleSide,transparent:cp.kind==='entrance',opacity:1}));m.rotation.x=-Math.PI/2;m.position.set(...world(cp.point,10));(cp.kind==='entrance'?entranceLayer:checkpointLayer).add(m);}
 for(const loc of rooms.filter(l=>l.accessibleExit)){const m=new T.Mesh(new T.RingGeometry(8,9,20),new T.MeshBasicMaterial({color:0x087ea4,side:T.DoubleSide}));m.rotation.x=-Math.PI/2;m.position.set(...world(loc.point,10));entranceLayer.add(m);}
 const pending=new T.Group();scene.add(pending);
 const overlay=new T.Group();scene.add(overlay);let is3D=false,sourceVisible=false,pickMode=false,navigating=false,checkpointVisible=true,accessibleOnly=false,viewGoal=null;
 function updateLabelVisibility(){labels.children.forEach(sprite=>{const entry=rooms.find(l=>l.category==='entrance'&&l.point===sprite.userData.point);sprite.visible=entry?(!accessibleOnly||entry.accessibleExit):!sourceVisible;});}
 function mode(){wallMeshes.forEach(m=>{m.scale.y=is3D?1:.12;m.position.y=is3D?4.6:.64;});controls.enableRotate=is3D;controls.touches.ONE=is3D?T.TOUCH.ROTATE:T.TOUCH.PAN;controls.touches.TWO=T.TOUCH.DOLLY_PAN;const t=controls.target.clone();camera.up.set(0,is3D?1:0,is3D?0:-1);camera.position.copy(t).add(new T.Vector3(is3D?450:0,1000,is3D?650:.001));controls.update();}
 function fit(point){viewGoal=null;controls.target.set(...world(point||[640,425]));camera.zoom=point?2.8:1;camera.updateProjectionMatrix();mode();}
 function follow(point,next){followRoute([point,...(next?[next]:[])],0,1);}
 function followRoute(points,index=0,nextTurn=points.length-1){
  if(!points.length)return;
  navigating=true;labels.visible=true;checkpointLayer.visible=false;
  const current=points[Math.min(index,points.length-1)];
  const turn=points[Math.min(Math.max(index+1,nextTurn),points.length-1)]||current;
  updateLabelVisibility();
  const dx=turn[0]-current[0],dy=turn[1]-current[1],distance=Math.hypot(dx,dy);
  const look=Math.min(distance*.42,85),center=distance?[current[0]+dx/distance*look,current[1]+dy/distance*look]:current;
  const zoom=T.MathUtils.clamp(Math.min((camera.right-camera.left)/(Math.abs(dx)*1.3+120),(camera.top-camera.bottom)/(Math.abs(dy)*1.3+120)),2.6,5.5);
  const target=new T.Vector3(...world(center));
  const up=!is3D&&distance>8?new T.Vector3(dx,0,dy).normalize():new T.Vector3(0,is3D?1:0,is3D?0:-1);
  viewGoal={target,position:target.clone().add(new T.Vector3(is3D?450:0,1000,is3D?650:.001)),up,zoom};
 }
 function endNavigation(){navigating=false;viewGoal=null;labels.visible=true;updateLabelVisibility();checkpointLayer.visible=checkpointVisible;}
 function resize(){const w=container.clientWidth,h=container.clientHeight;if(!w||!h)return;const scale=Math.max(1000/w,430/h);Object.assign(camera,{left:-w*scale/2,right:w*scale/2,top:h*scale/2,bottom:-h*scale/2});camera.updateProjectionMatrix();renderer.setSize(w,h);}
 new ResizeObserver(resize).observe(container);resize();fit();
 function clear(){while(overlay.children.length){const m=overlay.children[0];overlay.remove(m);m.geometry.dispose();m.material.dispose();}}
 function marker(p,color,size=5){const dot=new T.Mesh(new T.CylinderGeometry(size,size,1,32),new T.MeshBasicMaterial({color}));dot.position.set(...world(p,12));overlay.add(dot);}
 function setFavorites(ids){while(favoriteLayer.children.length){const mesh=favoriteLayer.children[0];favoriteLayer.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();}for(const id of ids){const room=rooms.find(item=>item.id===id&&item.category==='room');if(!room)continue;const shape=new T.Shape();for(let i=0;i<10;i++){const angle=-Math.PI/2+i*Math.PI/5,r=i%2?3:7;if(i)shape.lineTo(Math.cos(angle)*r,Math.sin(angle)*r);else shape.moveTo(Math.cos(angle)*r,Math.sin(angle)*r);}shape.closePath();const star=new T.Mesh(new T.ShapeGeometry(shape),new T.MeshBasicMaterial({color:0x995000,side:T.DoubleSide}));star.rotation.x=-Math.PI/2;star.position.set(...world([room.point[0]+12,room.point[1]-10],16));favoriteLayer.add(star);}}
 function show(room,points=[],step=0,start=null,arrived=false){clear();if(arrived&&points.length){const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='#16805b';ctx.beginPath();ctx.arc(64,64,55,0,Math.PI*2);ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=11;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(36,65);ctx.lineTo(55,84);ctx.lineTo(92,44);ctx.stroke();const sprite=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),depthTest:false}));sprite.position.set(...world(points.at(-1),30));sprite.scale.set(27,27,1);sprite.renderOrder=10;overlay.add(sprite);}if(start&&!points.length)marker(start,0x2267d4,5);if(room){marker(room.node?coordinates[room.node]:room.point,0xb76012,6);if(room.boundary){const [x,y,a,b]=room.boundary;const m=new T.Mesh(new T.PlaneGeometry(a-x,b-y),new T.MeshBasicMaterial({color:0x2267d4,transparent:true,opacity:.2,side:T.DoubleSide}));m.rotation.x=-Math.PI/2;m.position.set(...world([(x+a)/2,(y+b)/2],.5));overlay.add(m);}}
 for(let i=1;i<points.length;i++){const a=new T.Vector3(...world(points[i-1],11)),b=new T.Vector3(...world(points[i],11)),radius=i===step+1?2.8:1.6;const m=new T.Mesh(new T.CylinderGeometry(radius,radius,a.distanceTo(b),12),new T.MeshBasicMaterial({color:i<=step?0xa4b5cc:i===step+1?0x1562e3:0x78a5ef}));m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());overlay.add(m);}
 if(points.length){marker(points[0],0xffffff,6);marker(points[0],0x2267d4,3);const p=points[step];marker(p,0x2267d4,5);if(points[step+1]){const n=points[step+1],angle=Math.atan2(n[0]-p[0],n[1]-p[1]);const shape=new T.Shape([new T.Vector2(0,9),new T.Vector2(-5,-5),new T.Vector2(0,-2),new T.Vector2(5,-5)]);const arrow=new T.Mesh(new T.ShapeGeometry(shape),new T.MeshBasicMaterial({color:0x123f8d,side:T.DoubleSide}));arrow.rotation.set(-Math.PI/2,0,Math.PI+angle);arrow.position.set(...world(p,14));overlay.add(arrow);}}}
 let down,multitouch=false;const pointers=new Set();renderer.domElement.addEventListener('pointerdown',e=>{pointers.add(e.pointerId);if(pointers.size>1)multitouch=true;else{down=[e.clientX,e.clientY];multitouch=false;}});
 renderer.domElement.addEventListener('pointercancel',e=>pointers.delete(e.pointerId));renderer.domElement.addEventListener('pointerup',e=>{pointers.delete(e.pointerId);if(multitouch||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;const r=renderer.domElement.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),camera);const hit=ray.intersectObject(hitPlane)[0];if(hit){const point=[hit.point.x+640,hit.point.z+425];if(pickMode){onPoint(point);return;}const eligible=loc=>!accessibleOnly||loc.category!=='entrance'||loc.accessibleExit;const cp=checkpoints.filter(cp=>(checkpointLayer.visible||cp.kind==='entrance')&&eligible(rooms.find(l=>l.id===cp.id))).map(cp=>({cp,d:Math.hypot(point[0]-cp.point[0],point[1]-cp.point[1])})).sort((a,b)=>a.d-b.d)[0];if(cp&&cp.d<(cp.cp.kind==='entrance'?22:8)){onSelect(rooms.find(l=>l.id===cp.cp.id));return;}const room=rooms.filter(l=>l.category!=='landmark'&&eligible(l)).map(l=>({l,d:Math.hypot(point[0]-l.point[0],point[1]-l.point[1])})).sort((a,b)=>a.d-b.d)[0];if(room&&room.d<18)onSelect(room.l);}});
 renderer.setAnimationLoop(time=>{if(viewGoal){const k=.075;controls.target.lerp(viewGoal.target,k);camera.position.lerp(viewGoal.position,k);camera.up.lerp(viewGoal.up,k).normalize();camera.zoom=T.MathUtils.lerp(camera.zoom,viewGoal.zoom,k);camera.updateProjectionMatrix();}const pulse=1+.13*Math.sin(time/550);entranceLayer.children.slice(0,checkpoints.filter(cp=>cp.kind==='entrance').length).forEach(marker=>{marker.scale.set(pulse,pulse,1);marker.material.opacity=.75+.2*Math.sin(time/550);});controls.update();renderer.render(scene,camera);});
 return {show,setFavorites,fit,follow,followRoute,endNavigation,setAccessible(value){accessibleOnly=value;entranceLayer.children.forEach((mesh,i)=>{const entry=rooms.find(l=>l.id===checkpoints.filter(cp=>cp.kind==='entrance')[i]?.id);if(entry)mesh.visible=!value||entry.accessibleExit;});updateLabelVisibility();},fitRoute(points){if(!points.length)return fit();const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);fit([(Math.min(...xs)+Math.max(...xs))/2,(Math.min(...ys)+Math.max(...ys))/2]);camera.zoom=Math.min(3,(camera.right-camera.left)/(Math.max(...xs)-Math.min(...xs)+110),(camera.top-camera.bottom)/(Math.max(...ys)-Math.min(...ys)+110));camera.updateProjectionMatrix();},
 pick(value){pickMode=value;},pending(point){while(pending.children.length){const m=pending.children[0];pending.remove(m);m.geometry.dispose();m.material.dispose();}if(point){const m=new T.Mesh(new T.CylinderGeometry(7,7,1,24),new T.MeshBasicMaterial({color:0xeaa52b}));m.position.set(...world(point,15));pending.add(m);}},
 checkpoints(){checkpointVisible=!checkpointVisible;checkpointLayer.visible=checkpointVisible&&!navigating;return checkpointVisible;},
 toggle(){is3D=!is3D;mode();if(navigating)viewGoal=null;return is3D;},source(){sourceVisible=!sourceVisible;plane.visible=sourceVisible;architecture.visible=!sourceVisible;labels.visible=true;updateLabelVisibility();poiLabels.visible=!sourceVisible;return sourceVisible;},zoom(f){viewGoal=null;camera.zoom=T.MathUtils.clamp(camera.zoom*f,.4,8);camera.updateProjectionMatrix();}};
}
