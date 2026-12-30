// tekenstijlen voor de kaart, met de namen en kleuren van de 3D-weergave (bron/stijl.js)
// a: r = pand, g = weg, b = water; b: r = gras, g = bos, b = spoor en grenzen tussen panden
const fs = `precision highp float;varying vec2 u;uniform sampler2D ta,tb;uniform vec2 maat,plek;uniform float un,z;uniform int s;
float h(vec2 p){p=floor(p*1024.+.5)/1024.;vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float r(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float r4(vec2 p){return r(p)*.5+r(p*2.1+5.)*.27+r(p*4.3+9.)*.15+r(p*8.7)*.08;}
float arc(vec2 p,float a,float f,float z){float k=cos(a),l=sin(a);vec2 q=vec2(k*p.x+l*p.y,-l*p.x+k*p.y);float w=r(vec2(q.x*.012,q.y*.05)+z)*1.6+r(q*.09+z)*.35;float b=abs(fract(q.y*f+w*.55)-.5)*2.;return smoothstep(.42,.95,b)*(.45+.55*smoothstep(.25,.6,r(vec2(q.x*.035,floor(q.y*f+w*.55)*7.3+z))));}
// pand, water, groen (gras .5, bos 1), weg; elk vlak dekt wat eronder ligt
vec4 V(vec2 q){vec3 a=texture2D(ta,q).rgb;vec2 b=texture2D(tb,q).rg;float pa=a.r,we=a.g*(1.-pa),wa=a.b*(1.-pa)*(1.-we);return vec4(pa,wa,max(b.r*.5,b.g)*(1.-pa)*(1.-we)*(1.-a.b),we);}
void main(){vec2 px=un/maat;vec2 p=(u-.5)*maat/un+plek;float kor=r(p*1.7)*.6+r(p*.8+7.)*.4,vlek=r4(p*.018+3.);vec2 wb=(vec2(r(p*.045),r(p*.045+40.))-.5)*3.2*px;
bool los=s==1||s==2||s==4||s>7;vec2 q=los?u+wb:u;vec4 v=V(q);vec4 lo=v,ho=v,l3=v,h3=v,dik=vec4(0.);
for(int i=0;i<8;i++){float t=float(i)*.7854;vec2 d=vec2(cos(t),sin(t));vec4 x=V(q+d*(.3+.35*z)*px);lo=min(lo,x);ho=max(ho,x);dik=max(dik,abs(V(q+d*(.8+2.2*z)*px)-v));if(los){x=V(q-wb*2.1+d*.45*px+vec2(.8,-.5)*px);if(i==0)l3=h3=x;l3=min(l3,x);h3=max(h3,x);}}vec4 e=smoothstep(.25,.85,ho-lo),e2=h3-l3;
float P=v.x,W=v.y,G=v.z,R=v.w,sp=texture2D(tb,q).b,sch=max(V(u+vec2(-3.4,3.4)*z*px).x,V(u+vec2(-1.7,1.7)*z*px).x)*(1.-P);
float li=max(max(e.x,sp),max(e.y*.8,e.w*.35)),l2=max(e2.x,e2.y*.7);vec3 o;
if(s==1){float t=.10*P+max(P*arc(p,.72,.2,1.)*.42,P*arc(p,-.5,.22,5.)*.16*step(.5,r(p*.02)));t=max(t,W*(.05+arc(p,.06,.15,3.)*.42));t=max(t,G*(arc(p,1.2,.17,9.)*.34));t=max(t,sch*.38);t=max(t,max(li*.9,l2*.42)*(.6+.55*kor));o=mix(vec3(.972,.966,.95)-.022*(kor-.5),vec3(.15,.15,.17),clamp(t,0.,1.));}
else if(s==2){float y=dot(p,vec2(.707,.707))+(r(p*.05)-.5)*1.6,a=abs(fract(y/4.6)-.5)*2.,t=P*smoothstep(.62,.78,a)*step(.22,r(vec2(dot(p,vec2(.707,-.707))*.05,floor(y/4.6)*5.3)));
 float w=p.y+sin(p.x*.09+r(p*.02)*6.)*1.4,wi=floor(w/7.);t=max(t,W*smoothstep(.74,.86,abs(fract(w/7.)-.5)*2.)*step(.45,r(vec2(p.x*.03+wi*3.7,wi*9.1))));
 vec2 c=floor(p/7.);vec2 m=fract(p/7.)-.5-(vec2(h(c),h(c+5.))-.5)*.6;float bo=abs(length(m)-.24);t=max(t,smoothstep(.75,.95,G)*smoothstep(.10,.05,bo)*step(.3,h(c+9.))*step(m.y*.7-m.x,.12));t=max(t,G*step(G,.75)*smoothstep(.12,.07,length(m))*step(.72,h(c+3.)));
 t=max(t,sch*.95);t=max(t,smoothstep(.25,.6,max(e.x,max(sp,max(e.y,e.w*.55)))));o=mix(vec3(.968,.957,.93),vec3(.06,.06,.07),clamp(t,0.,1.));}
else if(s==3){vec2 g=abs(fract(p/20.)-.5)*20.,Q=abs(fract(p/100.)-.5)*100.;float ra=max(smoothstep(9.2,9.9,max(g.x,g.y))*.07,smoothstep(49.,49.8,max(Q.x,Q.y))*.13);
 float t=max(li*.95,P*(.12+.30*smoothstep(.72,.95,abs(fract((p.x+p.y)/8.)-.5)*2.)));t=max(t,W*(.05+.26*smoothstep(.75,.95,abs(fract(p.y/6.)-.5)*2.)));vec2 c=abs(fract(p/12.)-.5)*12.;t=max(t,G*.32*step(min(c.x,c.y),.5)*step(max(c.x,c.y),2.));o=mix(vec3(.055,.215,.41)*(1.+.16*(r4(p*.02)-.5)+.06*(kor-.5)),vec3(.93,.96,1.),clamp(t*(.82+.25*kor)+ra,0.,1.));}
else if(s==4||s==10){vec3 pap=vec3(.985,.978,.96);float lt=s==10?.72:1.;vec2 c=floor(p/70.);float to=r(p*.013+20.);
 vec3 k=pap;k=mix(k,vec3(.945,.915,.84),.45*(1.-P)*(1.-W)*(1.-R)*(1.-G));k=mix(k,mix(vec3(.80,.86,.62),vec3(.50,.66,.42),smoothstep(.5,1.,G)),smoothstep(.1,.45,G));k=mix(k,mix(vec3(.45,.68,.84),vec3(.62,.82,.90),r4(p*.02)),W);k=mix(k,mix(vec3(.83,.52,.38),vec3(.88,.70,.46),smoothstep(.35,.65,to)),P);
 k=1.-(1.-k)*lt*(.62+.62*vlek)*(.88+.24*r4(p*.06+20.));k=mix(k,pap,smoothstep(.6,.85,r4(p*.03+80.))*.35);float po=max(dik.x*P,max(dik.y*W,dik.z*step(.2,G)));k*=1.-.15*po;k*=mix(vec3(1.),vec3(.76,.76,.86),sch*.8);k=1.-(1.-k)*(.94+.12*kor);
 float t=s==4?max(li*.42,l2*.12)*(.5+.6*kor):max(max(li*.85,l2*.35)*(.55+.55*kor),P*arc(p,.86,.3,1.)*.18+smoothstep(.7,1.,G)*arc(p,1.2,.2,4.)*.16);o=mix(k,vec3(.19,.18,.2),clamp(t,0.,1.))-.02*(kor-.5);}
else if(s==5){vec3 a=vec3(.984,.945,.863),n=vec3(.094,.173,.224);o=mix(a,vec3(.955,.86,.70),(1.-P)*(1.-W)*(1.-R)*(1.-G));o=mix(o,vec3(.74,.79,.58),smoothstep(.2,.3,G));o=mix(o,vec3(.42,.58,.45),smoothstep(.7,.8,G));o=mix(o,mix(vec3(.50,.72,.72),vec3(.62,.79,.78),step(.5,fract(p.y/34.))),smoothstep(.4,.6,W));o=mix(o,n,smoothstep(.4,.6,sch));o=mix(o,vec3(.79,.19,.17),smoothstep(.4,.6,P));o=mix(o,n,smoothstep(.3,.7,max(sp,e.y*.6)));o=mix(o,a,.05*step(.8,kor));}
else if(s==6){vec3 a=vec3(.985,.965,.915),ro=vec3(.80,.115,.13),gr=vec3(.02,.40,.25),n=vec3(.085,.115,.09);float pt=length(fract(mat2(.866,.5,-.5,.866)*p/5.2)-.5);o=mix(a,gr,smoothstep(.2,.3,G)*(1.-smoothstep(0.,.1,pt-(G>.75?.42:.23))));o=mix(o,gr,smoothstep(.4,.6,W));o=mix(o,n,smoothstep(.4,.6,sch));o=mix(o,ro,smoothstep(.4,.6,P));o=mix(o,n,smoothstep(.3,.7,max(sp,e.x)));o=mix(o,a,.06*step(.82,kor));}
else if(s==7){o=vec3(1.);o=mix(o,vec3(.93),smoothstep(.2,.3,G));o=mix(o,vec3(.84),smoothstep(.4,.6,W));o=mix(o,vec3(.60),smoothstep(.4,.6,sch));o=mix(o,vec3(1.),smoothstep(.4,.6,P));o=mix(o,vec3(.13),smoothstep(.2,.7,max(max(e.x,sp),max(e.y,e.w*.45))));}
else{bool nl=s==9;vec3 pap=nl?vec3(.945,.898,.824)*(1.+.028*(kor-.5)+.03*(r4(p*.02)-.5)):vec3(.992,.99,.982);o=pap;
 vec2 d=vec2(.94,.34),n=vec2(-.34,.94);float y=dot(p,n)/13.+(r(p*.015)-.5)*.6,id=floor(y),dr=smoothstep(.2,.8,r(vec2(dot(p,d)*.02,y*9.))),rand=smoothstep(.8,.97,abs(fract(y)-.5)*2.);
 float x=dot(p,d)/150.+h(vec2(floor(id/4.),3.))*7.,kz=h(vec2(floor(x),floor(id/4.)+11.));
 vec3 kp=nl?(kz<.3?vec3(.902,.659,.18):kz<.62?vec3(.914,.471,.196):kz<.9?vec3(.722,.247,.18):vec3(.09,.176,.286)):(kz<.35?vec3(.93,.45,.36):kz<.65?vec3(.96,.66,.40):kz<.85?vec3(.90,.55,.62):vec3(.72,.58,.80));
 o=mix(o,nl?vec3(.72,.72,.42):vec3(.76,.87,.50),smoothstep(.2,.3,G)*(nl?.8:.9));o=mix(o,nl?vec3(.50,.53,.27):vec3(.42,.70,.42),smoothstep(.7,.8,G)*.95);o=mix(o,nl?vec3(.185,.40,.576):vec3(.42,.70,.90),smoothstep(.4,.6,W)*.95);
 float hal=dik.x*(1.-P);o=mix(o,kp,smoothstep(.4,.6,P)*.95);float ink=max(P,max(W,step(.2,G)));o*=1.-ink*(.07*dr+.10*rand);o=mix(o,pap*1.03,(1.-ink)*hal*.6);o=mix(o,o*vec3(.62,.62,.74),sch*.9);
 float wit=V(q+vec2(2.4,2.4)*px).x-V(q+vec2(4.,4.)*px).x;o=mix(o,vec3(1.,.985,.95),smoothstep(.4,.8,abs(wit))*P*step(.45,r(p*.03+31.))*.85);
 float t=max(max(max(dik.x*P*.5*z,e.x),sp),max(e.y*.8,e2.x*.35))*(.85+.2*kor);o=mix(o,nl?vec3(.075,.10,.17):vec3(.07,.06,.09),clamp(smoothstep(.15,.75,t),0.,1.));}
gl_FragColor=vec4(o,1.);}`;
export function maak(doek) {
  const g = doek.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: true }); if (!g) return null;
  const pr = g.createProgram(); for (const [t, b] of [[g.VERTEX_SHADER, 'attribute vec2 a;varying vec2 u;void main(){u=vec2(a.x,1.-a.y);gl_Position=vec4(a*2.-1.,0.,1.);}'], [g.FRAGMENT_SHADER, fs]]) { const x = g.createShader(t); g.shaderSource(x, b); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) { console.warn(g.getShaderInfoLog(x)); return null; } g.attachShader(pr, x); }
  g.linkProgram(pr); g.useProgram(pr); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([0, 0, 2, 0, 0, 2]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(pr, 0, 'a'); g.vertexAttribPointer(g.getAttribLocation(pr, 'a'), 2, g.FLOAT, false, 0, 0);
  const U = n => g.getUniformLocation(pr, n), L = Object.fromEntries(['ta', 'tb', 'maat', 'plek', 'un', 'z', 's'].map(n => [n, U(n)])), M = [0, 1].map(i => { const t = g.createTexture(); g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); for (const [k, w] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, w); return document.createElement('canvas').getContext('2d', { alpha: false }); });
  g.uniform1i(L.ta, 0); g.uniform1i(L.tb, 1);
  return (D, stijl, b, h, r, s, tx, ty) => { // tx, ty: plek van de oorsprong van de paden op het scherm
    if (r < 1.5) { b *= 2; h *= 2; r *= 2; } // gewoon scherm: dubbel zo fijn tekenen
    if (doek.width !== b || doek.height !== h) { doek.width = b; doek.height = h; g.viewport(0, 0, b, h); }
    M.forEach((m, i) => {
      if (m.canvas.width !== b || m.canvas.height !== h) { m.canvas.width = b; m.canvas.height = h; }
      m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = 'source-over'; m.fillStyle = '#000'; m.fillRect(0, 0, b, h); m.globalCompositeOperation = 'lighter'; m.setTransform(r * s / 2, 0, 0, r * s / 2, r * tx, r * ty);
      for (const [n, k] of i ? [['gras', '#f00'], ['bos', '#0f0']] : [['pand', '#f00'], ['weg', '#0f0'], ['water', '#00f']]) { m.fillStyle = k; m.fill(D[n], 'evenodd'); }
      if (i) { m.strokeStyle = '#00f'; m.lineWidth = Math.max(5, 3 / s); m.stroke(D.spoor); if (s > 1) { m.strokeStyle = '#0000a0'; m.lineWidth = 2 / s; m.stroke(D.pand); } }
      g.activeTexture(g.TEXTURE0 + i); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, m.canvas);
    });
    g.uniform2f(L.maat, b, h); g.uniform2f(L.plek, b / r / 2 - tx + 3500 * -2 * s, h / r / 2 - ty - 1850 * 2 * s); g.uniform1f(L.un, r); g.uniform1f(L.z, Math.min(1.15, Math.max(.3, s / 1.1))); g.uniform1i(L.s, stijl); g.drawArrays(g.TRIANGLES, 0, 3);
  };
}
