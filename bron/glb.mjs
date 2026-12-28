// node glb.mjs <ruw> <uit.glb>: vereenvoudigt, voegt samen per kleur, herhaalt onderdelen als instanties en comprimeert (meshopt)
import fs from 'node:fs';
import {Document,NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS,EXTMeshGPUInstancing} from '@gltf-transform/extensions';
import {meshopt} from '@gltf-transform/functions';
import {MeshoptSimplifier as S,MeshoptEncoder} from 'meshoptimizer';
const OPSCHRIFT=/letter|cijfer|tekst|gedicht|opschrift|jaartal|wijzers|[|](tableau|naam|neon|verfm|zwtm|inktgrijs)/i; // blijft precies: vereenvoudigen maakt kleine letters onleesbaar
await S.ready; await MeshoptEncoder.ready;
const [,,ruw,uit,fijn]=process.argv, FIJN=+fijn||.006, J=JSON.parse(fs.readFileSync(ruw+'.json')), B=fs.readFileSync(ruw+'.bin'), ab=B.buffer.slice(B.byteOffset,B.byteOffset+B.length);
const doc=new Document(), buf=doc.createBuffer(), sc=doc.createScene(), inst=doc.createExtension(EXTMeshGPUInstancing), mats={}, groep={}; let t0=0,t1=0;
const lin=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
const mat=k=>mats[k]??=(()=>{const c=k=='omgeving'?[.80,.79,.77]:(k=='patina'?[1,1,1]:J.kleuren[k]||[.6,.6,.6]), glas=k.startsWith('glas'), metaal={goud:.9,brons:.6}[k]||0;
  return doc.createMaterial(k).setBaseColorFactor([...c.slice(0,3).map(lin),1]).setRoughnessFactor(glas?.12:/water$/.test(k)?.08:metaal?.3:k.startsWith('lood')?.5:.88).setMetallicFactor(metaal).setDoubleSided(true)})();
const mesh=(naam,v,f,k,nr)=>doc.createMesh(naam).addPrimitive((nr?doc.createPrimitive().setAttribute('NORMAL',doc.createAccessor().setType('VEC3').setArray(nr).setBuffer(buf)):doc.createPrimitive()).setMaterial(mat(k)).setAttribute('POSITION',doc.createAccessor().setType('VEC3').setArray(v).setBuffer(buf)).setIndices(doc.createAccessor().setType('SCALAR').setArray(f).setBuffer(buf)));
function zacht(v,f,hoek=48){ // zachte normalen, met een scherpe rand waar vlakken meer dan <hoek> graden knikken
  const n=f.length/3, N=[], van=[], bij=Array.from({length:v.length/3},()=>[]), c=Math.cos(hoek*Math.PI/180), uv=[], un=[], uf=new Uint32Array(f.length), al=new Map();
  for(let i=0;i<n;i++){ const [a,b,d]=[0,1,2].map(j=>[0,1,2].map(k=>v[3*f[3*i+j]+k])), p=b.map((x,k)=>x-a[k]), q=d.map((x,k)=>x-a[k]), m=[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]]; N.push([m,Math.hypot(...m)||1e-12]); for(let j=0;j<3;j++)bij[f[3*i+j]].push(i) }
  for(let i=0;i<n;i++)for(let j=0;j<3;j++){ const p=f[3*i+j], [m,l]=N[i], s=[0,0,0]; for(const t of bij[p]){ const [o,r]=N[t]; if((m[0]*o[0]+m[1]*o[1]+m[2]*o[2])/(l*r)>=c)for(let k=0;k<3;k++)s[k]+=o[k] }
    const h=Math.hypot(...s)||1, z=s.map(x=>x/h), sl=p+'|'+z.map(x=>Math.round(x*200)); let q=al.get(sl); if(q===undefined){ q=uv.length/3; al.set(sl,q); uv.push(v[3*p],v[3*p+1],v[3*p+2]); un.push(...z); van.push(p) } uf[3*i+j]=q }
  return [new Float32Array(uv),uf,new Float32Array(un),van] }
function trs(m){ // null als het geen zuivere draaiing + verplaatsing is
  const r=[0,1,2].map(i=>m[i].slice(0,3)), d=r[0][0]*(r[1][1]*r[2][2]-r[1][2]*r[2][1])-r[0][1]*(r[1][0]*r[2][2]-r[1][2]*r[2][0])+r[0][2]*(r[1][0]*r[2][1]-r[1][1]*r[2][0]);
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){const s=r[0][i]*r[0][j]+r[1][i]*r[1][j]+r[2][i]*r[2][j]; if(Math.abs(s-(i==j))>2e-3)return null}
  if(d<0)return null; const [[a,b,c],[e,f,g],[h,i,j]]=r, w=1+a+f+j; let q;
  if(w>1e-3){const s=2*Math.sqrt(w);q=[(i-g)/s,(c-h)/s,(e-b)/s,s/4]}else if(a>f&&a>j){const s=2*Math.sqrt(1+a-f-j);q=[s/4,(b+e)/s,(c+h)/s,(i-g)/s]}
  else if(f>j){const s=2*Math.sqrt(1+f-a-j);q=[(b+e)/s,s/4,(g+i)/s,(c-h)/s]}else{const s=2*Math.sqrt(1+j-a-f);q=[(c+h)/s,(g+i)/s,s/4,(e-b)/s]}
  const l=Math.hypot(...q); return {t:[m[0][3],m[1][3],m[2][3]],q:q.map(x=>x/l)}}
