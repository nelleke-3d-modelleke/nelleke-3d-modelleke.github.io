// 3D-weergave: ronddraaien of zelf vliegen. Tekent alleen als er iets verandert.
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
const P=([x,y,z])=>new T.Vector3(x,z,-y);          // model: z omhoog; three: y omhoog
function vlak(g){ const s=new T.Shape().absarc(0,0,900,0,Math.PI*2); if(g){const [a,b,c,d]=g; s.holes.push(new T.Path().moveTo(a,c).lineTo(a,d).lineTo(b,d).lineTo(b,c).closePath())} return new T.ShapeGeometry(s,64) }
export async function start(el,o,meld){
  const R=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'}); R.setPixelRatio(Math.min(devicePixelRatio,2)); R.shadowMap.enabled=true; R.shadowMap.type=T.PCFShadowMap; R.shadowMap.autoUpdate=false; R.toneMapping=T.ACESFilmicToneMapping; R.toneMappingExposure=1.0;
  const S=new T.Scene(), lucht=new T.Color(0xc4d8e6); S.background=lucht; S.fog=new T.Fog(lucht,250,700);
  const cam=new T.PerspectiveCamera(50,1,.1,1500), rad=Math.PI/180; let vuil=2, weg=false;
  // laden, met echte voortgang
  const r=await fetch(o.glb); if(!r.ok) throw Error('Model niet gevonden ('+r.status+')');
  const lees=r.body.getReader(), st=[]; let n=0; for(;;){const {done,value}=await lees.read(); if(done)break; st.push(value); n+=value.length; meld(Math.min(1,n/o.bytes))}
  const data=await new Blob(st).arrayBuffer(); meld(1); await new Promise(f=>setTimeout(f,30));
  const L=new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder); const g=(await L.parseAsync(data,'')).scene; g.rotation.x=-Math.PI/2; S.add(g); g.updateMatrixWorld(true);
  const groep={O:[],B:[],C:[]}, doos=new T.Box3();
  // namen: '<fase>|<onderdeel>'; three past leestekens aan, dus fase uit de associatie met de knoop
  for(const k of g.children){ const f=(k.userData.name||k.name)[0], fase=(k.userData.name||'')[1]=='|'?f:''; if(groep[fase])groep[fase].push(k);
    k.traverse(m=>{ if(!m.isMesh)return; m.receiveShadow=true; m.castShadow=true; m.frustumCulled=!m.isInstancedMesh }); }
  const mid=P(o.midden), straal=o.straal;
  S.add(new T.HemisphereLight(0xdcebf7,0xa89d8e,2.1)); const zon=new T.DirectionalLight(0xfff1dc,3.4), [az,h]=o.zon.map(x=>x*rad);
  zon.position.copy(mid).add(new T.Vector3(Math.sin(az)*Math.cos(h),Math.sin(h),-Math.cos(az)*Math.cos(h)).multiplyScalar(straal*3)); zon.target.position.copy(mid); zon.castShadow=true;
  const sc=zon.shadow.camera, q=straal*1.15; Object.assign(sc,{left:-q,right:q,top:q,bottom:-q,near:straal,far:straal*5}); zon.shadow.mapSize.setScalar(Math.min(4096,R.capabilities.maxTextureSize)); zon.shadow.bias=-.0004; zon.shadow.normalBias=.06; S.add(zon,zon.target);
  const grond=new T.Mesh(vlak(o.gat),new T.MeshStandardMaterial({color:o.grondkleur||0xb9b1a5,roughness:1})); grond.rotation.x=-Math.PI/2; grond.position.y=o.grond; grond.receiveShadow=true; S.add(grond);
  el.prepend(R.domElement); R.domElement.tabIndex=0; R.domElement.setAttribute('aria-label','3D-model, draai met slepen of pijltjestoetsen');
  const C=new OrbitControls(cam,R.domElement); C.enableDamping=true; C.dampingFactor=.09; C.maxDistance=straal*6; C.minDistance=.6; C.maxPolarAngle=1.62; C.zoomToCursor=true;
  let vlieg=false, yaw=0, pitch=0, reis=null; const stuur={x:0,y:0}; const druk=new Set(), v=new T.Vector3(), E=new T.Euler(0,0,0,'YXZ');
  const fov=()=>{const w=el.clientWidth,h=el.clientHeight; if(!w||!h)return; R.setSize(w,h); cam.aspect=w/h; cam.updateProjectionMatrix(); vuil=2};
  const richt=()=>{E.setFromQuaternion(cam.quaternion); yaw=E.y; pitch=E.x};
  const ga=(pos,doel,hoek,direct)=>{const a=cam.position.clone(), b=C.target.clone(), f=cam.fov, p=P(pos), d=P(doel), stil=matchMedia('(prefers-reduced-motion:reduce)').matches; const zet=t=>{cam.position.lerpVectors(a,p,t); if(!direct&&t<1)cam.position.y+=Math.sin(Math.PI*t)*Math.min(12,a.distanceTo(p)*.12); C.target.lerpVectors(b,d,t); cam.fov=f+(hoek-f)*t; cam.updateProjectionMatrix(); cam.lookAt(C.target); richt()};
    if(direct||stil){zet(1);C.update();vuil=2}else reis={t:0,zet}};
  const modus=x=>{vlieg=x; C.enabled=!x; druk.clear(); stuur.x=stuur.y=0; if(x)richt(); else {cam.getWorldDirection(v); C.target.copy(cam.position).addScaledVector(v,Math.max(4,Math.min(straal*1.5,cam.position.distanceTo(mid)))); C.update()} vuil=2};
  const T_={KeyW:'voor',ArrowUp:'voor',KeyS:'achter',ArrowDown:'achter',KeyA:'links',ArrowLeft:'links',KeyD:'rechts',ArrowRight:'rechts',KeyE:'op',Space:'op',KeyQ:'neer',ShiftLeft:'snel',ShiftRight:'snel'};
  const toets=(e,aan)=>{const k=T_[e.code]; if(!k||!vlieg||weg||(e.target.closest&&e.target.closest('button,select,input,a')&&e.code=='Space'))return; if(!el.contains(document.activeElement)&&document.activeElement!==document.body)return; e.preventDefault(); aan?druk.add(k):druk.delete(k)};
  addEventListener('keydown',e=>toets(e,true)); addEventListener('keyup',e=>druk.delete(T_[e.code])); addEventListener('blur',()=>druk.clear());
  let vast=null; const cv=R.domElement; cv.addEventListener('pointerdown',e=>{reis=null; cv.focus({preventScroll:true}); if(vlieg){vast=[e.pointerId,e.clientX,e.clientY]; cv.setPointerCapture(e.pointerId)}});
  cv.addEventListener('pointermove',e=>{if(!vlieg||!vast||vast[0]!=e.pointerId)return; const k=cam.fov*rad/el.clientHeight; yaw+=(e.clientX-vast[1])*k; pitch=Math.max(-1.5,Math.min(1.5,pitch+(e.clientY-vast[2])*k)); vast=[e.pointerId,e.clientX,e.clientY]; cam.quaternion.setFromEuler(E.set(pitch,yaw,0)); vuil=2});
  for(const t of['pointerup','pointercancel'])cv.addEventListener(t,()=>vast=null); cv.addEventListener('wheel',e=>{if(vlieg){e.preventDefault(); cam.getWorldDirection(v); cam.position.addScaledVector(v,-Math.sign(e.deltaY)*Math.min(3,Math.abs(e.deltaY)*.02)); vuil=2}},{passive:false});
  C.addEventListener('change',()=>vuil=2); new ResizeObserver(fov).observe(el); fov();
  let zicht=true; new IntersectionObserver(x=>{zicht=x[x.length-1].isIntersecting; vuil=2}).observe(el);
  let oud=performance.now(); const snel=new T.Vector3(); R.setAnimationLoop(nu=>{ const dt=Math.min(.05,(nu-oud)/1000); oud=nu; if(!zicht)return;
    if(reis){reis.t=Math.min(1,reis.t+dt/1.6); const t=reis.t; reis.zet(t*t*(3-2*t)); vuil=2; if(t>=1){reis=null; if(!vlieg)C.update()}}
    else if(vlieg){ const s=(druk.has('snel')?26:8)*Math.max(.7,Math.min(1.6,straal/30)), as=(a,b)=>(druk.has(a)?1:0)-(druk.has(b)?1:0); v.set(as('rechts','links')+stuur.x,0,as('achter','voor')+stuur.y).applyQuaternion(cam.quaternion); v.y+=as('op','neer'); snel.lerp(v.multiplyScalar(s),1-Math.exp(-dt*7));
      if(snel.lengthSq()>1e-4){cam.position.addScaledVector(snel,dt); vuil=2} const m=straal*7; v.copy(cam.position).sub(mid); if(v.length()>m)cam.position.copy(mid).add(v.setLength(m)); }
    else C.update();
    if(cam.position.y<o.grond+.35){cam.position.y=o.grond+.35; vuil=2}
    if(vuil>0){ const d=cam.position.distanceTo(mid), nab=Math.max(.06,Math.min(2,(d-straal)*.25)); if(Math.abs(nab-cam.near)>.02*cam.near){cam.near=nab; cam.updateProjectionMatrix()} R.render(S,cam); vuil--; } });
  R.shadowMap.needsUpdate=true; R.compile(S,cam);
  const zie=(f,aan)=>{groep[f].forEach(k=>k.visible=aan); R.shadowMap.needsUpdate=true; vuil=2};
  if(groep.C.length)zie('C',false); { const [p,d,h]=o.begin, k=Math.max(1,Math.min(2,1.15*el.clientHeight/el.clientWidth)); S.userData.thuis=[p.map((x,i)=>d[i]+(x-d[i])*k),d,h]; ga(...S.userData.thuis,true) }
  return {ga:(...a)=>ga(...a),thuis:()=>ga(...S.userData.thuis),modus,zie,druk,stuur,heeft:f=>groep[f].length>0,info:()=>({...R.info.render,delen:g.children.length,inst:g.children.filter(k=>k.isInstancedMesh||k.children.some(c=>c.isInstancedMesh)).length}),foto:()=>{R.render(S,cam);return cv.toDataURL('image/jpeg',.9)}};
}
