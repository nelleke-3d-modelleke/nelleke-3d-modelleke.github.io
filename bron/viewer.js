// 3D-weergave: ronddraaien of zelf vliegen. Tekent alleen als er iets verandert.
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {maakWeer,zonnestand} from './weer.js';
import {maakStijl,STIJLEN} from './stijl.js';
import {maakRender} from './licht.js';
const P=([x,y,z])=>new T.Vector3(x,z,-y);          // model: z omhoog; three: y omhoog
function vlak(g){ const s=new T.Shape().absarc(0,0,9000,0,Math.PI*2); if(g){const [a,b,c,d]=g; s.holes.push(new T.Path().moveTo(a,c).lineTo(a,d).lineTo(b,d).lineTo(b,c).closePath())} return new T.ShapeGeometry(s,64) }
export async function start(el,o,meld){
  const R=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'}); R.setPixelRatio(Math.min(devicePixelRatio,2)); R.shadowMap.enabled=true; R.shadowMap.type=T.PCFShadowMap; R.shadowMap.autoUpdate=false; R.toneMapping=T.CustomToneMapping; R.toneMappingExposure=1.42;
  const S=new T.Scene();
  const cam=new T.PerspectiveCamera(50,1,.1,12000), rad=Math.PI/180; let vuil=2, weg=false, rust=null, stil=0, traag=0, rustT=0; const wek=()=>{ stil=0; if(rust){rust.x.weg(); rust=null} }; const mobiel=matchMedia('(pointer:coarse)').matches;
  // laden, met echte voortgang
  const r=await fetch(o.glb); if(!r.ok) throw Error('Model niet gevonden ('+r.status+')');
  const lees=r.body.getReader(), st=[]; let n=0; for(;;){const {done,value}=await lees.read(); if(done)break; st.push(value); n+=value.length; meld(Math.min(1,n/o.bytes))}
  const data=await new Blob(st).arrayBuffer(); meld(1); await new Promise(f=>setTimeout(f,30));
  const L=new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder); const g=(await L.parseAsync(data,'')).scene; g.rotation.x=-Math.PI/2; S.add(g); g.updateMatrixWorld(true);
  const groep={O:[],B:[],C:[],M:[],W:[],T:[],K:[]}, doos=new T.Box3();
  // namen: '<fase>|<onderdeel>'; three past leestekens aan, dus fase uit de associatie met de knoop
  for(const k of g.children){ const f=(k.userData.name||k.name)[0], fase=(k.userData.name||'')[1]=='|'?f:''; if(groep[fase])groep[fase].push(k);
    k.traverse(m=>{ if(!m.isMesh)return; m.receiveShadow=true; m.castShadow=true; m.frustumCulled=!m.isInstancedMesh }); }
  // wieken: alles met fase W draait om de molenas (punt en richting in modelcoordinaten)
  let toer=0, doelToer=0, molenas=null; if(o.wiek&&groep.W.length){ const p=new T.Vector3(...o.wiek[0]), in_=new T.Group(); molenas=new T.Group(); molenas.position.copy(p); in_.position.copy(p).negate(); molenas.add(in_); molenas.userData={hoek:0,as:new T.Vector3(...o.wiek[1]).normalize()}; for(const k of groep.W)in_.add(k); g.add(molenas); g.updateMatrixWorld(true) }
  const mid=P(o.midden), straal=o.straal, ls=o.schaduw||straal;      // ls: straal van het gebied met schaduw
  const hemi=new T.HemisphereLight(0xdcebf7,0xa89d8e,2.1), zon=new T.DirectionalLight(0xfff1dc,3.4); S.add(hemi);
  zon.target.position.copy(mid); zon.castShadow=true;
  const sc=zon.shadow.camera, q=ls*1.15; Object.assign(sc,{left:-q,right:q,top:q,bottom:-q,near:ls,far:ls*5}); zon.shadow.mapSize.setScalar(Math.min(4096,R.capabilities.maxTextureSize)); zon.shadow.bias=-.0004; zon.shadow.normalBias=.06; S.add(zon,zon.target);
  const grond=new T.Mesh(vlak(o.gat),new T.MeshStandardMaterial({name:'straat',color:o.grondkleur||0xb9b1a5,roughness:1})); grond.rotation.x=-Math.PI/2; grond.position.y=o.grond; grond.receiveShadow=true; S.add(grond);
  // begintijd: het uur waarop de echte zon het dichtst bij de zon van de beelden staat
  const draai=o.draai||0; let begin=14, best=9; for(let u=9;u<=18.5;u+=.25){const d=Math.abs(Math.sin((zonnestand(u)[0]+(draai-o.zon[0])*rad)/2)); if(d<best){best=d;begin=u}}
  const W=maakWeer({S,zon,hemi,mid,straal:ls,draai,grond}); W.zet({uur:begin}); W.foto.uGy.value=o.grond; let stijl=0, kam=cam, bijPlat=null; const F=W.foto, tekenaar=maakStijl({R,S,verberg:W.verberg,omgeving:[grond,...groep.O],grondY:o.grond}), teken=()=>{if(kam!==cam)W.hoog(kam.top/kam.zoom); stijl?tekenaar.toon(kam,stijl,blad):R.render(S,kam)}; let blad=null; let maakt=null, speelt=0, meldTijd=null, hq=true;
  el.prepend(R.domElement); R.domElement.tabIndex=0; R.domElement.setAttribute('aria-label','3D-model, draai met slepen of pijltjestoetsen');
  const C=new OrbitControls(cam,R.domElement); C.enableDamping=true; C.dampingFactor=.09; C.maxDistance=Math.max(180,straal*2.8); C.minDistance=.6; C.maxPolarAngle=Math.PI-.02; C.zoomToCursor=true;
  // omlaag draaien stopt vlak boven de grond, ook als het standpunt omhoog kijkt
  const bij=C.update.bind(C); C.update=(...a)=>{C.maxPolarAngle=Math.acos(Math.max(-.9998,Math.min(.9998,(o.grond+.35-C.target.y)/Math.max(.01,cam.position.distanceTo(C.target))))); return bij(...a)};
  // 2D: evenwijdige projectie, dus zonder perspectief
  const plat=new T.OrthographicCamera(-1,1,1,-1,-straal*8,straal*14), C2=new OrbitControls(plat,R.domElement); let hh=1, bb=1; C2.enabled=false; C2.maxPolarAngle=Math.PI/2; C2.zoomToCursor=true; C2.minZoom=.3; C2.maxZoom=40; C2.addEventListener('change',()=>vuil=2);
  // three rekent bij knijpen met paginacoördinaten: op een gescrolde pagina zou het beeld naar de verkeerde plek zoomen
  for(const k of[C,C2]){ const z=k._updateZoomParameters.bind(k), d=k._handleTouchMoveDolly.bind(k); let raak=false; k._updateZoomParameters=(x,y)=>raak?z(x-scrollX,y-scrollY):z(x,y); k._handleTouchMoveDolly=e=>{raak=true; try{d(e)}finally{raak=false}} }
  const past=()=>{const a=el.clientWidth/el.clientHeight||1, k=Math.max(hh,bb/a); Object.assign(plat,{left:-k*a,right:k*a,top:k,bottom:-k}); plat.updateProjectionMatrix()};
  const zijden=[180,270,0,90].map(a=>({a,naam:['Noord','Noordoost','Oost','Zuidoost','Zuid','Zuidwest','West','Noordwest'][Math.round((((a-(o.draai||0))%360)+360)%360/45)%8]}));
  // omvang van het gebouw zelf: alles wat meer dan 3 m boven de grond uitkomt, dus zonder bestrating
  const omvang=()=>{ const B=new T.Box3(), q=new T.Vector3(), m4=new T.Matrix4(); for(const k of g.children){ if(groep.O.includes(k)||groep.T.includes(k)||!k.visible)continue; k.traverse(m=>{ if(!m.isMesh)return; const p=m.geometry.attributes.position, n=m.isInstancedMesh?m.count:1, st=Math.max(1,Math.floor(p.count*n/60000)); for(let j=0;j<n;j++){ m4.copy(m.matrixWorld); if(m.isInstancedMesh){m.getMatrixAt(j,m4);m4.premultiply(m.matrixWorld)} for(let i=j%st;i<p.count;i+=st){ q.fromBufferAttribute(p,i).applyMatrix4(m4); if(q.y>o.grond+3)B.expandByPoint(q) } } }) }
    if(B.isEmpty())B.setFromObject(g); B.min.y=o.grond; return B };
  const aanzicht=(w,stil)=>{ if(!w){ if(kam===cam)return; kam=cam; C2.enabled=false; C.enabled=!vlieg; W.plat(false) } else {
      if(vlieg){vlieg=false;druk.clear()} reis=null; kam=plat; C.enabled=false; C2.enabled=true; const B=omvang();
      const m=B.getCenter(new T.Vector3()), r=w=='boven'?new T.Vector3(0,1,.0001):w=='iso'?new T.Vector3(-1,.8165,1):new T.Vector3(Math.sin(w*rad),0,-Math.cos(w*rad)); plat.up.set(0,1,0); plat.zoom=1; C2.target.copy(m); plat.position.copy(m).addScaledVector(r.normalize(),straal*1.6); plat.lookAt(m); plat.updateMatrixWorld();
      const x=new T.Vector3().setFromMatrixColumn(plat.matrixWorld,0), y=new T.Vector3().setFromMatrixColumn(plat.matrixWorld,1), q=new T.Vector3(); let a=0,b=0; for(let i=0;i<8;i++){q.set(i&1?B.max.x:B.min.x,i&2?B.max.y:B.min.y,i&4?B.max.z:B.min.z).sub(m); a=Math.max(a,Math.abs(q.dot(x))); b=Math.max(b,Math.abs(q.dot(y)))} hh=b*1.28; bb=a*1.12; past(); C2.update(); W.plat(true) }
    vuil=2; if(!stil&&bijPlat)bijPlat(w) };
  let vlieg=false, yaw=0, pitch=0, reis=null; const stuur={x:0,y:0}; const druk=new Set(), v=new T.Vector3(), E=new T.Euler(0,0,0,'YXZ');
  // andere schermverhouding (volledig scherm, telefoon gekanteld): de uitsnede van het gekozen formaat blijft gelijk, zonder formaat het grootste vierkant in het midden
  let verh=0, maat=null; const wijder=(f,k)=>2*Math.atan(Math.tan(f*rad/2)*k)/rad, deel=(a,b)=>Math.min(1,a/b), houd=a=>{ const oud=maat, k0=plat.top; maat=a; past(); if(!oud||Math.abs(oud-a)<1e-6)return; const b=verh||1, k=deel(oud,b)/deel(a,b); cam.fov=wijder(cam.fov,k); if(reis)reis.wijder(k); if(verh){plat.zoom*=plat.top/k0/k; plat.updateProjectionMatrix()} };
  const fov=()=>{const w=el.clientWidth,h=el.clientHeight; if(!w||!h)return; R.setSize(w,h); houd(w/h); cam.aspect=w/h; cam.updateProjectionMatrix(); passe(); vuil=2};
  // blad: het beeld C (deel van het scherm) verkleind tonen op plek P
  const passe=()=>{wek(); const w=el.clientWidth,h=el.clientHeight; if(!w||!h)return; for(const c of [cam,plat]) if(blad){const {C:c0,P:p,k}=blad; c.setViewOffset(w,h,(c0.x-p.x*k)*w,(c0.y-p.y*k)*h,w*k,h*k)} else if(c.view&&c.view.enabled)c.clearViewOffset()};
  const richt=()=>{E.setFromQuaternion(cam.quaternion); yaw=E.y; pitch=E.x};
  const ga=(pos,doel,hoek,direct)=>{aanzicht(''); bijPlat&&bijPlat('');const a=cam.position.clone(), b=C.target.clone(); let f=cam.fov; const p=P(pos), d=P(doel), stil=matchMedia('(prefers-reduced-motion:reduce)').matches; const zet=t=>{cam.position.lerpVectors(a,p,t); if(!direct&&t<1)cam.position.y+=Math.sin(Math.PI*t)*Math.min(12,a.distanceTo(p)*.12); C.target.lerpVectors(b,d,t); cam.fov=f+(hoek-f)*t; cam.updateProjectionMatrix(); cam.lookAt(C.target); richt()};
    if(direct||stil){zet(1);C.update();vuil=2}else reis={t:0,zet,wijder:k=>{f=wijder(f,k);hoek=wijder(hoek,k)}}};
  const modus=x=>{aanzicht(''); bijPlat&&bijPlat(''); vlieg=x; C.enabled=!x; druk.clear(); stuur.x=stuur.y=0; if(x)richt(); else {cam.getWorldDirection(v); C.target.copy(cam.position).addScaledVector(v,Math.max(4,Math.min(straal*1.5,cam.position.distanceTo(mid)))); C.update()} vuil=2};
  const T_={KeyW:'voor',ArrowUp:'voor',KeyS:'achter',ArrowDown:'achter',KeyA:'links',ArrowLeft:'links',KeyD:'rechts',ArrowRight:'rechts',KeyE:'op',Space:'op',KeyQ:'neer',ShiftLeft:'snel',ShiftRight:'snel'};
  const toets=(e,aan)=>{const k=T_[e.code]; if(!k||maakt||!vlieg||weg||(e.target.closest&&e.target.closest('button,select,input,a')&&e.code=='Space'))return; if(!el.contains(document.activeElement)&&document.activeElement!==document.body)return; e.preventDefault(); aan?druk.add(k):druk.delete(k)};
  addEventListener('keydown',e=>toets(e,true)); addEventListener('keyup',e=>druk.delete(T_[e.code])); addEventListener('blur',()=>druk.clear());
  let vast=null; const cv=R.domElement, vingers=new Map(), wijd=()=>{const [a,b]=[...vingers.values()]; return Math.hypot(a[0]-b[0],a[1]-b[1])}; cv.addEventListener('pointerdown',e=>{reis=null; cv.focus({preventScroll:true}); if(vlieg){vingers.set(e.pointerId,[e.clientX,e.clientY]); vast=vingers.size>1?null:[e.pointerId,e.clientX,e.clientY]; cv.setPointerCapture(e.pointerId)}});
  cv.addEventListener('pointermove',e=>{if(vlieg&&vingers.size==2&&vingers.has(e.pointerId)){const w=wijd(); vingers.set(e.pointerId,[e.clientX,e.clientY]); cam.getWorldDirection(v); cam.position.addScaledVector(v,(wijd()-w)*.06); vuil=2; return} if(!vlieg||!vast||vast[0]!=e.pointerId)return; const k=cam.fov*rad/el.clientHeight; yaw+=(e.clientX-vast[1])*k; pitch=Math.max(-1.5,Math.min(1.5,pitch+(e.clientY-vast[2])*k)); vast=[e.pointerId,e.clientX,e.clientY]; cam.quaternion.setFromEuler(E.set(pitch,yaw,0)); vuil=2});
  for(const t of['pointerup','pointercancel'])cv.addEventListener(t,e=>{vingers.delete(e.pointerId); const [r]=vingers; vast=vingers.size==1?[r[0],...r[1]]:null}); cv.addEventListener('wheel',e=>{if(vlieg){e.preventDefault(); cam.getWorldDirection(v); cam.position.addScaledVector(v,-Math.sign(e.deltaY)*Math.min(3,Math.abs(e.deltaY)*.02)); vuil=2}},{passive:false});
  C.addEventListener('change',()=>vuil=2); new ResizeObserver(()=>{if(!maakt)fov()}).observe(el); fov();
  let zicht=true; new IntersectionObserver(x=>{zicht=x[x.length-1].isIntersecting; vuil=2}).observe(el);
  // omgeving in de ruiten: kubusbeeld vanuit het hart van het gebouw, zonder het gebouw zelf
  const PM=new T.PMREMGenerator(R); let spiegelVuil=true, spiegelT=0, spiegelBeeld=null; const spiegel=nu=>{ if(!spiegelVuil||nu-spiegelT<(speelt?700:0))return; spiegelVuil=false; spiegelT=nu; const uitk=g.children.filter(k=>k.visible&&!groep.O.includes(k)), nat=W.verberg.slice(1).map(k=>[k,k.visible]); uitk.forEach(k=>k.visible=false); nat.forEach(([k])=>k.visible=false); const b=PM.fromScene(S,0,.1,900,{size:mobiel?256:512,position:new T.Vector3(mid.x,o.grond+3.2,mid.z)}); uitk.forEach(k=>k.visible=true); nat.forEach(([k,a])=>k.visible=a); S.environment=b.texture; spiegelBeeld&&spiegelBeeld.dispose(); spiegelBeeld=b; vuil=2 };
  // markiezen: de armen draaien om het scharnier onderaan, het doek vouwt mee tegen de gevel. In het model: x langs het raam, y naar binnen, z omhoog; bovenkant doek op z=0
  const doeken=[]; for(const k of groep.M)k.traverse(m=>{ if(!m.isInstancedMesh)return; const a=m.geometry.attributes.position, n=a.count, p=new Float32Array(n*3), M=new T.Matrix4(), v=new T.Vector3(), B=new T.Box3(); m.getMatrixAt(0,M); const s=v.setFromMatrixScale(M).x*m.matrixWorld.getMaxScaleOnAxis(); for(let i=0;i<n;i++){v.fromBufferAttribute(a,i);B.expandByPoint(v);v.toArray(p,i*3)}
    const doek=m.material.name!='creme', y0=B.max.y+(doek?.025:0)/s, z0=B.max.z-(doek?0:.045)/s, h=(z0-B.min.z)*s-(doek?.15:.017), d=(y0-B.min.y)*s-(doek?.025:.026); m.geometry.setAttribute('position',new T.BufferAttribute(p.slice(),3)); doeken.push({m,p,s,y0,z0,h,d,doek}) });
  let open=1, doelOpen=1; const vouw=()=>{ const e=open*open*(3-2*open), f=.035+.965*e; for(const {m,p,s,y0,z0,h,d,doek} of doeken){ const a=m.geometry.attributes.position, q=a.array; for(let i=0;i<q.length;i+=3){ const y=(p[i+1]-y0)*s+.025, z=(p[i+2]-z0)*s; if(!doek&&z>-.021)continue; const los=Math.min(0,z+h), u=-y/d, w=(z-los+h)/h, r=Math.hypot(u,w), t=Math.atan2(u,w)*f; q[i+1]=y0+(-d*r*Math.sin(t)-.025)/s; q[i+2]=z0+(h*r*Math.cos(t)-h+los)/s } a.needsUpdate=true } R.shadowMap.needsUpdate=true; vuil=2 };
  // staat het beeld stil, dan wordt het vanzelf verfijnd tot fotokwaliteit; bij de eerste beweging stopt dat
  
  let oud=performance.now(); const snel=new T.Vector3(); R.setAnimationLoop(nu=>{ const dt=Math.min(.05,(nu-oud)/1000); oud=nu; if(!zicht)return;
    if(maakt){maakt.beeld();return} if(!stijl&&hq)spiegel(nu);
    if(vuil>0||reis||speelt)wek(); else if(!stijl&&hq&&!blad&&traag<3){ stil+=dt; if(rust){ if(!rust.af){ if(nu-rustT>250)traag++; else if(traag)traag-=.2; rustT=nu; rust.af=rust.x.stap() } } else if(stil>.35){ const w=R.domElement.width,h=R.domElement.height; if(kam===plat)W.hoog(plat.top/plat.zoom); rustT=nu; rust={af:false,x:maakRender({R,S,cam:kam,zon,hemi,mid,straal:ls,stijl:0,tekenaar,W:w,H:h,uit:{x:0,y:0,w:1,h:1},n:mobiel?40:128,tegel:1e5,foto:F,grond:grond.material.color,direct:true})} } }
    if(toer||doelToer){ toer+=Math.sign(doelToer-toer)*Math.min(Math.abs(doelToer-toer),dt*.35); molenas.userData.hoek+=toer*dt; molenas.quaternion.setFromAxisAngle(molenas.userData.as,molenas.userData.hoek); wek(); R.shadowMap.needsUpdate=true; vuil=2 }
    if(open!=doelOpen){ wek(); open=doelOpen>open?Math.min(1,open+dt/1.5):Math.max(0,open-dt/1.5); vouw() }
    if(speelt){wek(); spiegelVuil=true; W.zet({uur:(W.nu.uur+dt*speelt)%24}); R.shadowMap.needsUpdate=true; vuil=2; meldTijd&&meldTijd(W.nu.uur)} if(W.beweegt()){W.tik(dt,R.domElement.height); vuil=2}
    if(kam===plat){ if(vuil>0){teken(); vuil--} return }
    if(reis){reis.t=Math.min(1,reis.t+dt/1.6); const t=reis.t; reis.zet(t*t*(3-2*t)); vuil=2; if(t>=1){reis=null; if(!vlieg)C.update()}}
    else if(vlieg){ const s=(druk.has('snel')?26:8)*Math.max(.7,Math.min(1.6,straal/30)), as=(a,b)=>(druk.has(a)?1:0)-(druk.has(b)?1:0); v.set(as('rechts','links')+stuur.x,0,as('achter','voor')+stuur.y).applyQuaternion(cam.quaternion); v.y+=as('op','neer'); snel.lerp(v.multiplyScalar(s),1-Math.exp(-dt*7));
      if(snel.lengthSq()>1e-4){cam.position.addScaledVector(snel,dt); vuil=2} const m=C.maxDistance*1.1; v.copy(cam.position).sub(mid); if(v.length()>m)cam.position.copy(mid).add(v.setLength(m)); }
    else C.update();
    if(cam.position.y<o.grond+.35){cam.position.y=o.grond+.35; vuil=2}
    if(vuil>0){ const d=cam.position.distanceTo(mid), nab=Math.max(.06,Math.min(2,(d-straal)*.25)); if(Math.abs(nab-cam.near)>.02*cam.near){cam.near=nab; cam.updateProjectionMatrix()} teken(); vuil--; } });
  R.shadowMap.needsUpdate=true; R.compile(S,cam);
  const zie=(f,aan)=>{wek(); spiegelVuil=true; groep[f].forEach(k=>k.visible=aan); R.shadowMap.needsUpdate=true; vuil=2};
  if(groep.C.length)zie('C',false); { const [p,d,h]=o.begin, k=Math.max(1,Math.min(2,1.15*el.clientHeight/el.clientWidth)); S.userData.thuis=[p.map((x,i)=>d[i]+(x-d[i])*k),d,h]; C.maxDistance=Math.max(C.maxDistance,1.15*Math.hypot(...p.map((x,i)=>(x-d[i])*k))); ga(...S.userData.thuis,true) }
  // HQ uit: minder beeldpunten, kleinere schaduwkaart, geen materiaalstructuur en geen verfijning in stilstand; een export krijgt altijd volle kwaliteit
  const foto=x=>{F.uFoto.value=x??(stijl||!hq?0:1); W.zet(); spiegelVuil=true}, vol=Math.min(devicePixelRatio,2), schaduw=zon.shadow.mapSize.x;
  const zetHq=x=>{ if(x==hq)return; wek(); hq=x; traag=0; R.setPixelRatio(hq?vol:Math.min(1,vol*.75)); zon.shadow.mapSize.setScalar(hq?schaduw:Math.min(1536,schaduw)); zon.shadow.map&&zon.shadow.map.dispose(); zon.shadow.map=null; R.shadowMap.needsUpdate=true; foto(); fov() };
  // render: n beelden optellen; per(aantal klaar), klaar()
  const maxTex=R.capabilities.maxTextureSize, render=({W:bw,H:bh,uit,mm,n,strook},per,klaar)=>{ wek(); if(!hq&&!stijl)foto(1); spiegel(1e12); reis=null; druk.clear(); if(kam===plat)W.hoog(plat.top/plat.zoom); C.enabled=C2.enabled=false; R.domElement.style.pointerEvents='none'; const pr=R.getPixelRatio(); W.tik(0,bh/uit.h); const X=maakRender({R,S,cam:kam,zon,hemi,mid,straal:ls,stijl,tekenaar,W:bw,H:bh,uit,mm,n,strook,tegel:Math.min(maxTex,mobiel?1500:2560),foto:F,grond:grond.material.color}); let af=false;
    maakt={beeld(){ if(af)return; af=X.stap(); per(af?1:X.deel); if(af)klaar() }}; return {blad:X.blad,tegels:X.tegels,sluit(){ X.weg(); maakt=null; if(!hq)foto(); R.domElement.style.pointerEvents=''; C.enabled=!vlieg&&kam===cam; C2.enabled=kam===plat; R.setPixelRatio(pr); fov() }} };
  const beeld={blad:b=>{blad=b&&{...b,k:b.C.w/b.P.w}; verh=b&&(b.C.w<.9999||b.C.h<.9999)?b.C.w*el.clientWidth/(b.C.h*el.clientHeight):0; passe(); vuil=2},scherm:()=>[R.domElement.width,R.domElement.height],maxPunten:mobiel?90e6:200e6,detail:x=>{tekenaar.det.value=x; vuil=2},vol:x=>{tekenaar.vol.value=x?1:0; vuil=2},stijl:n=>{wek(); stijl=STIJLEN.indexOf(n); foto(); if(!stijl)tekenaar.vrij(); vuil=2},aanzicht:w=>aanzicht(w),bij:f=>bijPlat=f,zijden:zijden.sort((a,b)=>{const c=x=>{const [p,d]=o.begin; return (p[0]-d[0])*Math.sin(x.a*rad)+(p[1]-d[1])*Math.cos(x.a*rad)};return c(b)-c(a)})};
  const licht={uur:()=>W.nu.uur,weer:()=>W.nu.weer,zet:x=>{wek(); spiegelVuil=true; W.zet(x); if(W.nu.weer=='regen'||W.nu.weer=='sneeuw')W.tik(.01,R.domElement.height); R.shadowMap.needsUpdate=true; vuil=2},speel:(x,f)=>{speelt=x; meldTijd=f}};
  return {beeld,render,licht,hq:zetHq,wieken:a=>{doelToer=a?1.15:0},markies:a=>{doelOpen=a?1:0; if(matchMedia('(prefers-reduced-motion:reduce)').matches){wek();open=doelOpen;vouw()}},ga:(...a)=>ga(...a),thuis:()=>ga(...S.userData.thuis),modus,zie,druk,stuur,heeft:f=>groep[f].length>0,info:()=>({plek:[cam.position.x,-cam.position.z,cam.position.y],doel:[C.target.x,-C.target.z,C.target.y],...R.info.render,delen:g.children.length,inst:g.children.filter(k=>k.isInstancedMesh||k.children.some(c=>c.isInstancedMesh)).length}),foto:()=>{teken();return cv.toDataURL('image/jpeg',.9)}};
}
