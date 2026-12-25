// Render in de browser: telt honderden beelden op, elk met een andere plek op de zon en de hemel. Zo ontstaan zachte schaduwen, licht dat in hoeken afneemt en gladde randen.
import * as T from 'three';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
const vs='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export function maakRender({R,S,cam,zon,hemi,mid,straal,lang}){
  const w0=R.domElement.width,h0=R.domElement.height,k=lang/Math.max(w0,h0),W=Math.round(w0*k),H=Math.round(h0*k), vlot=R.extensions.has('EXT_color_buffer_float')&&R.extensions.has('OES_texture_float_linear')?T.FloatType:T.HalfFloatType;
  const rt=new T.WebGLRenderTarget(W,H,{type:T.HalfFloatType,samples:0}), som=[0,1].map(()=>new T.WebGLRenderTarget(W,H,{type:vlot,depthBuffer:false}));
  const mengM=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{a:{value:null},b:{value:rt.texture},k:{value:1}},vertexShader:vs,fragmentShader:'varying vec2 u;uniform sampler2D a,b;uniform float k;void main(){gl_FragColor=mix(texture2D(a,u),vec4(min(texture2D(b,u).rgb,vec3(7.)),1.),k);}'}), meng=new FullScreenQuad(mengM);
  const eindM=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{a:{value:null}},vertexShader:vs,fragmentShader:'varying vec2 u;uniform sampler2D a;void main(){gl_FragColor=vec4(texture2D(a,u).rgb,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}), eind=new FullScreenQuad(eindM);
  const hemel=new T.DirectionalLight(hemi.color,0), oud={p:zon.position.clone(),z:hemi.color.clone(),g:hemi.groundColor.clone(),i:hemi.intensity}; hemel.castShadow=true; Object.assign(hemel.shadow.camera,{left:zon.shadow.camera.left,right:zon.shadow.camera.right,top:zon.shadow.camera.top,bottom:zon.shadow.camera.bottom,near:straal,far:straal*5}); hemel.shadow.mapSize.setScalar(Math.min(2048,zon.shadow.mapSize.x)); hemel.shadow.bias=-.0005; hemel.shadow.normalBias=.05; hemel.target=zon.target;
  hemel.intensity=2*.86*oud.i; S.add(hemel); hemi.color.copy(oud.z).multiplyScalar(.14); hemi.groundColor.copy(oud.g).multiplyScalar(.62);
  const as=oud.p.clone().sub(mid).normalize(), x=new T.Vector3(0,1,0).cross(as).normalize(), y=as.clone().cross(x), frac=t=>t-Math.floor(t); let n=0;
  return {W,H,get n(){return n}, stap(){ const a=frac(.5+n*.7548776662),b=frac(.5+n*.5698402910),c=frac(.5+n*.8191725134),d=frac(.5+n*.6710436067),e=frac(.5+n*.5497004779),f=frac(.5+n*.6180339887);
      const r=.011*Math.sqrt(a),q=6.2832*b; zon.position.copy(as).addScaledVector(x,r*Math.cos(q)).addScaledVector(y,r*Math.sin(q)).normalize().multiplyScalar(straal*3).add(mid);
      const h=.03+.97*c,s=Math.sqrt(1-h*h),g=6.2832*d; hemel.position.set(s*Math.cos(g),h,s*Math.sin(g)).multiplyScalar(straal*3).add(mid);
      cam.setViewOffset(W,H,e-.5,f-.5,W,H); R.shadowMap.needsUpdate=true; R.setRenderTarget(rt); R.render(S,cam); cam.clearViewOffset();
      mengM.uniforms.a.value=som[0].texture; mengM.uniforms.k.value=1/(n+1); R.setRenderTarget(som[1]); meng.render(R); som.reverse(); n++; R.setRenderTarget(null); this.toon() },
    toon(){ eindM.uniforms.a.value=som[0].texture; eind.render(R) },
    async blob(){ const pr=R.getPixelRatio(), m=R.getSize(new T.Vector2()); R.setPixelRatio(1); R.setSize(W,H,false); this.toon(); const c=document.createElement('canvas'); c.width=W; c.height=H; c.getContext('2d').drawImage(R.domElement,0,0); R.setPixelRatio(pr); R.setSize(m.x,m.y,false); this.toon(); return new Promise(f=>c.toBlob(f,'image/jpeg',.93)) },
    weg(){ S.remove(hemel); hemel.shadow.dispose(); hemel.dispose(); zon.position.copy(oud.p); hemi.color.copy(oud.z); hemi.groundColor.copy(oud.g); rt.dispose(); som.forEach(s=>s.dispose()); mengM.dispose(); eindM.dispose(); meng.dispose(); eind.dispose(); R.shadowMap.needsUpdate=true } };
}
