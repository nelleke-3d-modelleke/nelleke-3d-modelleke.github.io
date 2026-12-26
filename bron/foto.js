// Fotostand: verwering en structuur op elk materiaal, spiegelingen, licht dat van vlak naar vlak kaatst en de kleurcurve van een camera.
import * as T from 'three';
// kleurcurve: AgX met iets meer contrast, zoals de Blender-beelden
T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',`vec3 CustomToneMapping( vec3 color ) { vec3 c=pow(AgXToneMapping(color),vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),.78); float l=dot(c,vec3(.2126,.7152,.0722)); c=clamp(mix(vec3(l),c,1.14),0.,1.); return pow(c,vec3(2.2)); }`);
export const fotoU=()=>({uFoto:{value:1},uGI:{value:0},uGk:{value:null},uGd:{value:null},uGv:{value:new T.Matrix4()},uGp:{value:new T.Matrix4()},uGn:{value:0},uGl:{value:10},uGg:{value:new T.Color()},uGy:{value:0}});
export const FOTOKOP=`uniform float uFoto,uGI,uGn,uGl,uGy;uniform sampler2D uGk,uGd;uniform mat4 uGv,uGp;uniform vec3 uGg;varying float vId;
float ig(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float fz(vec2 u){float d=textureLod(uGd,u,0.).r*2.-1.;return uGp[2][3]<-.5?uGp[3][2]/(d+uGp[2][2]):(d-uGp[3][2])/-uGp[2][2];}
// loopt met een straal door het beeld; geeft het licht op de plek waar hij iets raakt (w=1), anders w=0
vec4 loop(vec3 o,vec3 r,float j,float lod){float t=0.,s;for(int i=0;i<18;i++){float k=(float(i)+j)/18.;s=uGl*k*k*k+.015+k*.12;float dt=s-t;t=s;vec3 v=(uGv*vec4(o+r*t,1.)).xyz;vec4 c=uGp*vec4(v,1.);if(c.w<=0.)break;vec2 u=c.xy/c.w*.5+.5;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)break;float z=-v.z,q=fz(u);if(q<z-.004*z*.1&&q>z-clamp(dt*.8,.12,.9))return vec4(min(textureLod(uGk,u,lod).rgb,vec3(5.)),1.);}return vec4(0.);}
vec3 bol(vec3 n,vec2 e){float a=6.2831853*e.x,z=e.y*2.-1.,q=sqrt(max(0.,1.-z*z));return normalize(n*1.001+vec3(q*cos(a),q*sin(a),z));}
float vk(vec3 p){return rs(p)*.52+rs(p*2.3+7.)*.3+rs(p*5.1+3.)*.18;}
// tegelpatroon in wereldmaten: x = voeg, y = toeval per steen
vec2 steen(vec2 p,vec2 m,float v){float r=floor(p.y/m.y);p.x+=mod(r,2.)*.5*m.x;vec2 c=floor(p/m),f=p-c*m;vec2 d=min(f,m-f);return vec2(1.-smoothstep(v*.6,v*1.4,min(d.x,d.y)),hs(vec3(c,3.)));}
`;
const PLEIS=/^(stuc|gwit|gbeige|gcreme|roomwit|cement|pleister|zandsteen|zandgrijs|hardsteen|hardbruin|zuilsteen|grijssteen|lijst|plint|beeldsteen|steendonker|trede|beton|granito|kunststeen|kademuur|voeg|bakvoeg|loodwit|mwit|creme|blind|tuinsteen|terras)/, BAK=/^(k?bak\d|bbak|rbak|bak(steen|r\d)|steen\d|kerk|borst|schoor|zijb?\d|voor\d|muur\d|villa|pijler\d|strek|boogbak|tuin\d|witb|rood\d|geel\d|bruin\d|grijs\d|hout\d|bandsteen)/, DAK=/^(lei\d|leidonker|panr?\d?$)/, ZINK=/^(zink|lood$|dakzink|koper|bronsgroen|vilt|dakgrijs)/, STRAAT=/^(klinker|keien|waaier|bestrating|klinkgrijs|grond|halfverharding|kei$)/, TEGEL=/^(tegel|trottoir)/, ZAND=/^(halfverharding|aarde|grind|ballast|gzand)/, VERF=/^(wit$|deur|raam|luik|roede|poort|bruin$|hout|eiken|bakhout|donker$|zwart|ijzer|mgroen|groen$|paal|goot|hek)/;
// stukje shader per soort materiaal; p = plek in meters, nW = richting van het vlak, w = grootte van een beeldpunt in meters
export function vlakcode(n){
  const bult=(k,a,b=.03)=>`{float q=(1.-smoothstep(${b*.3},${b},w));if(q>0.)normal=normalize(normal+(viewMatrix*vec4(vec3(rs(p*${k}.),rs(p*${k}.+9.),rs(p*${k}.+17.))-.5,0.)).xyz*q*${a});}`, tint=(a,b)=>`diffuseColor.rgb*=mix(${a},${b},`;
  const vocht='float hg=vWp.y-uGy;diffuseColor.rgb*=1.-.26*(1.-smoothstep(0.,1.1,hg+.9*(vk(p*1.4)-.5)))*wand;', streep='diffuseColor.rgb*=1.-.24*wand*smoothstep(.5,.78,rs(vec3(p.x*4.,p.y*.35,p.z*4.))*.6+rs(vec3(p.x*13.,p.y*.8,p.z*13.))*.4);';
  let c='';
  if(n=='glas'||n=='glaslicht') c=`normal=normalize(normal+(viewMatrix*vec4(rs(p*1.7)-.5,rs(p*1.7+5.)-.5,rs(p*1.7+11.)-.5,0.)).xyz*.010);roughnessFactor=.03;`;
  else if(n=='water') c=`{float q=1.-smoothstep(.05,.6,w);normal=normalize(normal+(viewMatrix*vec4(vk(p*vec3(2.,1.,3.))-.5,0.,vk(p*vec3(2.,1.,3.)+20.)-.5,0.)).xyz*.12*q);roughnessFactor=.04;}`;
  else if(n=='woeligwater') c=`{float q=1.-smoothstep(.03,.3,w);vec3 a=p*vec3(11.,1.,11.);normal=normalize(normal+(viewMatrix*vec4(vk(a)-.5+.5*(vk(a*3.1)-.5),0.,vk(a+20.)-.5+.5*(vk(a*3.1+20.)-.5),0.)).xyz*.5*q);roughnessFactor=.05;}`;
  else if(n=='schuim'||n=='waterstraal') c=`roughnessFactor=.12;`;
  else if(n=='omgeving') c=`{ // buurpanden: rustige tinten per gevel, pannendaken en vage ramen
    float id=hs(floor(nW*4.+.5)+floor(vec3(dot(vWp,nW)*.5+.25)));float id2=fract(id*37.7);
    if(nW.y>.93)diffuseColor.rgb=vec3(.15,.15,.148)*mix(.7,1.25,id2)*mix(.8,1.15,vk(p*.5));
    else if(nW.y>.2){float g=1.-smoothstep(.05,.2,w);vec2 pq=steen(vec2(dot(vWp,normalize(cross(nW,vec3(0.,1.,0.)))),vWp.y),vec2(.24,.2),.012);diffuseColor.rgb=mix(vec3(.17,.082,.057),vec3(.095,.088,.085),step(.55,id))*mix(.8,1.2,id2)*(1.+g*(.3*(pq.y-.5)-.35*pq.x));}
    else if(nW.y>-.2){vec3 tg=normalize(cross(nW,vec3(0.,1.,0.)));float u=dot(vWp,tg),h=vWp.y-uGy;vec3 m=id<.62?mix(vec3(.21,.105,.075),vec3(.145,.085,.068),id2):mix(vec3(.40,.36,.30),vec3(.30,.29,.27),id2);
      if(id<.62){float g=1.-smoothstep(.01,.05,w);vec2 b=steen(vec2(u,h),vec2(.22,.066),.006);m=mix(m*mix(1.,mix(.75,1.25,b.y),g),vec3(.38,.34,.29),b.x*g*.7);}
      vec2 f=abs(vec2(fract(u/2.4+id*7.),fract((h+.1+id2*.3)/3.1))-vec2(.5,.52));float r=step(h,14.);float kz=r*(1.-smoothstep(.222,.222+w*.4,f.x))*(1.-smoothstep(.275,.275+w*.3,f.y)),ru=r*(1.-smoothstep(.195,.195+w*.4,f.x))*(1.-smoothstep(.25,.25+w*.3,f.y))*(1.-(1.-smoothstep(.012,.012+w*.4,f.x)));
      m*=mix(.8,1.12,vk(p*.5));diffuseColor.rgb=mix(mix(m,vec3(.46,.45,.41),kz),vec3(.035,.042,.05),ru);roughnessFactor=mix(.9,.08,ru);}
    }`;
  else if(BAK.test(n)&&!/^(hout|bruin)\d?$/.test(n)) c=`diffuseColor.rgb*=mix(1.,mix(.72,1.3,vId),stp)*mix(1.,mix(.78,1.24,rs(vWp*vec3(6.,16.,6.))),1.-stp);diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.33))),diffuseColor.rgb,mix(.8,1.12,fract(vId*17.3)));${tint('.80','1.16')}vk(p*.45));${tint('.86','1.12')}rs(p*31.));${vocht}${streep}${bult(40,.55)}`;
  else if(DAK.test(n)) c=`diffuseColor.rgb*=mix(.80,1.2,mix(rs(vWp*vec3(4.,9.,4.)),vId,stp));${tint('.8','1.15')}vk(p*.4));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.105,.055),.28*smoothstep(.55,.85,vk(p*1.7+4.)));roughnessFactor=mix(.45,.72,rs(p*3.));${bult(30,.3)}`;
  else if(ZINK.test(n)) c=`${tint('.78','1.18')}vk(p*vec3(1.2,.5,1.2)));${streep}roughnessFactor=.5+.2*rs(p*4.);${bult(9,.05)}`;
  else if(PLEIS.test(n)) c=`${tint('.84','1.10')}vk(p*.55));${tint('.93','1.06')}rs(p*24.));${streep}${vocht}diffuseColor.rgb*=mix(vec3(1.),vec3(1.,1.,.985),rs(p*.8+2.));${bult(55,.22)}`;
  else if(STRAAT.test(n)||n=='straat') c=`${n=='straat'?'diffuseColor.rgb*=vec3(.52,.50,.47);':''}{float g=1.-smoothstep(.012,.06,w);vec2 b=steen(p.xz,vec2(.21,.1),.007);float v=mix(1.,mix(.72,1.28,b.y),max(g,.12))*mix(.76,1.16,vk(p*.35))*mix(.9,1.1,rs(p*19.));vec3 k=diffuseColor.rgb*v;k=mix(k,k*vec3(1.08,.98,.9),fract(b.y*13.)*g);diffuseColor.rgb=mix(k,vec3(.085,.075,.06),b.x*g*.8+.1*(1.-g));normal=normalize(normal+(viewMatrix*vec4(b.y-.5,0.,fract(b.y*7.)-.5,0.)).xyz*.09*g);roughnessFactor=mix(.62,.9,rs(p*3.));}${bult(45,.3)}`;
  else if(TEGEL.test(n)) c=`{float g=1.-smoothstep(.015,.08,w);vec2 b=steen(p.xz,vec2(.3),.005);float wv=smoothstep(.7,.9,nW.y);diffuseColor.rgb*=mix(1.,mix(.84,1.14,b.y),g*wv)*mix(.8,1.12,vk(p*.4))*mix(.92,1.08,rs(p*23.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.085,.07),b.x*g*wv*.75);}${bult(50,.2)}`;
  else if(ZAND.test(n)) c=`diffuseColor.rgb*=mix(.82,1.14,vk(p*.5))*mix(1.,mix(.7,1.3,rs(p*70.)),1.-smoothstep(.01,.05,w))*mix(.9,1.1,rs(p*9.));${bult(60,.9)}`;
  else if(VERF.test(n)) c=`${tint('.88','1.08')}vk(p*1.3));roughnessFactor=mix(.38,.6,rs(p*3.));${vocht}${bult(20,.05)}`;
  else if(n=='gras') c='diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1))),diffuseColor.rgb,.78)*.82;';
  else if(/^(blad|perk|plant|bloem|olijf|haagblad)/.test(n)) c=`diffuseColor.rgb*=mix(.55,1.45,rs(p*27.));roughnessFactor=.6;`;
  else c=`${tint('.88','1.08')}vk(p*.8));${bult(40,.12)}`;
  return `if(uFoto>.5){vec3 p=vWp;float w=length(fwidth(vWp)),stp=step(.0,vId),wand=1.-smoothstep(.35,.7,abs(nW.y));${n=='omgeving'?'':'if(uGI>.5)w*=.7;'}${c}}`;
}
// gekaatst licht en spiegeling; vlak voor het einde van de lichtberekening
export const kaats=n=>{ const glad=/^(glas|glaslicht|water|woeligwater)$/.test(n); return `if(uFoto>.5){vec3 wn=inverseTransformDirection(normal,viewMatrix);
  ${glad?'material.specularColor=material.specularColorBlended=vec3('+(/water$/.test(n)?'.03':'.10')+');':''}
  if(uGI>.5){vec2 fc=gl_FragCoord.xy;vec2 e=vec2(fract(ig(fc)+uGn*.61803399),fract(ig(fc.yx+vec2(47.3,11.7))+uGn*.75487767));float j=fract(ig(fc+vec2(5.6,81.2))+uGn*.56984029);float af=length(vWp-cameraPosition);vec3 vn=inverseTransformDirection(nonPerturbedNormal,viewMatrix),o=vWp+vn*(.012+af*.0012);
    vec3 r=bol(wn,e);if(dot(r,vn)<0.)r=reflect(r,vn);vec4 g=loop(o,r,j,1.);vec3 li=g.w>.5?g.rgb:r.y<0.?uGg*smoothstep(0.,-.15,r.y):vec3(0.);reflectedLight.indirectDiffuse+=li*material.diffuseContribution;
    ${glad?`vec3 rr=reflect(normalize(vWp-cameraPosition),wn);if(dot(rr,vn)>0.){vec4 h=loop(o,rr,j,0.);if(h.w>.5)radiance=h.rgb;}`:`radiance*=.4*(1.-.7*g.w);`}}
  ${glad?'':'else radiance*=.4;'}}else radiance*=0.;
`};
