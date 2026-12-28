// JPG-schrijver die het beeld strook voor strook krijgt, zodat een groot vel nooit in zijn geheel in het geheugen staat. Draait als worker.
const ZZ=[0,1,8,16,9,2,3,10,17,24,32,25,18,11,4,5,12,19,26,33,40,48,41,34,27,20,13,6,7,14,21,28,35,42,49,56,57,50,43,36,29,22,15,23,30,37,44,51,58,59,52,45,38,31,39,46,53,60,61,54,47,55,62,63];
const QY=[16,11,10,16,24,40,51,61,12,12,14,19,26,58,60,55,14,13,16,24,40,57,69,56,14,17,22,29,51,87,80,62,18,22,37,56,68,109,103,77,24,35,55,64,81,104,113,92,49,64,78,87,103,121,120,101,72,92,95,98,112,100,103,99];
const QC=[17,18,24,47,99,99,99,99,18,21,26,66,99,99,99,99,24,26,56,99,99,99,99,99,47,66,99,99,99,99,99,99,...Array(32).fill(99)];
const hex=s=>Uint8Array.from(s.match(/../g),x=>parseInt(x,16));
// standaardtabellen uit bijlage K van de JPEG-norm: eerst het aantal codes per lengte, dan de waarden
const DCY=hex('00010501010101010100000000000000'+'000102030405060708090a0b'), DCC=hex('00030101010101010101010000000000'+'000102030405060708090a0b');
const ACY=hex('0002010303020403050504040000017d'+'01020300041105122131410613516107227114328191a1082342b1c11552d1f02433627282090a161718191a25262728292a3435363738393a434445464748494a535455565758595a636465666768696a737475767778797a838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae1e2e3e4e5e6e7e8e9eaf1f2f3f4f5f6f7f8f9fa');
const ACC=hex('00020102040403040705040400010277'+'0001020311040521310612415107617113223281081442 91a1b1c109233352f0156272d10a162434e125f11718191a262728292a35363738393a434445464748494a535455565758595a636465666768696a737475767778797a82838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae2e3e4e5e6e7e8e9eaf2f3f4f5f6f7f8f9fa'.replace(' ',''));
const boom=t=>{const c=new Uint16Array(256), l=new Uint8Array(256); let k=0,p=16; for(let i=0;i<16;i++){for(let j=0;j<t[i];j++){c[t[p]]=k++;l[t[p++]]=i+1} k<<=1} return {c,l}};
export function schrijver({W,H,kwaliteit=93,dpi=300}){
  const f=kwaliteit<50?5000/kwaliteit:200-kwaliteit*2, tab=q=>q.map(v=>Math.max(1,Math.min(255,Math.floor((v*f+50)/100)))), qs=[tab(QY),tab(QC)], af=[1,1.387039845,1.306562965,1.175875602,1,.785694958,.541196100,.275899379];
  const deel=qs.map(q=>Float32Array.from(q,(v,i)=>1/(v*af[i>>3]*af[i&7]*8))), D=[boom(DCY),boom(DCC)], A=[boom(ACY),boom(ACC)];
  const delen=[]; let u=new Uint8Array(1<<20), p=0, bits=0, nb=0;
  const byte=b=>{u[p++]=b}, woord=w=>{byte(w>>8);byte(w&255)}, leeg=()=>{delen.push(new Blob([u.subarray(0,p)]));p=0};
  const zet=(c,l)=>{ bits=bits<<l|c; nb+=l; while(nb>=8){nb-=8; const b=bits>>nb&255; u[p++]=b; if(b==255)u[p++]=0} bits&=(1<<nb)-1 };
  const seg=(m,d)=>{woord(m);woord(d.length+2);for(const b of d)byte(b)};
  woord(0xffd8); seg(0xffe0,[74,70,73,70,0,1,1,1,dpi>>8,dpi&255,dpi>>8,dpi&255,0,0]);
  seg(0xffdb,[0,...ZZ.map(i=>qs[0][i]),1,...ZZ.map(i=>qs[1][i])]); seg(0xffc0,[8,H>>8,H&255,W>>8,W&255,3,1,0x11,0,2,0x11,1,3,0x11,1]);
  seg(0xffc4,[0,...DCY,0x10,...ACY,1,...DCC,0x11,...ACC]); seg(0xffda,[3,1,0,2,0x11,3,0x11,0,63,0]);
  const BW=Math.ceil(W/8), vak=[0,1,2].map(()=>new Float32Array(BW*64)), vorig=[0,0,0], z=new Int32Array(64), d=new Float32Array(64); let rij=0, gedaan=0;
  const dct=(d,o,s)=>{ const a0=d[o]+d[o+7*s],a7=d[o]-d[o+7*s],a1=d[o+s]+d[o+6*s],a6=d[o+s]-d[o+6*s],a2=d[o+2*s]+d[o+5*s],a5=d[o+2*s]-d[o+5*s],a3=d[o+3*s]+d[o+4*s],a4=d[o+3*s]-d[o+4*s];
    let b0=a0+a3,b3=a0-a3,b1=a1+a2,b2=a1-a2; d[o]=b0+b1; d[o+4*s]=b0-b1; const z1=(b2+b3)*.707106781; d[o+2*s]=b3+z1; d[o+6*s]=b3-z1;
    b0=a4+a5; b1=a5+a6; b2=a6+a7; const z5=(b0-b2)*.382683433,z2=.541196100*b0+z5,z4=1.306562965*b2+z5,z3=b1*.707106781,z11=a7+z3,z13=a7-z3; d[o+5*s]=z13+z2; d[o+3*s]=z13-z2; d[o+s]=z11+z4; d[o+7*s]=z11-z4 };
  const getal=v=>32-Math.clz32(v<0?-v:v);
  const blokrij=()=>{ for(let b=0;b<BW;b++)for(let k=0;k<3;k++){ const t=k?1:0, v=vak[k], q=deel[t], dc=D[t], ac=A[t]; for(let y=0,i=0;y<8;y++){const o=y*BW*8+b*8;for(let x=0;x<8;x++)d[i++]=v[o+x]}
      for(let i=0;i<64;i+=8)dct(d,i,1); for(let i=0;i<8;i++)dct(d,i,8); let eind=0; for(let i=0;i<64;i++){const j=ZZ[i],r=Math.round(d[j]*q[j]);z[i]=r;if(r)eind=i}
      const ver=z[0]-vorig[k], n=getal(ver); vorig[k]=z[0]; zet(dc.c[n],dc.l[n]); if(n)zet(ver<0?ver+(1<<n)-1:ver,n);
      let nul=0; for(let i=1;i<=eind;i++){ const r=z[i]; if(!r){nul++;continue} while(nul>15){zet(ac.c[240],ac.l[240]);nul-=16} const m=getal(r), s=nul<<4|m; zet(ac.c[s],ac.l[s]); zet(r<0?r+(1<<m)-1:r,m); nul=0 } if(eind<63)zet(ac.c[0],ac.l[0]);
      if(p>1<<19)leeg() } rij=0 };
  const vul=()=>{for(const v of vak)for(let y=rij;y<8;y++)v.copyWithin(y*BW*8,(rij-1)*BW*8,rij*BW*8)};
  return { // px = RGBA, begin = eerste beeldpunt, stap = beeldpunten per regel, n = aantal regels
    regels(px,begin,stap,n){ for(let y=0;y<n&&gedaan<H;y++,gedaan++){ let i=(begin+y*stap)*4, o=rij*BW*8; const [Y,B,R]=vak; for(let x=0;x<BW*8;x++,o++){ const r=px[i],g=px[i+1],b=px[i+2]; if(x<W-1)i+=4; Y[o]=.299*r+.587*g+.114*b-128; B[o]=-.168736*r-.331264*g+.5*b; R[o]=.5*r-.418688*g-.081312*b } if(++rij==8)blokrij() } },
    klaar(){ if(gedaan!=H)throw Error(`${gedaan} van ${H} regels`); if(rij){vul();blokrij()} if(nb)zet((1<<8-nb)-1,8-nb); woord(0xffd9); leeg(); return new Blob(delen,{type:'image/jpeg'}) } } }
if(typeof WorkerGlobalScope!='undefined'&&self instanceof WorkerGlobalScope){ let S; self.onmessage=({data:m})=>{ try{ if(m.begin)S=m.begin.map(schrijver); else if(m.px){for(const [k,...w] of m.werk)S[k].regels(m.px,...w); postMessage({ok:1})} else postMessage({klaar:S.map(s=>s.klaar())}) }catch(e){postMessage({fout:String(e)})} } }