for(const d of J.delen){
  let v=new Float32Array(ab,d.v,d.nv*3), f=new Uint32Array(ab,d.f,d.nf*3); t0+=d.nf*d.m.length;
  if(d.nf>40&&d.fase!='O'&&d.fase!='M'&&!OPSCHRIFT.test(d.naam+'|'+d.kleur)){ let e=FIJN; for(;;){ const r=S.simplify(f,v,3,0,e,['ErrorAbsolute'])[0]; if(r.length>=3) f=r; if(f.length/3*d.m.length<60000||e>=FIJN*2) break; e*=1.42 } }
  if(!f.length) continue;
  let kl=null; { const c=d.c===undefined?null:new Float32Array(ab,d.c,d.nv*3), n=new Int32Array(v.length/3).fill(-1), w=[], u=[]; f=f.map(i=>{ if(n[i]<0){n[i]=w.length/3; w.push(v[3*i],v[3*i+1],v[3*i+2]); if(c)for(let j=0;j<3;j++)u.push((c[3*i+j]/65535)**2)} return n[i]}); v=new Float32Array(w); if(c)kl=u }
  let nr=null; if(d.glad){ let bij; [v,f,nr,bij]=zacht(v,f); if(kl)kl=Float32Array.from(bij.flatMap(i=>[kl[3*i],kl[3*i+1],kl[3*i+2]])) }
  if(kl){ const m=mesh(d.naam,v,f,d.kleur,nr); m.listPrimitives()[0].setAttribute('COLOR_0',doc.createAccessor().setType('VEC3').setArray(Float32Array.from(kl)).setBuffer(buf)); sc.addChild(doc.createNode(d.fase+'|'+d.naam).setMesh(m)); t1+=f.length/3; continue }
  t1+=f.length/3*d.m.length; const T=d.m.map(trs), herhaal=(d.fase=='M'||d.m.length>=4&&f.length/3*d.m.length>3000)&&T.every(Boolean);
  if(herhaal){ const P=new Float32Array(T.flatMap(x=>x.t)), Q=new Float32Array(T.flatMap(x=>x.q));
    sc.addChild(doc.createNode(d.fase+'|'+d.naam).setMesh(mesh(d.naam,v,f,d.kleur,nr)).setExtension('EXT_mesh_gpu_instancing',inst.createInstancedMesh().setAttribute('TRANSLATION',doc.createAccessor().setType('VEC3').setArray(P).setBuffer(buf)).setAttribute('ROTATION',doc.createAccessor().setType('VEC4').setArray(Q).setBuffer(buf)))) }
  else { const g=groep[d.fase+'|'+d.kleur+(nr?'~':'')]??={v:[],f:[],nr:[],n:0,k:d.kleur};
    for(const m of d.m){ const w=new Float32Array(v.length); for(let i=0;i<v.length;i+=3)for(let a=0;a<3;a++) w[i+a]=m[a][0]*v[i]+m[a][1]*v[i+1]+m[a][2]*v[i+2]+m[a][3]; g.v.push(w); if(nr){ const u=new Float32Array(nr.length); for(let i=0;i<u.length;i+=3)for(let a=0;a<3;a++) u[i+a]=m[a][0]*nr[i]+m[a][1]*nr[i+1]+m[a][2]*nr[i+2]; g.nr.push(u) } g.f.push(f.map(i=>i+g.n)); g.n+=v.length/3 } } }
const plak=(L,C)=>{const o=new C(L.reduce((s,x)=>s+x.length,0));let i=0;for(const x of L){o.set(x,i);i+=x.length}return o};
for(const [n,g] of Object.entries(groep)) sc.addChild(doc.createNode(n).setMesh(mesh(n,plak(g.v,Float32Array),plak(g.f,Uint32Array),g.k,g.nr.length?plak(g.nr,Float32Array):null)));
await doc.transform(meshopt({encoder:MeshoptEncoder,level:'high',quantizePosition:16}));
await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder}).write(uit,doc);
console.log(uit.split('/').pop(),`${(t0/1e3)|0}k -> ${(t1/1e3)|0}k driehoeken, ${sc.listChildren().length} tekenopdrachten, ${(fs.statSync(uit).size/1e6).toFixed(1)} MB`);
