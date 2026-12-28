"""glb.py <repomap> <scene> <uit>   zet renders/<scene>.npz van een model klaar voor glb.mjs (ruwe driehoeken, plaatsingen, kleuren, buurpanden)."""
import json,os,re,sys,numpy as np
GLAD=re.compile(r'Geit -|Lantaarnpaal glad|Kikker|Draak|Hondenkop|Kop op|Bloemknoppen|Toren - (rozet|middenbuis)|Kroon - lelies|Straal|Wateropp|Spetters|Water over|Kom -|Gazon|Kap - dakleer|Wiek - Zeil|Vlag|Belt -')   # vloeiende vormen: krijgen zachte normalen
R,sc,uit=sys.argv[1].rstrip('/')+'/',sys.argv[2],sys.argv[3]; Z=np.load(R+'renders/%s.npz'%sc); K=json.load(open(R+'scripts/kleuren.json')); D=[]; b=open(uit+'.bin','wb'); p=0
def zet(a):
    global p; b.write(a.tobytes()); q=p; p+=a.nbytes; return q
for i,m in enumerate(json.loads(str(Z['meta']))):
    v,f,M=Z['v%d'%i],Z['f%d'%i],Z['m%d'%i]
    if not len(f) or m[0].startswith('Geit - patina'): continue
    v,inv=np.unique(np.round(v,1),axis=0,return_inverse=True); f=inv.reshape(-1)[f]; f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])]
    s_=np.sort(f,1); u_,e_=np.unique(s_,axis=0,return_index=True); f=f[np.sort(e_)]   # voor- en achterkant apart getekend: een ervan is genoeg, anders vallen dunne doeken weg bij het vereenvoudigen
    fase='T' if m[0].startswith('Boom ') else 'K' if m[0].startswith('Muziekkiosk') else 'M' if m[0].startswith('Markies') else 'W' if m[0].startswith(('Wiek -','Askop')) else m[2][0] if len(m)>2 and m[2][0] in 'BC' else ''
    D.append(dict(naam=m[0],kleur=m[1],fase=fase,glad=int(bool(GLAD.match(m[0]))),v=zet((v/1000).astype('<f4')),nv=len(v),f=zet(f.astype('<u4')),nf=len(f),m=(M*np.array([[1,1,1,.001]]*4)).tolist()))
# delen 'Geit - patina n' vormen samen een doorlopend oppervlak: samenvoegen, met de kleur per punt
G_=[(i,m) for i,m in enumerate(json.loads(str(Z['meta']))) if m[0].startswith('Geit - patina')]
if G_:
    lin=lambda c:np.array([x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]); t=np.concatenate([Z['v%d'%i][Z['f%d'%i]].reshape(-1,3) for i,_ in G_]); C=np.concatenate([np.repeat([lin(K[m[1]])],Z['f%d'%i].size,0) for i,m in G_])
    v,inv=np.unique(np.round(t,2),axis=0,return_inverse=True); inv=inv.ravel(); n=np.bincount(inv); c=np.stack([np.bincount(inv,C[:,j])/n for j in range(3)],1); f=inv.reshape(-1,3); f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])]
    D.append(dict(naam='Geit',kleur='patina',fase='',glad=1,v=zet((v/1000).astype('<f4')),nv=len(v),f=zet(f.astype('<u4')),nf=len(f),c=zet((c**(1/2.)*65535).astype('<u2').astype('<f4')),m=[np.eye(4).tolist()]))
q=R+'scripts/lokaal/buurt.npz'
if os.path.exists(q):
    B=np.load(q); t=B['t'].astype(float); ii=B['i']; lo=np.full(int(ii.max())+1,99.); np.minimum.at(lo,ii,t[...,2].min(1)); t[...,2]=np.where(t[...,2]<lo[ii][:,None]+.4,-1.,t[...,2])
    v,inv=np.unique(np.round(t.reshape(-1,3),2),axis=0,return_inverse=True); f=inv.reshape(-1,3); D.append(dict(naam='omgeving',kleur='omgeving',fase='O',v=zet(v.astype('<f4')),nv=len(v),f=zet(f.astype('<u4')),nf=len(f),m=[np.eye(4).tolist()]))
json.dump(dict(delen=D,kleuren=K),open(uit+'.json','w'))
