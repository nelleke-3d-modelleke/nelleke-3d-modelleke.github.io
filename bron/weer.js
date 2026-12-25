// Weer en tijd van de dag: echte zonnestand in Bergen op Zoom (1 mei, zomertijd), lucht, wolken, regen, sneeuw, mist, verlichte ramen.
import * as T from 'three';
const rad=Math.PI/180, L=(a,b,t)=>a+(b-a)*t, K=h=>new T.Color(h);
export function zonnestand(uur){ const br=51.495*rad, dc=15*rad, H=(uur-13.66)*15*rad, h=Math.asin(Math.sin(br)*Math.sin(dc)+Math.cos(br)*Math.cos(dc)*Math.cos(H)); return [Math.atan2(-Math.sin(H)*Math.cos(dc),Math.sin(dc)*Math.cos(br)-Math.cos(dc)*Math.sin(br)*Math.cos(H)),h] }
// zonshoogte: zenit, horizon, zonkleur, zonsterkte, hemellicht, sterkte
const STAND=[[-14,0x060b18,0x111b30,0x9db8e8,1.0,0x6f8cc4,.85],[-7,0x101b3a,0x3a4263,0x9db8e8,.6,0x7a92c6,1.1],[-2,0x263b68,0xb5745c,0xff8a4a,0,0xa39dc0,1.6],[2,0x3f5f94,0xeea060,0xff9a50,1.6,0xc4bccb,1.6],[10,0x4a80bb,0xecd2ae,0xffcf98,2.6,0xd3dcea,1.8],[28,0x4384c6,0xc9dcea,0xfff1dc,3.4,0xdcebf7,2.1],[90,0x3c7cc2,0xc9dcea,0xfff4e4,3.5,0xdcebf7,2.1]];
const WEER={zon:{dek:.28,zon:1,hemel:1,grijs:0,mist:[260,760]},wolken:{dek:.95,zon:.16,hemel:1.08,grijs:.85,mist:[200,650]},mist:{dek:1,zon:.05,hemel:1,grijs:1,mist:[4,95]},regen:{dek:1,zon:.05,hemel:.78,grijs:1,mist:[30,330],nat:1},sneeuw:{dek:1,zon:.1,hemel:.86,grijs:.95,mist:[25,260],sneeuw:1}};
const RUIS='float hs(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float rs(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}';
export function maakWeer({S,zon,hemi,mid,straal,draai,grond}){
  const U={uSneeuw:{value:0},uNat:{value:0},uLicht:{value:0}};
  // alle materialen: sneeuw op wat naar boven kijkt, natte vlakken, licht achter de ramen
  const pas=m=>{ if(m.userData.weer||!m.isMeshStandardMaterial)return; m.userData.weer=1; const n=m.name||'', soort=n.startsWith('glas')?1:n=='lamp'?2:n=='led'?3:0; m.customProgramCacheKey=()=>'weer'+soort+(n=='water'); m.onBeforeCompile=s=>{ Object.assign(s.uniforms,U);
    s.vertexShader='varying vec3 vWp;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvWp=(modelMatrix*wq).xyz;');
    s.fragmentShader='varying vec3 vWp; uniform float uSneeuw,uNat,uLicht;\n'+RUIS+'\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      vec3 nW=inverseTransformDirection(normal,viewMatrix);
      ${n=='water'?'':'float sn=uSneeuw*smoothstep(.42,.7,nW.y+.22*(rs(vWp*2.3)-.5)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.88,.93),sn); roughnessFactor=mix(roughnessFactor,.95,sn);'}
      float na=uNat*(.45+.55*smoothstep(.1,.8,nW.y)); diffuseColor.rgb*=1.-.38*na; roughnessFactor=mix(roughnessFactor,.32,na*.8);
      ${['','totalEmissiveRadiance+=uLicht*vec3(1.,.58,.24)*(.12+1.25*smoothstep(.42,.6,rs(vWp*.42+3.)));','totalEmissiveRadiance+=uLicht*vec3(1.,.72,.4)*3.2;','totalEmissiveRadiance+=uLicht*(diffuse*2.+vec3(.5));'][soort]}`) }; m.needsUpdate=true };
  S.traverse(o=>{if(o.isMesh)[].concat(o.material).forEach(pas)});
  const D={plat:{value:0},hh:{value:1},uZen:{value:K(0)},uHor:{value:K(0)},uZon:{value:new T.Vector3()},uZk:{value:K(0)},uDek:{value:0},uNacht:{value:0},uWk:{value:K(0)},uWs:{value:K(0)}};
  const koepel=new T.Mesh(new T.SphereGeometry(1,48,32),new T.ShaderMaterial({side:T.DoubleSide,depthWrite:false,depthTest:false,uniforms:D,vertexShader:'varying vec3 d;uniform float plat,hh;void main(){if(plat>.5){vec2 q=position.xy*3.;gl_Position=vec4(q,1.,1.);q=(q-projectionMatrix[3].xy)/vec2(projectionMatrix[0][0],projectionMatrix[1][1])/hh;d=transpose(mat3(viewMatrix))*vec3(q.x*.42,q.y*.42+.3,-1.);return;}d=position;vec4 p=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);gl_Position=p.xyww;}',
    fragmentShader:'varying vec3 d;uniform vec3 uZen,uHor,uZon,uZk,uWk,uWs;uniform float uDek,uNacht;'+RUIS+`float fb(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*rs(p);p=p*2.07+7.;a*=.5;}return s;}
    void main(){vec3 v=normalize(d);float h=max(v.y,0.);vec3 c=mix(uHor,uZen,pow(h,.55));float z=max(dot(v,uZon),0.);
    if(v.y>0.){vec3 q=floor(v*210.);float st=step(.9975,hs(q))*smoothstep(.48,.1,length(fract(v*210.)-.5));c+=uNacht*st*smoothstep(0.,.25,v.y)*1.1;}
    c+=uZk*(pow(z,900.)*3.*step(.0,v.y)+pow(z,24.)*.22+pow(z,5.)*.08)*(1.-uDek*.95);
    vec2 w=v.xz/(h+.16);float f=fb(vec3(w*1.5,1.7));float k=smoothstep(.78-.62*uDek,1.02-.55*uDek,f)*smoothstep(.0,.16,v.y);
    c=mix(c,mix(uWs,uWk,smoothstep(.25,.75,fb(vec3(w*1.5+uZon.xz*.12,1.7)))),k*.92);
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`})); koepel.renderOrder=-10; koepel.frustumCulled=false; S.background=null; S.add(koepel); S.fog=new T.Fog(0,250,700);
  // neerslag: vaste wolk deeltjes die met de camera meeloopt
  const N=9000, B=[34,24,34], bas=new Float32Array(N*6), eind=new Float32Array(N*2); for(let i=0;i<N;i++){const r=[Math.random(),Math.random(),Math.random()]; bas.set([...r,...r],i*6); eind[i*2+1]=1}
  const G=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(bas,3)).setAttribute('eind',new T.BufferAttribute(eind,1)), pU={uT:{value:0},uK:{value:K(0)},uPx:{value:1}}, wrap='vec3 b=vec3(34.,24.,34.);vec3 p=mod(position*b+VAL-cameraPosition,b)-.5*b;';
  const regen=new T.LineSegments(G,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:pU,vertexShader:'attribute float eind;uniform float uT;varying float a;void main(){'+wrap.replace('VAL','vec3(1.2,-19.,.4)*uT*(1.+.0*position.x)')+'p+=eind*vec3(.03,-.5,.01);a=smoothstep(17.,5.,length(p))*(1.-eind*.6);gl_Position=projectionMatrix*viewMatrix*vec4(p+cameraPosition,1.);}',fragmentShader:'uniform vec3 uK;varying float a;void main(){gl_FragColor=vec4(uK,a*.5);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));
  const vlok=new T.Points(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(bas.filter((_,i)=>i%6<3),3)),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:pU,vertexShader:'uniform float uT,uPx;varying float a;void main(){'+wrap.replace('VAL','vec3(.5,-1.5,.2)*uT+vec3(sin(uT*.9+position.y*40.),0.,cos(uT*.7+position.x*40.))*.5')+'vec4 q=viewMatrix*vec4(p+cameraPosition,1.);a=smoothstep(17.,8.,length(p))*smoothstep(.5,1.5,length(p));gl_PointSize=clamp(uPx*.045/max(.5,-q.z),1.5,14.);gl_Position=projectionMatrix*q;}',fragmentShader:'uniform vec3 uK;varying float a;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(uK,a*.9*smoothstep(.5,.2,r));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));
  for(const o of [regen,vlok]){o.frustumCulled=false;o.visible=false;o.renderOrder=20;S.add(o)}
  const nu={uur:14,weer:'zon'}, A=new T.Color(), C2=new T.Color(), stil=matchMedia('(prefers-reduced-motion:reduce)').matches;
  function zet(o={}){ Object.assign(nu,o); const w=WEER[nu.weer], [az,h]=zonnestand(nu.uur), hg=h/rad; let i=0; while(i<STAND.length-2&&hg>STAND[i+1][0])i++; const a=STAND[i], b=STAND[i+1], t=Math.max(0,Math.min(1,(hg-a[0])/(b[0]-a[0]))), kl=j=>K(a[j]).lerp(C2.set(b[j]),t);
    const nacht=Math.max(0,Math.min(1,(-hg-1)/8)), maan=hg<-2, la=(maan?(200*rad):az)+draai*rad, lh=maan?38*rad:Math.max(h,1.5*rad), r=new T.Vector3(Math.sin(la)*Math.cos(lh),Math.sin(lh),-Math.cos(la)*Math.cos(lh));
    zon.position.copy(mid).addScaledVector(r,straal*3); zon.color.copy(kl(3)); zon.intensity=L(a[4],b[4],t)*w.zon;
    hemi.color.copy(kl(5)); hemi.intensity=L(a[6],b[6],t)*w.hemel; hemi.groundColor.set(0xa89d8e).lerp(A.set(nu.weer=='sneeuw'?0xc4ccd6:0xe8bb94),nu.weer=='sneeuw'?.7:nacht); if(nacht)hemi.groundColor.multiplyScalar(1+.35*nacht);
    const zen=kl(1), hor=kl(2), lum=c=>.3*c.r+.59*c.g+.11*c.b, gr=(c,k)=>c.lerp(A.setRGB(1,1.03,1.08).multiplyScalar(lum(c)*(nu.weer=='regen'?.8:1.05)),k); gr(hor,w.grijs); gr(zen,w.grijs); if(w.grijs)zen.lerp(hor,.55*w.grijs);
    const helder=L(1.35,.9,nacht); D.uZen.value.copy(zen).multiplyScalar(helder); D.uHor.value.copy(hor).multiplyScalar(helder); D.uZon.value.copy(r); D.uZk.value.copy(zon.color).multiplyScalar(maan?.35:hg<-1?.2:1); D.uDek.value=w.dek; D.uNacht.value=nacht*(1-w.grijs);
    D.uWk.value.copy(hor).lerp(A.set(0xffffff),.55*(1-nacht)*(1-w.grijs)).multiplyScalar(w.grijs?1.12*helder:1.3*helder); D.uWs.value.copy(zen).lerp(hor,.6).multiplyScalar(w.grijs?.86*helder:helder);
    S.fog.color.copy(D.uHor.value); S.fog.near=w.mist[0]; S.fog.far=w.mist[1]; U.uSneeuw.value=w.sneeuw||0; U.uNat.value=w.nat||0; U.uLicht.value=Math.max(Math.max(0,Math.min(1,(6-hg)/10)),w.grijs>.9&&nu.weer!='sneeuw'?.25:0);
    regen.visible=!!w.nat&&!D.plat.value; vlok.visible=!!w.sneeuw&&!D.plat.value; pU.uK.value.copy(D.uHor.value).lerp(A.set(0xffffff),w.sneeuw?.75:.45).multiplyScalar(L(1.1,.55,nacht)); zon.castShadow=zon.intensity>.02; }
  return {nu,zet,hoog:x=>{D.hh.value=x},verberg:[koepel,regen,vlok],plat:a=>{D.plat.value=a?1:0;zet()},beweegt:()=>!stil&&(regen.visible||vlok.visible),tik:(dt,px)=>{pU.uT.value+=dt; pU.uPx.value=px}};
}
