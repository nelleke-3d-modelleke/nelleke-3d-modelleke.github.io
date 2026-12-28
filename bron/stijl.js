// Tekenstijlen: maakt van het 3D-beeld een potloodtekening, inkttekening, blauwdruk, aquarel, zeefdruk (ook in Bergs rood en groen), lijntekening, markerschets, Nelleke (marker in vast palet) of potlood met aquarel.
import * as T from 'three';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
export const STIJLEN=['foto','potlood','inkt','blauwdruk','aquarel','zeefdruk','bergs','lijnen','marker','nelleke','potloodaquarel'];
const vs='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', M=(uniforms,fragmentShader)=>new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms,vertexShader:vs,fragmentShader});
export function maakStijl({R,S,verberg,omgeving=[],grondY=0}){
  const det={value:.6}, vol={value:0}; // vol: beeldvullend, zonder vervagende papierrand
  const zwevend=R.extensions.has('EXT_color_buffer_float')?T.FloatType:T.HalfFloatType;
  // normaal + diepte van elk beeldpunt
  // normaal met lengte 2 = het gebouw (3 = glas, 4 = gras), lengte 1 = omgeving, straat en gras
  const gM=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{geb:{value:1},glas:{value:0},gy:{value:grondY}},vertexShader:'varying vec3 p,w;void main(){vec3 transformed=position;\n#include <project_vertex>\np=mvPosition.xyz;vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nw=(modelMatrix*q).xyz;}',fragmentShader:'uniform float geb,gy,glas;varying vec3 p,w;void main(){vec3 n=normalize(cross(dFdx(p),dFdy(p))),m=normalize(cross(dFdx(w),dFdy(w)));float s=geb*(1.-step(.8,abs(m.y))*step(w.y,gy+2.2))*step(gy+.05,w.y);gl_FragColor=vec4(n*(1.+s*(1.+glas)),-p.z);}'});
  const erbij=new Set(omgeving); gM.onBeforeRender=(r,sc,c,g,o)=>{ let k=o,g1=1; for(;k;k=k.parent)if(erbij.has(k)){g1=0;break} gM.uniforms.geb.value=g1; gM.uniforms.glas.value=/^(glas|matglas|loodraam|nacht)/.test(o.material.name)?1:/gras|talud/.test(o.material.name)?2:0; gM.uniformsNeedUpdate=true };
  // lijnen: r = omtrek, g = knik in het vlak, b = lucht
  const eM=M({g:{value:null},px:{value:new T.Vector2()},pr:{value:new T.Vector4()},dik:{value:1},det:{value:.6},cw:{value:new T.Matrix4()},een:{value:1}},`varying vec2 u;uniform sampler2D g;uniform mat4 cw;uniform float een;
    float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float r(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    // pennenstreken op het vlak zelf: 0 = hart van een streek, .8 = ertussen; verder weg valt telkens de helft van de streken weg
    float streek(float v,float t,float l,float z){float f=fract(l),s=exp2(floor(l));v+=s*(r(vec2(t/s*.07,v/s*.23)+z)-.5)*1.1+s*(r(vec2(t/s*.45,v/s*.6)+z)-.5)*.22;float a=v/s,i=floor(a+.5),j=floor(a*.5+.5),q=mix(abs(a-i),abs(a*.5-j),smoothstep(.5,1.,f))*2.;q+=.75*smoothstep(.66,.8,r(vec2(t/s*.055,i*5.3+z)))+.16*(r(vec2(t/s*.3,i*3.1+z))-.5);return clamp(q,0.,1.)*.8;}uniform vec2 px;uniform vec4 pr;uniform float dik;
    vec4 G(vec2 q){vec4 b=texture2D(g,q);if(b.w>-4e4)b.xyz=normalize(b.xyz);return b;}
    vec3 P(vec2 q,float z){vec2 s=(q*2.-1.+pr.zw)*pr.xy;return isOrthographic?vec3(s,-z):vec3(s*z,-z);}
    vec3 zij(vec2 o){vec3 t=vec3(0.);for(int i=1;i<6;i++){vec4 b=G(u+o*px*dik*float(i)*.85);if(b.w>-4e4)t+=b.xyz;}return t/max(length(t),.01);}
    void main(){vec4 a=G(u);bool la=a.w<-4e4;float om=0.,kn=0.,lu=la?1.:0.;vec3 pa=P(u,a.w);vec3 n1,n2,n3,n4,na=a.xyz;if(glad>.5){n1=zij(vec2(1,0));n2=zij(vec2(-1,0));n3=zij(vec2(0,1));n4=zij(vec2(0,-1));na=normalize(n1+n2+n3+n4+.001);}float w=(isOrthographic?1.:max(a.w,.1))*pr.y*2.*px.y*dik;
    for(int i=0;i<12;i++){if(i>3&&dik<1.7)break;vec2 o=i==0?vec2(1,0):i==1?vec2(0,1):i==2?vec2(-1,0):i==3?vec2(0,-1):i==4?vec2(.7,.7):i==5?vec2(-.7,.7):i==6?vec2(-.7,-.7):i==7?vec2(.7,-.7):i==8?vec2(.45,0):i==9?vec2(0,.45):i==10?vec2(-.45,0):vec2(0,-.45);vec2 q=u+o*px*dik*.75;vec4 b=G(q);bool lb=b.w<-4e4;
      if(la!=lb){if((la?b.w:a.w)<1500.)om=1.;continue;}if(la)continue;vec3 e=P(q,b.w)-pa;float d=min(abs(dot(a.xyz,e)),abs(dot(b.xyz,e)));if(glad>.5&&glad<1.5)d=abs(dot(na,e));if(glad>1.5)d=min(d,abs(dot(na,e)));float gr=pow(6.5,(.6-det)*(det<.6?.75:2.));float fi=inkt*smoothstep(.6,1.,det);om=max(om,glad>1.5?smoothstep((.02+w*.3)*gr,(.035+w*.6)*gr,d):max(smoothstep((.1+w*2.)*gr,(.3+w*5.)*gr,d),(dik<1.7||i>7?.92:.12)*fi*smoothstep(.0022+w*.2,.005+w*.42,d)*smoothstep(.022,.010,w)));kn=max(kn,smoothstep(.12,.6,1.-dot(a.xyz,b.xyz)));}if(glad>.5&&!la){float kg=1.-min(dot(n1,n2),dot(n3,n4));kg=glad>1.5?smoothstep(.24,.4,kg):smoothstep(.16,.34,kg);kn=glad>1.5?smoothstep(.15,.4,kn)*kg:kg;}kn*=det<.6?.42+.58*det/.6*det/.6:1.+(det-.6)*1.1;
    gl_FragColor=vec4(om,kn,lu,la?0.:step(1.5,length(texture2D(g,u).xyz)));
    if(ruit>.5&&!la&&abs(length(texture2D(g,u).xyz)-3.)<.5)gl_FragColor.a=.7; // potlood met aquarel: ruiten apart, en in b de steenlagen
    if(inkt>.5||ruit>.5){if(la){gl_FragColor.ba=vec2(1.,inkt>.5?1.:0.);return;} // inkt: b en a zijn twee richtingen streken, 1 = lucht
      vec3 wp=(cw*vec4(pa,1.)).xyz,wn=normalize(mat3(cw)*a.xyz);bool vloer=abs(wn.y)>.93;vec2 dw=vloer?vec2(1.,0.):normalize(vec2(-wn.z,wn.x));if(abs(dw.x)>abs(dw.y)?dw.x<0.:dw.y<0.)dw=-dw;float t=dot(wp.xz,dw),y=vloer?wp.z:wp.y/max(length(wn.xz),.3);
      float l=log2((plat>.5?1.:max(a.w,.1))*pr.y*2.*px.y*een*(8.2-5.*det));float s1=streek(y,t,l,3.),s2=streek(t*.94+y*.34,y,l+.15,40.);if(ruit>.5){gl_FragColor.b=vloer?1.:s1;return;}float soort=length(texture2D(g,u).xyz);if(soort<1.5||soort>3.5){s1=(vloer?.40:.30)+.5*s1;s1=min(s1,.8);s2=.9;}else if(soort>2.5)s1=s2=0.;gl_FragColor.ba=vec2(s2,s1);}}`.replaceAll('isOrthographic','(plat>.5)').replace('uniform float dik;','uniform float dik,plat,det,glad,inkt,ruit;')); eM.uniforms.plat={value:0}; eM.uniforms.inkt={value:0}; eM.uniforms.ruit={value:0}; eM.uniforms.glad={value:0};
  const sM=M({c:{value:null},e:{value:null},maat:{value:new T.Vector2()},vak:{value:new T.Vector4()},un:{value:1},s:{value:1},mg:{value:null},mv:{value:new T.Vector4(0,0,1,1)},det,vol},`varying vec2 u;uniform sampler2D c,e,mg;uniform vec2 maat;uniform vec4 vak,mv;uniform float un;uniform int s;uniform float det,vol;
    float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float nab(vec2 g){return texture2D(mg,(clamp(g,.002,.998)-mv.xy)/mv.zw).a;} // staat hier (deel van het hele blad) het gebouw?
    float r(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float r4(vec2 p){return r(p)*.5+r(p*2.1+5.)*.27+r(p*4.3+9.)*.15+r(p*8.7)*.08;}
    vec3 tm(vec3 x){x*=.72;x=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);return pow(x,vec3(1./2.2));}
    vec3 K(vec2 q){return tm(texture2D(c,q).rgb);}
    float lum(vec3 x){return dot(x,vec3(.3,.59,.11));}
    float arc(vec2 p,float a,float f,float z){float k=cos(a),l=sin(a);vec2 q=vec2(k*p.x+l*p.y,-l*p.x+k*p.y);float w=r(vec2(q.x*.012,q.y*.05)+z)*1.6+r(q*.09+z)*.35;float b=abs(fract(q.y*f+w*.55)-.5)*2.;return smoothstep(.42,.95,b)*(.45+.55*smoothstep(.25,.6,r(vec2(q.x*.035,floor(q.y*f+w*.55)*7.3+z))));}
    vec3 kuw(vec2 q,float st){vec3 best=vec3(0);float m=1e9;for(int k=0;k<4;k++){vec2 d=vec2(k<2?1.:-1.,(k==0||k==2)?1.:-1.);vec3 a=vec3(0),b=vec3(0);for(int i=0;i<3;i++)for(int j=0;j<3;j++){vec3 x=K(q+vec2(i,j)*d*st/vak.zw);a+=x;b+=x*x;}a/=9.;b=abs(b/9.-a*a);float v=b.x+b.y+b.z;if(v<m){m=v;best=a;}}return best;}
    void main(){vec2 g0=(vak.xy+u*vak.zw)/maat;vec2 p=g0*maat/un;vec2 wb=(vec2(r(p*.045),r(p*.045+40.))-.5)*2.2*un/vak.zw;
    vec4 E=texture2D(e,u+(s==2?wb*.5:s==3||(s>4&&s<8)?wb*.0:wb));vec3 E2=texture2D(e,u-wb*1.3+vec2(.8,-.5)*un/vak.zw).rgb;float gf=pow(5.,(.6-det)*1.6);vec3 C=det<.5?kuw(u,un*(1.+(.5-det)*4.5)):K(u);float L=lum(C),d=1.-L,lu=s==2?smoothstep(.92,.99,min(E.b,E.a+.1)):E.b,kor=r(p*1.7)*.6+r(p*.8+7.)*.4;
    vec2 rd=min(g0,1.-g0)*maat/un;float rand=smoothstep(6.,46.,min(rd.x,rd.y)+(r4(p*.03)-.5)*46.);if(vol>.5)rand=1.;vec3 o;
    if(s==1){float t=pow(clamp(d*1.2,0.,1.),1.55)*(1.-lu*.93);float in_=t*.34*(.55+.9*kor);
      float hv=min(1.25,.35+det*1.08);in_+=hv*arc(p,.72,.2,1.)*smoothstep(.2,.5,t)*.34+hv*arc(p,-.5,.22,5.)*smoothstep(.42,.72,t)*.36+hv*arc(p,1.5,.24,9.)*smoothstep(.62,.9,t)*.4;
      in_+=lu*arc(p,.35,.12,3.)*.06;float li=max(max(E.r,E.g*.62),max(E2.r*.45,E2.g*.2))*(.6+.55*kor);in_=clamp(max(in_,li*.95)+in_*li*.3,0.,1.)*rand;
      o=mix(vec3(.972,.966,.95)-.022*(kor-.5),vec3(.15,.15,.17),in_);}
    else if(s==2){ // pen: streken volgen de lagen van de muur, ruiten diepzwart, lichte vlakken blijven papier en hoeken schieten iets door
      float sat=(max(C.r,max(C.g,C.b))-min(C.r,min(C.g,C.b)))/max(max(C.r,max(C.g,C.b)),.05),t=d*(1.-lu)*(1.-.34*smoothstep(.12,.45,sat)*step(C.g,C.r)),dr=0.;for(int i=0;i<12;i++){float a=float(i)*2.4;dr+=texture2D(e,u+vec2(cos(a),sin(a))*(2.+float(i)*.55)*un/vak.zw).g/12.;}float bui=smoothstep(.81,.87,E.b),mx=max(C.r,max(C.g,C.b));t+=.4*smoothstep(.02,.07,(C.g-max(C.r,C.b))/max(mx,.05))*smoothstep(.2,.4,t)*(1.-bui);float in_=max(E.r*mix(1.,.8,smoothstep(.3,.5,dr)),E.g*mix(.78,.24,smoothstep(.24,.42,dr)));in_=mix(in_,smoothstep(.22,.55,in_),step(1.7,un));vec2 px=un/vak.zw;
      float b1=.2*smoothstep(.24,.40,t)+.12*smoothstep(.45,.65,t)+.22*smoothstep(.68,.86,t),b2=.36*smoothstep(.62,.80,t);in_=max(in_,smoothstep(b1+.07,b1-.07,E.a+.04)*step(.02,b1));in_=max(in_,smoothstep(b2+.07,b2-.07,E.b+.04)*step(.02,b2));in_=max(in_,smoothstep(.83,.87,t)*(1.-bui));in_=max(in_,smoothstep(.16,.05,max(E.a,E.b))*smoothstep(.22,.36,t));
      float lang=mix(.3,1.,lu)*(.35+.9*r(p*.021+3.));for(int i=0;i<4;i++){vec2 q=i==0?vec2(1,0):i==1?vec2(-1,0):i==2?vec2(0,1):vec2(0,-1);for(int k=1;k<6;k++){float a=float(k)*2.6;if(a>13.*lang)break;float m=1.;for(int n=0;n<4;n++)m=min(m,texture2D(e,u+wb*.5+q*(a+float(n)*4.5)*px).r);in_=max(in_,smoothstep(.45,.8,m)*.9);}}
      o=mix(vec3(.968,.957,.93),vec3(.06,.06,.07),clamp(in_,0.,1.));}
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
    else if(s==8){ // gebouw vol ingekleurd en los op papier; erachter vlakke vegen in dezelfde kleur die de vorm niet volgen
      vec3 pap=vec3(.992,.99,.982);vec2 px=un/vak.zw;o=pap;float mk=texture2D(e,u).a,hal=0.,om=0.;
      for(int i=0;i<16;i++){float t=float(i)*.3927;vec2 d=vec2(cos(t),sin(t));hal=max(hal,texture2D(e,u+d*(4.6+1.6*r(p*.05))*px).a);om=max(om,texture2D(e,u+d*1.8*px).a);}
      {float t=smoothstep(.62,.5,lum(kuw(u+wb*3.,2.4*un)))*(1.-lu)*(1.-mk);float y=dot(p,vec2(-.3,.954))/16.;o=mix(o,vec3(.80,.82,.87)*(1.-.06*smoothstep(.8,.97,abs(fract(y)-.5)*2.)),t*(.55-.2*r(vec2(p.x*.02,p.y)+floor(y))));}
      for(int k=0;k<2;k++){float hk=k==0?.36:.98,bw=k==0?36.:30.,len=88.;vec2 ri=vec2(cos(hk),sin(hk)),dw=vec2(-ri.y,ri.x);float y=dot(p,dw)/bw+(r(p*.008+float(k)*9.)-.5)*.15,id=floor(y)+float(k)*50.,fy=fract(y),x=dot(p,ri)/len+h(vec2(id,3.))*3.+(r(vec2(dot(p,dw)*.3,id*7.))-.5)*.035,sid=floor(x),fx=fract(x),j=h(vec2(id,sid+11.));vec3 C2=vec3(0.);float n=.001;
        for(int i=0;i<5;i++){vec2 q=u+(-dw*(fy-.5)*bw-ri*(fx-.5-.075*(float(i)-2.))*len)*px;float w=texture2D(e,q).a;C2+=K(q)*w;n+=w;}
        C2/=n;float g=lum(C2),sat=(max(C2.r,max(C2.g,C2.b))-min(C2.r,min(C2.g,C2.b)))/max(g,.05);vec3 kl=clamp(mix(vec3(1.),C2/max(g,.04),2.5),.14,1.6)*vec3(1.,.90,.97);float dr=smoothstep(.2,.8,r(vec2(dot(p,ri)*.015,dot(p,dw)*.9)+id));
        o=mix(o,min(kl*(k==0?.93:.84),1.)*(1.-.06*smoothstep(.88,.98,abs(fy-.5)*2.)),step(k==0?.55:1.3,n)*step(k==0?.14:.5,j)*(.5+.46*smoothstep(.05,.2,sat))*(.94-.10*dr));}
      {vec2 c0=floor(p/27.),m=(c0+.25+.5*vec2(h(c0),h(c0+7.)))*27.,l=p-m;float a=h(c0+3.)*3.1,b=0.;vec3 kc=vec3(0.);l=mat2(cos(a),-sin(a),sin(a),cos(a))*l;vec2 q0=u+(m-p)*px;float dicht=0.;
        for(int i=0;i<8;i++){float t=float(i)*.7854;vec2 d=vec2(cos(t),sin(t));float w=texture2D(e,q0+d*36.*px).a;kc+=K(q0+d*36.*px)*w;b+=w;dicht=max(dicht,texture2D(e,q0+d*17.*px).a);}
        kc/=max(b,.01);kc=clamp(mix(vec3(1.),kc/max(lum(kc),.05),2.),.15,1.6)*.8;float vl=step(max(abs(l.x)/(3.+2.6*h(c0+5.)),abs(l.y)/2.7),1.)*step(.9,b)*(1.-step(.3,dicht))*step(.42,h(c0+19.));o=mix(o,min(kc,1.),vl);} // losse stipjes
      o=mix(o,pap,smoothstep(.25,.6,hal)); // witte rand
      {vec3 C2=kuw(u+wb,2.6*un*gf);float g=lum(C2),y=dot(p,vec2(-.35,.937))/11.+(r(p*.015)-.5)*.6,dr=smoothstep(.2,.8,r(vec2(dot(p,vec2(.937,.35))*.02,y*9.)));vec3 kl=clamp(mix(vec3(1.),C2/max(g,.04),2.05),.15,1.8)*vec3(1.02,.93,.97);
        float st=g>.78?1.08:g>.57?.99:g>.40?.84:g>.25?.64:g>.13?.43:.24;vec3 v=clamp(kl*st,0.,1.);v=mix(v,vec3(1.),smoothstep(.80,.9,g)*.55);v*=1.-.07*dr-.06*smoothstep(.8,.97,abs(fract(y)-.5)*2.);v=mix(v,v*vec3(.80,.78,.90),smoothstep(.40,.34,g)*.7);o=mix(o,v,mk);}
      vec3 Eb=texture2D(e,u+wb*1.5+vec2(1.3,-1.)*px).rgb,W=texture2D(e,u+vec2(-2.2,2.4)*px).rgb;
      o=mix(o,vec3(1.),smoothstep(.5,.85,max(W.r,W.g*.85))*mk*step(.42,r(p*.03+31.))*.95); // witte gelpen
      float li=max(E.r,smoothstep(.25,.75,E.g)*.75)*(.85+.2*kor);li=max(li,Eb.r*.35);o=mix(o,vec3(.07,.06,.09),clamp(li,0.,1.)*mix(.2,1.,max(mk,om))*(1.-lu*(1.-om)));}
    else if(s==9){ // Nelleke: marker in het vaste palet, op kalkpapier met losse verfvlakken
      vec3 pap=vec3(.945,.898,.824)*(1.+.028*(kor-.5)+.03*(r4(p*.02)-.5));vec2 px=un/vak.zw;o=pap;float mk=texture2D(e,u).a,hal=0.,om=0.;float glr=smoothstep(2.,26.,min(rd.x,rd.y));pap=mix(vec3(.945,.898,.824),pap,glr);o=pap;float vrij=smoothstep(4.,42.,min(rd.x,rd.y)+(r(p*.12)-.5)*16.);
      for(int i=0;i<16;i++){float t=float(i)*.3927;vec2 d=vec2(cos(t),sin(t));hal=max(hal,texture2D(e,u+d*(4.4+1.6*r(p*.05))*px).a);om=max(om,texture2D(e,u+d*1.8*px).a);}
      for(int k=0;k<5;k++){float fk=float(k),hk=k==0?-.13:k==1?1.36:k==2?1.42:k==3?-.10:.05;vec2 mt=k==0?vec2(196.,92.):k==1?vec2(212.,96.):k==2?vec2(118.,62.):k==3?vec2(104.,70.):vec2(190.,30.);
        vec2 ri=vec2(cos(hk),sin(hk)),dw=vec2(-ri.y,ri.x),q=vec2(dot(p,ri),dot(p,dw));q.x+=h(vec2(floor(q.y/mt.y),fk+2.))*mt.x;vec2 id=floor(q/mt),hz=id+fk*37.;vec2 c0=(id+.5+(vec2(h(hz),h(hz+5.))-.5)*.16)*mt;c0.x-=h(vec2(id.y,fk+2.))*mt.x;vec2 l=vec2(dot(p,ri),dot(p,dw))-c0;float dr=(h(hz+9.)-.5)*.16;l=mat2(cos(dr),-sin(dr),sin(dr),cos(dr))*l;if(h(hz+13.)>.5)l.x=-l.x;
        vec2 hf=mt*(k<2?vec2(.34+.12*h(hz+21.),.33+.13*h(hz+23.)):vec2(.22+.2*h(hz+21.),.26+.15*h(hz+23.)));if(k==4)hf=mt*vec2(.32+.16*h(hz+21.),.26+.16*h(hz+23.));if(abs(l.x)>hf.x*1.25||abs(l.y)>hf.y||h(hz+17.)>(k==0?.62:k==1?.84:k==4?.9:.5))continue;
        vec2 m0=(ri*c0.x+dw*c0.y)*un/maat;float na=0.,on=0.;if(k<4){float rr=k<2?56.:66.;for(int i=0;i<12;i++){float t=float(i)*.5236;na=max(na,nab(m0+vec2(cos(t),sin(t))*rr*(i%2==0?1.:.55)*un/maat));}}else{for(int i=0;i<4;i++)on=max(on,nab(m0+vec2((float(i)-1.5)*26.,14.+float(i%2)*14.)*un/maat));na=on*(1.-nab(m0+vec2(0.,-6.)*un/maat));}if(na<.5)continue;
        float bn=floor((l.y/hf.y*.5+.5)*(k==4?3.:5.)),t=l.x/hf.x*.5+.5,z=h(hz)*90.,ein=r(vec2(l.y*1.5,z))*.07+h(vec2(bn,z))*.09;float al=smoothstep(0.,.012,t-ein)*smoothstep(0.,.012,1.-t-(r(vec2(l.y*1.5,z+9.))*.10+h(vec2(bn,z+4.))*.11));
        float dg=h(hz+29.)*.85+(k==4?.35:.05),st=r(vec2(l.y*1.7,z+3.)),ko=r(vec2(l.x*.32,l.y*1.25)+z)*.6+r(vec2(l.x*.9,l.y*2.1)+z)*.4;al*=1.-clamp(dg*t*t*(1.7*ko+.9*st-.35),0.,.93);
        float kz=h(hz+31.);vec3 kl=kz<.25?vec3(.902,.659,.18):kz<.47?vec3(.914,.471,.196):kz<.66?vec3(.722,.247,.18):kz<.82?vec3(.17,.39,.60):kz<.92?vec3(.90,.76,.60):vec3(.09,.176,.286);if(k==4&&kz>.66&&kz<.82)kl=vec3(.902,.659,.18);if(k==4&&kz>.92)kl=vec3(.722,.247,.18);
        o=mix(o,kl*(.94+.08*st)*(.80+.20*o/pap),al*.93*vrij);}
      o=mix(o,pap*1.03,smoothstep(.25,.6,hal));
      {vec3 C2=kuw(u+wb,2.4*un*gf);C2=pow(clamp(C2,0.,1.),vec3(.88));float g=lum(C2),y=dot(p,vec2(-.35,.937))/11.+(r(p*.015)-.5)*.6,dr=smoothstep(.2,.8,r(vec2(dot(p,vec2(.937,.35))*.02,y*9.)));vec3 kl=clamp(mix(vec3(1.),C2/max(g,.04),1.95),.15,1.8)*vec3(1.02,.94,.96);
        float st=g>.78?1.06:g>.57?.98:g>.40?.84:g>.25?.65:g>.13?.45:.27;vec3 v=clamp(kl*st,0.,1.);
        float mx=max(v.r,max(v.g,v.b)),sat=(mx-min(v.r,min(v.g,v.b)))/max(mx,.01),lv=lum(v);vec3 a1=v/max(v.r+v.g+v.b,.01),som=vec3(0.);float ws=.02;
        for(int i=0;i<5;i++){vec3 c1=i==0?vec3(.722,.247,.18):i==1?vec3(.914,.471,.196):i==2?vec3(.902,.659,.18):i==3?vec3(.09,.176,.286):vec3(.185,.40,.576);vec3 e1=a1-c1/(c1.r+c1.g+c1.b);float w=exp(-dot(e1,e1)/.0035);som+=c1*w;ws+=w;}
        som/=ws;som*=min(lv/max(lum(som),.02),1.55);v=mix(v,som,clamp(sat/.6,0.,1.)*.6*smoothstep(.03,.3,ws));v=mix(v,vec3(.50,.53,.27)*clamp(lum(v)/.49,0.,1.6),smoothstep(.02,.14,v.g-max(v.r,v.b))*.85);
        v=mix(v,vec3(.985,.955,.90)*min(1.,lv+.05),smoothstep(.62,.9,g)*clamp(1.-sat*2.2,0.,1.)*.8);v*=1.-.06*dr-.05*smoothstep(.8,.97,abs(fract(y)-.5)*2.);v=mix(v,v*vec3(.82,.80,.92),smoothstep(.40,.34,g)*.6);o=mix(o,v*(.985+.03*(kor-.5)),mk);}
      vec3 Eb=texture2D(e,u+wb*1.5+vec2(1.3,-1.)*px).rgb,W=texture2D(e,u+vec2(-2.2,2.4)*px).rgb;
      o=mix(o,vec3(1.,.985,.95),smoothstep(.5,.85,max(W.r,W.g*.85))*mk*step(.45,r(p*.03+31.))*.9);
      float li=max(E.r,smoothstep(.25,.75,E.g)*.75)*(.85+.2*kor);li=max(li,Eb.r*.35);o=mix(o,vec3(.075,.10,.17),clamp(li,0.,1.)*mix(.22*vrij,1.,max(mk,om))*(1.-lu*(1.-om)));}
    else if(s==10){ // potlood met aquarel: alleen het gebouw, los op wit papier; doorschijnende verf in lagen, daaroverheen dun grafiet
      vec3 pap=vec3(.988,.985,.976);vec2 px=un/vak.zw;o=pap;vec2 vl=(vec2(r4(p*.05),r4(p*.05+60.))-.5)*3.2*px;float al=texture2D(e,u+vl).a,mk=smoothstep(.2,.6,al),ru=(1.-smoothstep(.06,.2,abs(texture2D(e,u).a-.7))),om=0.,bij=0.;
      for(int i=0;i<12;i++){float t=float(i)*.5236;vec2 d=vec2(cos(t),sin(t));om=max(om,texture2D(e,u+d*1.8*px).a);vec4 q=texture2D(e,u+d*(3.+float(i%3)*2.2)*px);bij+=max(q.r,q.g*.7)/12.;}
      vec3 k=mix(K(u),kuw(u+vl,1.1*un*gf),.6);float g=lum(k),mx=max(k.r,max(k.g,k.b)),sat=(mx-min(k.r,min(k.g,k.b)))/max(mx,.05);
      vec3 tint=clamp(mix(vec3(1.),k/max(g,.04),.84),.3,1.6);tint=mix(tint,tint*vec3(1.05,.985,.98),smoothstep(.1,.35,sat)*step(k.b,k.r));float hel=k.g/max(k.r,.05);tint=mix(tint,vec3(1.045,.99,.86),smoothstep(.74,.86,hel)*smoothstep(1.12,1.04,hel)*smoothstep(.12,.3,sat)*.7); // felle gelen worden oker
      tint=mix(tint,vec3(1.),smoothstep(.42,.66,g)*step(k.r,k.b)*.96);float w=.56+.47*smoothstep(.02,.74,g);vec3 v=clamp(tint*w,0.,1.);v=mix(v,vec3(lum(v)),.30*smoothstep(.45,.85,sat)); // de verf blijft licht: ook donkere vlakken laten papier door
      float vlek=r4(p*.018+3.),wolk=r4(p*.06+20.);v=1.-(1.-v)*(.74+.42*vlek)*(.86+.28*wolk);v=mix(v,pap,smoothstep(.62,.86,r4(p*.03+80.))*.30); // wassing loopt niet overal even dicht
      float sch=1.-smoothstep(.10,.46,g);v*=mix(vec3(1.),vec3(.80,.79,.90),sch*.75); // tweede, koele laag in de schaduw
      vec3 gl=mix(vec3(.55,.56,.62),vec3(.80,.805,.845),smoothstep(.25,.75,r4(p*.07+11.)*.75+g*.45));v=mix(v,gl,ru*.9);
      v*=1.-.13*smoothstep(.05,.5,bij);v=1.-(1.-v)*(.94+.12*kor); // verf hoopt op langs de lijnen
      float laag=(1.-ru)*smoothstep(.93,.74,g)*smoothstep(.10,.30,max(sat,(1.-g)*.45));v=mix(v,pap,smoothstep(.20,.05,E.b)*laag*.34); // voegen: papier dat open blijft, met een dun potloodlijntje
      o=mix(o,v*mix(vec3(1.),pap,.6),mk);
      float t=pow(clamp((1.-g)*1.12,0.,1.),1.6)*(1.-ru*.55),zv=.35+.9*r4(p*.028+7.),in_=arc(p+vl/px*2.,.86,.36,1.)*smoothstep(.36,.80,t)*.17*zv+arc(p,-.42,.39,5.)*smoothstep(.66,.95,t)*.15*zv+smoothstep(.3,.95,t)*.11*(.4+1.2*kor)+laag*smoothstep(.36,.22,E.b)*smoothstep(.08,.2,E.b)*.26*zv;in_*=min(1.2,.4+det)*mk;
      float druk=.62+.5*r4(p*.022+44.),li=max(E.r*.94,pow(E.g,1.2)*.76)*(.66+.5*kor)*druk;li=max(li,max(E2.r*.24,E2.g*.07)*druk);
      in_=clamp(in_+li*max(mk,smoothstep(.2,.5,om)),0.,.88);o=mix(o,vec3(.19,.175,.19),in_);}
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
  const lijnen=(kam,g,doel,dik,een=dik)=>{ const m=kam.projectionMatrix.elements, plat=kam.isOrthographicCamera; eM.uniforms.g.value=g.texture; eM.uniforms.px.value.set(1/g.width,1/g.height); eM.uniforms.plat.value=plat?1:0; eM.uniforms.pr.value.set(1/m[0],1/m[5],plat?-m[12]:m[8],plat?-m[13]:m[9]); eM.uniforms.inkt.value=STIJLEN[nu]=='inkt'?1:0; eM.uniforms.ruit.value=STIJLEN[nu]=='potloodaquarel'?1:0; eM.uniforms.cw.value.copy(kam.matrixWorld); eM.uniforms.een.value=een; eM.uniforms.dik.value={lijnen:1,potloodaquarel:1}[STIJLEN[nu]]?Math.max(1,dik*.62):dik; eM.uniforms.glad.value={marker:1,nelleke:1,lijnen:2}[STIJLEN[nu]]||0; eM.uniforms.det.value=det.value*({lijnen:1,marker:1,nelleke:1}[STIJLEN[nu]]||1); R.setRenderTarget(doel); lijn.render(R) };
  const verf=(c,e,W,H,s,un,vak,heel)=>{ const w=vak||[0,0,W,H]; sM.uniforms.mg.value=heel||e; heel?sM.uniforms.mv.value.set(0,0,1,1):sM.uniforms.mv.value.set(w[0]/W,w[1]/H,w[2]/W,w[3]/H); Object.assign(sM.uniforms.c,{value:c}); sM.uniforms.e.value=e; sM.uniforms.maat.value.set(W,H); sM.uniforms.un.value=un; sM.uniforms.vak.value.set(...(vak||[0,0,W,H])); sM.uniforms.s.value=s; R.setRenderTarget(null); eind.render(R) };
  const gdoel=(W,H)=>new T.WebGLRenderTarget(W,H,{type:zwevend,minFilter:T.NearestFilter,magFilter:T.NearestFilter});
  return {det,vol,kleurbeeld,diepte,lijnen,verf,gdoel, toon(kam,s,b){ const W=R.domElement.width,H=R.domElement.height,k=R.getPixelRatio()<1.5&&W*H<2.2e6?2:1;
      if(!rc||rc.width!=W||rc.height!=H){ [rc,rg,re].forEach(x=>x&&x.dispose()); rc=new T.WebGLRenderTarget(W,H,{type:T.HalfFloatType,samples:4}); rg=gdoel(W*k,H*k); re=new T.WebGLRenderTarget(W*k,H*k,{depthBuffer:false}) }
      R.setRenderTarget(rc); kleurbeeld(kam,s); diepte(kam,rg); const un=Math.min(H,W*1.1)/800/(b?b.k:1); lijnen(kam,rg,re,Math.max(1,k*un),k*un); b?verf(rc.texture,re.texture,b.P.w*W,b.P.h*H,s,un,[-b.P.x*W,-(1-b.P.y-b.P.h)*H,W,H]):verf(rc.texture,re.texture,W,H,s,un) }, vrij(){[rc,rg,re].forEach(x=>x&&x.dispose()); rc=rg=re=null}};
}
