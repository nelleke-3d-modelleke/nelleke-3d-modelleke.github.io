"""glb.py <repomap> <scene> <uit>   zet renders/<scene>.npz van een model klaar voor glb.mjs (ruwe driehoeken, plaatsingen, kleuren, buurpanden)."""
import json,os,re,sys,numpy as np
GLAD=re.compile(r'Kikker|Draak|Hondenkop|Kop op|Bloemknoppen|Toren - (rozet|middenbuis)|Kroon - lelies|Straal|Wateropp|Spetters|Water over|Kom -|Gazon|Kap - dakleer|Wiek - Zeil|Vlag|Belt -')   # vloeiende vormen: krijgen zachte normalen
R,sc,uit=sys.argv[1].rstrip('/')+'/',sys.argv[2],sys.argv[3]; Z=np.load(R+'renders/%s.npz'%sc); K=json.load(open(R+'scripts/kleuren.json')); D=[]; b=open(uit+'.bin','wb'); p=0
def zet(a):
    global p; b.write(a.tobytes()); q=p; p+=a.nbytes; return q
for i,m in enumerate(json.loads(str(Z['meta']))):
    v,f,M=Z['v%d'%i],Z['f%d'%i],Z['m%d'%i]
    if not len(f): continue
    v,inv=np.unique(np.round(v,1),axis=0,return_inverse=True); f=inv.reshape(-1)[f]; f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])]
    s_=np.sort(f,1); u_,e_=np.unique(s_,axis=0,return_index=True); f=f[np.sort(e_)]   # voor- en achterkant apart getekend: een ervan is genoeg, anders vallen dunne doeken weg bij het vereenvoudigen
    fase='M' if m[0].startswith('Markies') else 'W' if m[0].startswith(('Wiek -','Askop')) else m[2][0] if len(m)>2 and m[2][0] in 'BC' else ''
    D.append(dict(naam=m[0],kleur=m[1],fase=fase,glad=int(bool(GLAD.match(m[0]))),v=zet((v/1000).astype('<f4')),nv=len(v),f=zet(f.astype('<u4')),nf=len(f),m=(M*np.array([[1,1,1,.001]]*4)).tolist()))
q=R+'scripts/lokaal/buurt.npz'
if os.path.exists(q):
    B=np.load(q); t=B['t'].astype(float); ii=B['i']; lo=np.full(int(ii.max())+1,99.); np.minimum.at(lo,ii,t[...,2].min(1)); t[...,2]=np.where(t[...,2]<lo[ii][:,None]+.4,-1.,t[...,2])
    v,inv=np.unique(np.round(t.reshape(-1,3),2),axis=0,return_inverse=True); f=inv.reshape(-1,3); D.append(dict(naam='omgeving',kleur='omgeving',fase='O',v=zet(v.astype('<f4')),nv=len(v),f=zet(f.astype('<u4')),nf=len(f),m=[np.eye(4).tolist()]))
json.dump(dict(delen=D,kleuren=K),open(uit+'.json','w'))
