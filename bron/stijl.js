// Tekenstijlen: maakt van het 3D-beeld een potloodtekening, inkttekening, blauwdruk, aquarel, zeefdruk (ook in Bergs rood en groen), lijntekening of markerschets.
import * as T from 'three';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
export const STIJLEN=['foto','potlood','inkt','blauwdruk','aquarel','zeefdruk','bergs','lijnen','marker'];
const vs='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', M=(uniforms,fragmentShader)=>new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms,vertexShader:vs,fragmentShader});
export function maakStijl({R,S,verberg}){
  const det={value:.6}, vol={value:0}; // vol: beeldvullend, zonder vervagende papierrand
  const zwevend=R.extensions.has('EXT_color_buffer_float')?T.FloatType:T.HalfFloatType;
  // normaal + diepte van elk beeldpunt
  const gM=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:'varying vec3 p;void main(){vec3 transformed=position;\n#include <project_vertex>\np=mvPosition.xyz;}',fragmentShader:'varying vec3 p;void main(){vec3 n=normalize(cross(dFdx(p),dFdy(p)));gl_FragColor=vec4(n,-p.z);}'});
  // lijnen: r = omtrek, g = knik in het vlak, b = lucht
  const eM=M({g:{value:null},px:{value:new T.Vector2()},pr:{value:new T.Vector4()},dik:{value:1},det:{value:.6}},`varying vec2 u;uniform sampler2D g;uniform vec2 px;uniform vec4 pr;uniform float dik;
    vec3 P(vec2 q,float z){vec2 s=(q*2.-1.+pr.zw)*pr.xy;return isOrthographic?vec3(s,-z):vec3(s*z,-z);}
    vec3 zij(vec2 o){vec3 t=vec3(0.);for(int i=1;i<6;i++){vec4 b=texture2D(g,u+o*px*dik*float(i)*.85);if(b.w>-4e4)t+=b.xyz;}return t/max(length(t),.01);}
    void main(){vec4 a=texture2D(g,u);bool la=a.w<-4e4;float om=0.,kn=0.,lu=la?1.:0.;vec3 pa=P(u,a.w);vec3 n1,n2,n3,n4,na=a.xyz;if(glad>.5){n1=zij(vec2(1,0));n2=zij(vec2(-1,0));n3=zij(vec2(0,1));n4=zij(vec2(0,-1));na=normalize(n1+n2+n3+n4+.001);}float w=(isOrthographic?1.:max(a.w,.1))*pr.y*2.*px.y*dik;
    for(int i=0;i<12;i++){if(i>3&&dik<1.7)break;vec2 o=i==0?vec2(1,0):i==1?vec2(0,1):i==2?vec2(-1,0):i==3?vec2(0,-1):i==4?vec2(.7,.7):i==5?vec2(-.7,.7):i==6?vec2(-.7,-.7):i==7?vec2(.7,-.7):i==8?vec2(.45,0):i==9?vec2(0,.45):i==10?vec2(-.45,0):vec2(0,-.45);vec2 q=u+o*px*dik*.75;vec4 b=texture2D(g,q);bool lb=b.w<-4e4;
      if(la!=lb){om=1.;continue;}if(la)continue;vec3 e=P(q,b.w)-pa;float d=min(abs(dot(a.xyz,e)),abs(dot(b.xyz,e)));if(glad>.5&&glad<1.5)d=abs(dot(na,e));if(glad>1.5)d=min(d,abs(dot(na,e)));float gr=pow(6.5,(.6-det)*(det<.6?.75:2.));om=max(om,glad>1.5?smoothstep((.02+w*.3)*gr,(.035+w*.6)*gr,d):smoothstep((.1+w*2.)*gr,(.3+w*5.)*gr,d));kn=max(kn,smoothstep(.12,.6,1.-dot(a.xyz,b.xyz)));}if(glad>.5&&!la){float kg=1.-min(dot(n1,n2),dot(n3,n4));kg=glad>1.5?smoothstep(.24,.4,kg):smoothstep(.16,.34,kg);kn=glad>1.5?smoothstep(.15,.4,kn)*kg:kg;}kn*=det<.6?.42+.58*det/.6*det/.6:1.+(det-.6)*1.1;
    gl_FragColor=vec4(om,kn,lu,1.);}`.replaceAll('isOrthographic','(plat>.5)').replace('uniform float dik;','uniform float dik,plat,det,glad;')); eM.uniforms.plat={value:0}; eM.uniforms.glad={value:0};
  const sM=M({c:{value:null},e:{value:null},maat:{value:new T.Vector2()},vak:{value:new T.Vector4()},un:{value:1},s:{value:1},det,vol},`varying vec2 u;uniform sampler2D c,e;uniform vec2 maat;uniform vec4 vak;uniform float un;uniform int s;uniform float det,vol;
    float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float r(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float r4(vec2 p){return r(p)*.5+r(p*2.1+5.)*.27+r(p*4.3+9.)*.15+r(p*8.7)*.08;}
    vec3 tm(vec3 x){x*=.72;x=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);return pow(x,vec3(1./2.2));}
    vec3 K(vec2 q){return tm(texture2D(c,q).rgb);}
    float lum(vec3 x){return dot(x,vec3(.3,.59,.11));}
    float arc(vec2 p,float a,float f,float z){float k=cos(a),l=sin(a);vec2 q=vec2(k*p.x+l*p.y,-l*p.x+k*p.y);float w=r(vec2(q.x*.012,q.y*.05)+z)*1.6+r(q*.09+z)*.35;float b=abs(fract(q.y*f+w*.55)-.5)*2.;return smoothstep(.42,.95,b)*(.45+.55*smoothstep(.25,.6,r(vec2(q.x*.035,floor(q.y*f+w*.55)*7.3+z))));}
    vec3 kuw(vec2 q,float st){vec3 best=vec3(0);float m=1e9;for(int k=0;k<4;k++){vec2 d=vec2(k<2?1.:-1.,(k==0||k==2)?1.:-1.);vec3 a=vec3(0),b=vec3(0);for(int i=0;i<3;i++)for(int j=0;j<3;j++){vec3 x=K(q+vec2(i,j)*d*st/vak.zw);a+=x;b+=x*x;}a/=9.;b=abs(b/9.-a*a);float v=b.x+b.y+b.z;if(v<m){m=v;best=a;}}return best;}
    void main(){vec2 g0=(vak.xy+u*vak.zw)/maat;vec2 p=g0*maat/un;vec2 wb=(vec2(r(p*.045),r(p*.045+40.))-.5)*2.2*un/vak.zw;
    vec3 E=texture2D(e,u+(s==2||s==3||(s>4&&s<8)?wb*.0:wb)).rgb,E2=texture2D(e,u-wb*1.3+vec2(.8,-.5)*un/vak.zw).rgb;float gf=pow(5.,(.6-det)*1.6);vec3 C=det<.5?kuw(u,un*(1.+(.5-det)*4.5)):K(u);float L=lum(C),d=1.-L,lu=E.b,kor=r(p*1.7)*.6+r(p*.8+7.)*.4;
    vec2 rd=min(g0,1.-g0)*maat/un;float rand=smoothstep(6.,46.,min(rd.x,rd.y)+(r4(p*.03)-.5)*46.);if(vol>.5)rand=1.;vec3 o;
    if(s==1){float t=pow(clamp(d*1.2,0.,1.),1.55)*(1.-lu*.93);float in_=t*.34*(.55+.9*kor);
      float hv=min(1.25,.35+det*1.08);in_+=hv*arc(p,.72,.2,1.)*smoothstep(.2,.5,t)*.34+hv*arc(p,-.5,.22,5.)*smoothstep(.42,.72,t)*.36+hv*arc(p,1.5,.24,9.)*smoothstep(.62,.9,t)*.4;
      in_+=lu*arc(p,.35,.12,3.)*.06;float li=max(max(E.r,E.g*.62),max(E2.r*.45,E2.g*.2))*(.6+.55*kor);in_=clamp(max(in_,li*.95)+in_*li*.3,0.,1.)*rand;
      o=mix(vec3(.972,.966,.95)-.022*(kor-.5),vec3(.15,.15,.17),in_);}
    else if(s==2){float t=d*(1.-lu);float in_=max(E.r,E.g*.85);in_=mix(in_,smoothstep(.22,.55,in_),step(1.7,un));in_=max(in_,smoothstep(.8,.86,t));float ho=.55+(.6-det)*.3;in_=max(in_,step(.12,det)*smoothstep(.35,.7,arc(p,.785,.2,2.))*smoothstep(ho,ho+.05,t));in_=max(in_,step(.3,det)*smoothstep(.35,.7,arc(p,-.785,.2,4.))*smoothstep(.7,.74,t));o=mix(vec3(.99,.985,.97),vec3(.05,.06,.08),clamp(in_,0.,1.));}
    else if(s==3){vec2 q=abs(fract(p/20.)-.5)*20.,Q=abs(fract(p/100.)-.5)*100.;float ra=max(smoothstep(9.2,9.9,max(q.x,q.y))*.07,smoothstep(49.,49.8,max(Q.x,Q.y))*.13);float t=d*(1.-lu);
      float in_=max(E.r,E.g*.6)*(.82+.25*kor);in_=max(in_,arc(p,.785,.17,2.)*smoothstep(.5,.75,t)*.4*det);o=mix(vec3(.055,.215,.41)*(1.+.16*(r4(p*.02)-.5)+.06*(kor-.5)),vec3(.93,.96,1.),clamp(in_+ra,0.,1.));}
    else if(s==4){vec2 vl=(vec2(r4(p*.035),r4(p*.035+60.))-.5)*9.*un/vak.zw;vec3 k=kuw(u+vl*.6,1.7*un*gf);float g=lum(k);k=mix(vec3(g),k,1.45);k=mix(k,vec3(1),.16+.1*lu);float b=r4(p*.012+3.),b2=r4(p*.05);k=mix(k,vec3(1.),smoothstep(.45,.85,b)*.34);k*=1.-.2*(b2-.45);
      vec3 E3=texture2D(e,u+wb*2.).rgb;k*=1.-.16*max(E3.r,E3.g*.4);k=1.-(1.-k)*(.9+.24*(kor-.5));float li=max(E.r*.55,E.g*.26)*(.55+.6*kor);k=mix(k,vec3(.2,.19,.22),li);o=mix(vec3(.985,.978,.96),k*vec3(1.,.992,.975),rand)-.02*(kor-.5);}
    else if(s==6){ // twee inkten, rood en groen; over elkaar gedrukt worden ze bijna zwart
      vec3 k=kuw(u,1.3*un*gf);float g=lum(k)+(kor-.5)*.02,f=.012;vec3 a=vec3(.985,.965,.915),ro=vec3(.80,.115,.13),gr=vec3(.02,.40,.25),n=vec3(.085,.115,.09);
      float warm=smoothstep(.012,.03,k.r-max(k.g,k.b)*1.02);vec3 ink=mix(gr,ro,warm);
      vec2 rq=mat2(.866,.5,-.5,.866)*p/5.2;float pt=length(fract(rq)-.5);float dek=1.-smoothstep(.45,.70,g);float ras=1.-smoothstep(.0,.07,pt-(.16+.5*dek));
      o=mix(a,ink,smoothstep(.72+f,.72-f,g)*ras);o=mix(o,ink,smoothstep(.47+f,.47-f,g));o=mix(o,n,smoothstep(.23+f,.23-f,g));
      float lp=1.-smoothstep(.0,.07,pt-(.08+.40*smoothstep(.25,1.05,g0.y)));o=mix(o,mix(a,gr,.62*lp),lu);
      o=mix(o,n,max(E.r,E.g*.35));o=mix(o,a,.06*step(.82,kor));}
    else if(s==7){ // c bevat hier alleen zon (1) of schaduw (0)
      float zz=0.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)zz+=min(1.,texture2D(c,u+vec2(i,j)*1.1*un/vak.zw).r)/9.;float sch=(1.-smoothstep(.40,.55,zz))*(1.-lu);o=mix(vec3(1.),vec3(.66),sch);
      o=mix(o,vec3(.13),max(smoothstep(.1,.8,E.r),smoothstep(.1,.8,E.g)*.85));}
    else if(s==8){ // brede streken die over de lijn schieten, lagen over elkaar, pen en witte gelpen
      vec3 pap=vec3(.992,.99,.982);o=pap;
      {float bw=30.,len=88.; // vegen van een kleur, los van de vlakken
        for(int k=0;k<2;k++){float hk=k==0?.42:.74;vec2 ri=vec2(cos(hk),sin(hk)),dw=vec2(-ri.y,ri.x);float y=dot(p,dw)/bw+(r(p*.01+float(k)*9.)-.5)*.22,id=floor(y)+float(k)*50.,fy=fract(y),x=dot(p,ri)/len+h(vec2(id,3.))*3.+(r(vec2(dot(p,dw)*.35,id*7.))-.5)*.13,sid=floor(x),fx=fract(x),j=h(vec2(id,sid+11.));vec3 C2=vec3(0.);float n=0.;
          for(int i=0;i<5;i++){vec2 q=u+(-dw*(fy-.5)*bw-ri*(fx-.1-.2*float(i))*len)*un/vak.zw;float w=1.-texture2D(e,q).b;C2+=K(q)*w;n+=w;}
          C2/=max(n,.01);float g=lum(C2),sat=(max(C2.r,max(C2.g,C2.b))-min(C2.r,min(C2.g,C2.b)))/max(g,.05);vec3 kl=clamp(mix(vec3(1.),C2/max(g,.04),2.25),.12,1.75)*vec3(1.,.87,.97);
          float droog=smoothstep(.25,.75,r(vec2(dot(p,ri)*.02,dot(p,dw)*1.1)+id)),rnd=smoothstep(.84,.97,abs(fy-.5)*2.);
          float vul=step(1.9,n)*smoothstep(.10,.24,sat)*step(k==0?.07:.66,j);vec3 v=clamp(kl*(g>.5?1.:g>.28?.86:.68),0.,1.);v*=1.-.12*rnd;o*=mix(vec3(1.),v,vul*(k==0?.92-.16*droog:.5-.2*droog));
          if(k==0){vec2 pc=p-vec2(.5,.6)*maat/un;float bd=step(abs(dot(pc,ri)),(.33+.12*h(vec2(id,71.)))*maat.x/un)*step(abs(floor(dot(pc,dw)/bw)*bw),.27*maat.y/un);vec3 lc=mix(vec3(.16,.70,.83),vec3(.99,.76,.20),step(.8,h(vec2(id,5.))));lc*=1.-.12*rnd;o=mix(o,lc,lu*bd*(1.-vul)*(.80-.22*droog));}}
        float a2=-.95;vec2 r2=vec2(cos(a2),sin(a2)),d2=vec2(-r2.y,r2.x);float y=dot(p,d2)/15.+(r(p*.012+9.)-.5)*.5,id=floor(y);vec2 q=u+r2*(h(vec2(id,20.))-.5)*22.*un/vak.zw;float t=smoothstep(.36,.33,lum(kuw(q,2.4*un*gf)))*(1.-texture2D(e,q).b);
        o*=mix(vec3(1.),vec3(.60,.58,.70)*(1.-.12*smoothstep(.8,.97,abs(fract(y)-.5)*2.)),t*(.85-.2*smoothstep(.25,.75,r(vec2(dot(p,r2)*.02,dot(p,d2)*1.1)+id))));}
      o=min(o,1.);vec3 Eb=texture2D(e,u+wb*1.6+vec2(1.6,-1.2)*un/vak.zw).rgb,W=texture2D(e,u+vec2(-2.4,2.6)*un/vak.zw).rgb;
      float wit=smoothstep(.55,.85,max(W.r,W.g*.8))*(1.-lu)*step(.48,r(p*.022+31.));o=mix(o,vec3(1.),wit*.92);
      float li=max(E.r,smoothstep(.3,.8,E.g)*.6)*(.82+.25*kor);li=max(li,Eb.r*.45);o=mix(o,vec3(.06,.055,.09),clamp(li,0.,1.));}
    else{float g=lum(kuw(u,1.3*un*gf));vec3 a=vec3(.984,.945,.863),b=vec3(.914,.70,.42),c3=vec3(.79,.19,.17),n=vec3(.094,.173,.224);float j=(kor-.5)*.02,f=.012;o=mix(n,c3,smoothstep(.27-f,.27+f,g+j));o=mix(o,b,smoothstep(.45-f,.45+f,g+j));o=mix(o,a,smoothstep(.68-f,.68+f,g+j));
      {vec3 gk=kuw(u,2.*un);float gn=smoothstep(.014,.022,gk.g-max(gk.r,gk.b));vec3 q=mix(n,vec3(.17,.36,.33),smoothstep(.09-f,.09+f,g+j));q=mix(q,vec3(.42,.58,.45),smoothstep(.22-f,.22+f,g+j));q=mix(q,vec3(.74,.79,.58),smoothstep(.42-f,.42+f,g+j));o=mix(o,q,gn);} // gras en groen
      float bn=step(.5,fract(g0.y*5.+.15));vec3 hl=mix(vec3(.62,.79,.78),vec3(.68,.83,.81),bn);o=mix(o,hl,lu);o=mix(o,n,max(E.r,E.g*.35));o=mix(o,a,.05*step(.8,kor));}
    gl_FragColor=vec4(o,1.);}`);
  const lijn=new FullScreenQuad(eM), eind=new FullScreenQuad(sM); let rc,rg,re; const kleur=new T.Color();
  // lijnen: wit zonder eigen kleur, zon = 1 en schaduw = 0, zodat donkere daken geen schaduw lijken
  const trap=new T.DataTexture(Uint8Array.from({length:32},(_,i)=>i>16?255:0),32,1,T.RedFormat); trap.needsUpdate=true; const zM=new T.MeshToonMaterial({gradientMap:trap,side:T.DoubleSide}); zM.flatShading=true; zM.onBeforeCompile=x=>{x.vertexShader=x.vertexShader.replace('#include <shadowmap_vertex>',T.ShaderChunk.shadowmap_vertex.replace('HAS_NORMAL','NOOIT'))}; // het model heeft geen normalen
  let nu=0; const kleurbeeld=(kam,s)=>{ nu=s; if(STIJLEN[s]!='lijnen'){R.render(S,kam);return} const uit=[],v=verberg.map(o=>o.visible); let zon; S.traverse(o=>{if(o.isDirectionalLight&&!zon)zon=o; else if(o.isLight){uit.push([o,o.intensity]);o.intensity=0}}); zM.color.setScalar(Math.PI/Math.max(.01,zon.intensity*(zon.color.r*.3+zon.color.g*.59+zon.color.b*.11)));
    const om=S.environment,f=S.fog; S.environment=S.fog=null; verberg.forEach(o=>o.visible=false); S.overrideMaterial=zM; R.render(S,kam); S.overrideMaterial=null; S.environment=om; S.fog=f; verberg.forEach((o,i)=>o.visible=v[i]); uit.forEach(([o,i])=>o.intensity=i) };
  const diepte=(kam,doel)=>{ const v=verberg.map(o=>o.visible); verberg.forEach(o=>o.visible=false); R.getClearColor(kleur); const a=R.getClearAlpha(), sh=R.shadowMap.needsUpdate; R.shadowMap.needsUpdate=false; const gl=R.getContext(); S.overrideMaterial=gM; const f=S.fog; S.fog=null; R.setRenderTarget(doel); R.autoClear=false; R.clear(true,true,false); gl.clearBufferfv(gl.COLOR,0,[0,0,0,-5e4]); R.render(S,kam); R.autoClear=true; S.fog=f; S.overrideMaterial=null; verberg.forEach((o,i)=>o.visible=v[i]); R.setClearColor(kleur,a); R.shadowMap.needsUpdate=sh };
  const lijnen=(kam,g,doel,dik)=>{ const m=kam.projectionMatrix.elements, plat=kam.isOrthographicCamera; eM.uniforms.g.value=g.texture; eM.uniforms.px.value.set(1/g.width,1/g.height); eM.uniforms.plat.value=plat?1:0; eM.uniforms.pr.value.set(1/m[0],1/m[5],plat?-m[12]:m[8],plat?-m[13]:m[9]); eM.uniforms.dik.value=STIJLEN[nu]=='lijnen'?Math.max(1,dik*.62):dik; eM.uniforms.glad.value={marker:1,lijnen:2}[STIJLEN[nu]]||0; eM.uniforms.det.value=det.value*({lijnen:1,marker:1}[STIJLEN[nu]]||1); R.setRenderTarget(doel); lijn.render(R) };
  const verf=(c,e,W,H,s,un,vak)=>{ Object.assign(sM.uniforms.c,{value:c}); sM.uniforms.e.value=e; sM.uniforms.maat.value.set(W,H); sM.uniforms.un.value=un; sM.uniforms.vak.value.set(...(vak||[0,0,W,H])); sM.uniforms.s.value=s; R.setRenderTarget(null); eind.render(R) };
  const gdoel=(W,H)=>new T.WebGLRenderTarget(W,H,{type:zwevend,minFilter:T.NearestFilter,magFilter:T.NearestFilter});
  return {det,vol,kleurbeeld,diepte,lijnen,verf,gdoel, toon(kam,s,b){ const W=R.domElement.width,H=R.domElement.height,k=R.getPixelRatio()<1.5&&W*H<2.2e6?2:1;
      if(!rc||rc.width!=W||rc.height!=H){ [rc,rg,re].forEach(x=>x&&x.dispose()); rc=new T.WebGLRenderTarget(W,H,{type:T.HalfFloatType,samples:4}); rg=gdoel(W*k,H*k); re=new T.WebGLRenderTarget(W*k,H*k,{depthBuffer:false}) }
      R.setRenderTarget(rc); kleurbeeld(kam,s); diepte(kam,rg); const un=Math.min(H,W*1.1)/800/(b?b.k:1); lijnen(kam,rg,re,Math.max(1,k*un)); b?verf(rc.texture,re.texture,b.P.w*W,b.P.h*H,s,un,[-b.P.x*W,-(1-b.P.y-b.P.h)*H,W,H]):verf(rc.texture,re.texture,W,H,s,un) }, vrij(){[rc,rg,re].forEach(x=>x&&x.dispose()); rc=rg=re=null}};
}
