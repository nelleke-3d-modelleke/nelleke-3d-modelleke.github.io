"""kaart.py  maakt kaart.json (ondergrond van de kaart op de hoofdpagina) uit TOP10NL van het Kadaster (CC BY 4.0), via PDOK.
Alleen nodig om de ondergrond te verversen. Eenheid in de paden: halve meters vanaf O, y naar beneden."""
import os,json,math,urllib.request as u
from concurrent.futures import ThreadPoolExecutor
W=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); B=(75000,387500,82500,392400); K=(77300,388000,80300,391900); O=(B[0],B[3])  # B = alles, K = gedeelte met gebouwen en alle straten
CRS='http%3A%2F%2Fwww.opengis.net%2Fdef%2Fcrs%2FEPSG%2F0%2F28992'
def haal(k):
    url=f'https://api.pdok.nl/brt/top10nl/ogc/v1/collections/{k}/items?f=json&limit=1000&crs={CRS}&bbox-crs={CRS}&bbox='+','.join(map(str,B)); F=[]
    while url:
        d=json.load(u.urlopen(u.Request(url,headers={'User-Agent':'building-model-script/1.0'}),timeout=60)); F+=d['features']; url=next((l['href'] for l in d['links'] if l['rel']=='next'),None)
    return F
def dun(p,t):
    if len(p)<3: return p
    (a,b),(c,d)=p[0],p[-1]; n=math.hypot(c-a,d-b); h=[abs((c-a)*(b-y)-(a-x)*(d-b))/n if n else math.hypot(x-a,y-b) for x,y in p]; i=max(range(len(p)),key=h.__getitem__)
    return dun(p[:i+1],t)[:-1]+dun(p[i:],t) if h[i]>t else [p[0],p[-1]]
def kern(f):
    c=f['geometry']['coordinates']
    while isinstance(c[0],list): c=c[0]
    return K[0]<c[0]<K[2] and K[1]<c[1]<K[3]
def pad(p,dicht,t):
    p=[(min(max(q[0],B[0]),B[2]),min(max(q[1],B[1]),B[3])) for q in p]; q=[(round((x-O[0])*2),round((O[1]-y)*2)) for x,y in dun(p,t)]
    r=[q[0]]+[b for a,b in zip(q,q[1:]) if a!=b]
    if dicht and r[0]==r[-1]: r=r[:-1]
    if len(r)<(3 if dicht else 2): return ''
    s=f'M{r[0][0]} {r[0][1]}l'+' '.join(f'{b[0]-a[0]} {b[1]-a[1]}' for a,b in zip(r,r[1:])); return s.replace(' -','-')+('z' if dicht else '')
def vlak(F,t=.4): return ''.join(pad(r,1,t) for f in F for P in ([f['geometry']['coordinates']] if f['geometry']['type']=='Polygon' else f['geometry']['coordinates']) for r in P)
if __name__=='__main__':
    L=['gebouw_vlak','wegdeel_vlak','waterdeel_vlak','terrein_vlak','spoorbaandeel_lijn','wegdeel_hartlijn']
    with ThreadPoolExecutor(6) as x: D=dict(zip(L,x.map(haal,L)))
    e=lambda f,k:str(f['properties'][k] or ''); onder=lambda f:f['properties']['hoogteniveau']>=0; N={}
    for f in D['wegdeel_hartlijn']:
        n=e(f,'naam').split('|')[0]; g=f['geometry']; p=g['coordinates'] if g['type']=='LineString' else max(g['coordinates'],key=len); l=sum(math.dist(a[:2],b[:2]) for a,b in zip(p,p[1:]))
        if n and kern(f) and l>N.get(n,(25,))[0]:
            h=0
            for a,b in zip(p,p[1:]):
                d=math.dist(a[:2],b[:2])
                if h+d>=l/2: k=(l/2-h)/d; m=[a[i]+(b[i]-a[i])*k for i in(0,1)]; break
                h+=d
            if B[0]<m[0]<B[2] and B[1]<m[1]<B[3]: N[n]=(l,round((m[0]-O[0])*2),round((O[1]-m[1])*2),round(math.degrees(math.atan2(a[1]-b[1],b[0]-a[0])),1))
    T=D['terrein_vlak']; groen=lambda *w:[f for f in T if any(e(f,'typelandgebruik').startswith(x) for x in w)]
    d=dict(o=O,b=B,gras=vlak(groen('grasland','akker','heide','boomgaard','fruit','dodenakker'),1.5),bos=vlak(groen('bos','populieren'),1.5),water=vlak(D['waterdeel_vlak'],1),weg=vlak([f for f in D['wegdeel_vlak'] if onder(f) and kern(f)])+vlak([f for f in D['wegdeel_vlak'] if onder(f) and not kern(f) and e(f,'typeweg').split('|')[0] in('lokale weg','regionale weg','autosnelweg','straat')],1.5),pand=vlak([f for f in D['gebouw_vlak'] if kern(f)])+vlak([f for f in D['gebouw_vlak'] if not kern(f)],2),
        spoor=''.join(pad(f['geometry']['coordinates'],0,.4) for f in D['spoorbaandeel_lijn'] if f['geometry']['type']=='LineString'),straat=[[n,*v[1:],round(v[0])] for n,v in sorted(N.items(),key=lambda i:-i[1][0])])
    f=W+'/kaart.json'; json.dump(d,open(f,'w'),ensure_ascii=False,separators=(',',':')); print(os.path.getsize(f),{k:len(v) for k,v in d.items()})
