"""Nelleke Baksteen: eigen letter in de geest van de Amsterdamse School (ca. 1915-1930). Blokkige kapitalen met afgeschuinde hoeken, lage taille en een aaneengesloten IJ.
Gebruik: python bron/letter_baksteen.py uit.ttf   (nodig: fonttools, shapely). Kleine letters geven dezelfde kapitalen."""
import sys
from shapely.geometry import Polygon,box
from shapely.ops import unary_union as U
from shapely.geometry.polygon import orient
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
H,V,B=700,150,96; r=box; p=lambda *q:Polygon(q)
def oc(x0,y0,x1,y1,lb=0,lo=0,ro=0,rb=0): return Polygon([(x0+lo,y0),(x1-ro,y0),(x1,y0+ro),(x1,y1-rb),(x1-rb,y1),(x0+lb,y1),(x0,y1-lb),(x0,y0+lo)])
C=105; c=34; T=250                                                                                                       # afschuining buiten en binnen, onderkant van de taille
def ring(w=500,l=1,k=1): return oc(0,0,w,H,C*l,C*l,C*k,C*k).difference(oc(V,B,w-V,H-B,c*l,c*l,c*k,c*k))
G={}
G['A']=p((0,0),(0,455),(135,H),(365,H),(500,455),(500,0),(350,0),(350,T-B+20),(150,T-B+20),(150,0)).difference(p((150,T+20),(150,430),(212,H-B),(288,H-B),(350,430),(350,T+20)))
G['B']=U([oc(0,0,500,T+B/2+100,0,0,95,95),oc(0,T+B/2-60,460,H,0,0,85,85)]).difference(oc(V,B,350,T,0,0,c,c)).difference(oc(V,T+B,312,H-B,0,0,c,c))
G['C']=ring().difference(r(340,230,520,470)); G['D']=ring(500,0); G['E']=U([r(0,0,V,H),r(0,0,430,B),r(0,T,370,T+B),r(0,H-B,430,H)]); G['F']=U([r(0,0,V,H),r(0,T,360,T+B),r(0,H-B,420,H)])
G['G']=U([ring().difference(r(340,T+B,520,470)),r(270,T,500,T+B)]); G['H']=U([r(0,0,V,H),r(350,0,500,H),r(0,T,500,T+B)]); G['I']=r(0,0,V,H)
G['J']=U([oc(0,0,400,H,0,C,C,0).difference(oc(V,B,250,H+9,0,c,c,0)).difference(r(-9,230,V+9,H+9)),r(150,H-B,400,H)]); G['K']=U([r(0,0,V,H),p((V-60,T-40),(V-60,T+130),(V+15,T+130),(330,H),(510,H),(255,T+20)),p((V-20,T+130),(345,0),(525,0),(255,T+190))])
G['L']=U([r(0,0,V,H),r(0,0,410,B)]); G['M']=U([r(0,0,140,H),r(520,0,660,H),p((0,H),(150,H),(330,340),(510,H),(660,H),(400,150),(260,150))]); G['N']=U([r(0,0,140,H),r(380,0,520,H),p((0,H),(150,H),(520,0),(370,0))])
G['O']=ring(); G['P']=U([r(0,0,V,H),oc(0,T-20,480,H,0,0,95,95).difference(oc(V,T+B-20,330,H-B,0,0,c,c))]); G['Q']=U([ring(),p((250,190),(370,190),(560,-70),(410,-70))]); G['R']=U([r(0,0,V,H),oc(0,T,480,H,0,0,95,95).difference(oc(V,T+B,330,H-B,0,0,c,c)),p((190,T+20),(350,T+20),(520,0),(355,0))])
G['S']=U([oc(0,T,460,H,C,80,0,60).difference(oc(V,T+B,600,H-B,c,c,0,0)),r(330,H-B-60,460,H-60),oc(0,0,460,T+B,0,60,C,80).difference(oc(-90,B,310,T,0,0,c,c)),r(0,60,130,B+60)]); G['T']=U([r(0,H-B,470,H),r(160,0,310,H)])
G['U']=oc(0,0,500,H,0,C,C,0).difference(oc(V,B,350,H+9,0,c,c,0)); G['V']=p((0,H),(155,H),(250,190),(345,H),(500,H),(325,0),(175,0)); G['W']=p((0,H),(150,H),(215,200),(300,560),(420,560),(505,200),(570,H),(720,H),(600,0),(440,0),(360,350),(280,0),(120,0))
G['X']=U([p((0,0),(165,0),(500,H),(335,H)),p((0,H),(165,H),(500,0),(335,0))]); G['Y']=U([r(165,0,315,T+60),p((0,H),(160,H),(240,430),(320,H),(480,H),(315,T+30),(165,T+30))]); G['Z']=U([r(0,H-B,460,H),r(0,0,460,B),p((285,H-B-1),(460,H-B-1),(175,B+1),(0,B+1)),])
G['IJ']=oc(0,0,470,H,0,C,C,0).difference(oc(V,B,320,H+9,0,c,c,0)).difference(r(-9,240,V+9,330))
G['zero']=ring(460); G['one']=U([r(110,0,260,H),p((110,H),(0,560),(0,450),(110,540))]); G['two']=U([r(0,0,440,B),p((0,B),(180,B),(440,350),(440,430),(290,430),(290,390)),oc(0,430,440,H,C,0,0,C).difference(r(V,420,290,H-B)).difference(r(-9,420,V+9,500))]); G['three']=U([oc(100,0,460,T+B/2+60,0,0,95,85),oc(100,T,430,H,0,0,85,85),r(0,0,200,B),r(0,H-B,200,H)]).difference(oc(-9,B,310,T,0,0,c,c)).difference(oc(-9,T+B,280,H-B,0,0,c,c))
G['four']=U([r(270,0,415,H),r(0,140,480,140+B),p((0,140),(0,250),(250,H),(400,H),(150,236))]); G['five']=U([r(0,H-B,430,H),r(0,330,V-10,H),oc(0,0,460,440,0,0,C,C).difference(oc(-9,B,310,440-B,0,0,c,c))]); six=U([ring(460).difference(r(300,440,470,540)),r(100,T+90,360,T+90+B)]).difference(r(310,T+90+B,470,540)); G['six']=six
G['seven']=U([r(0,H-B,450,H),p((290,H-B),(450,H-B),(250,0),(85,0))]); G['eight']=U([oc(0,0,470,T+B+40,60,C,C,60),oc(25,T,445,H,85,60,60,85)]).difference(oc(V,B,320,T,c,c,c,c)).difference(oc(V+15,T+B,305,H-B,c,c,c,c))
from shapely.affinity import rotate,translate
G['nine']=rotate(six,180,origin=(230,350))
D=r(0,0,140,140); G['period']=D; G['comma']=U([D,p((50,0),(140,0),(80,-120),(0,-120))]); G['colon']=U([D,translate(D,0,300)]); G['semicolon']=U([G['comma'],translate(D,0,300)]); G['hyphen']=r(0,T,220,T+B); G['endash']=r(0,T,420,T+B); G['emdash']=r(0,T,640,T+B); G['quoteright']=p((30,H),(150,H),(80,500),(0,500)); G['quoteleft']=translate(rotate(G['quoteright'],180,origin=(75,600)),0,0); G['quotesingle']=r(0,500,95,H); G['quotedbl']=U([r(0,500,95,H),r(150,500,245,H)])
G['exclam']=U([D,p((0,H),(140,H),(110,200),(30,200))]); G['question']=U([translate(D,130,0),oc(0,340,420,H,C,0,0,C).difference(r(V,330,270,H-B)).difference(r(-9,330,V+9,480)),p((130,200),(270,200),(270,290),(420,400),(420,440),(270,440),(130,330))]); G['slash']=p((0,-60),(130,-60),(380,H+40),(250,H+40)); G['parenleft']=oc(0,-60,230,H+60,C,C,0,0).difference(oc(130,20,240,H-20,c,c,0,0)); G['parenright']=translate(rotate(G['parenleft'],180,origin=(115,350)),0,0)
G['ampersand']=U([ring(470).difference(r(300,346,480,560)),r(150,T,520,T+B),r(350,0,480,T+B)]); G['plus']=U([r(0,T,360,T+B),r(130,T-130,230,T+B+130)]); G['periodcentered']=translate(D,0,260); G['ordmasculine']=translate(oc(0,0,250,260,50,50,50,50).difference(r(85,70,165,190)),0,440); G['degree']=G['ordmasculine']
M={'acute':p((60,745),(170,745),(250,865),(110,865)),'grave':p((80,745),(190,745),(140,865),(0,865)),'dieresis':U([r(0,750,105,850),r(165,750,270,850)]),'circumflex':p((0,745),(95,745),(135,790),(175,745),(270,745),(185,865),(85,865)),'tilde':p((0,755),(80,755),(110,790),(170,755),(270,755),(270,845),(195,845),(160,815),(100,845),(0,845)),'ring':oc(0,735,180,885,40,40,40,40).difference(r(60,785,120,835))}
cm={}; namen={'.':'period',',':'comma',':':'colon',';':'semicolon','-':'hyphen','–':'endash','—':'emdash','’':'quoteright','‘':'quoteleft',"'":'quotesingle','"':'quotedbl','!':'exclam','?':'question','/':'slash','(':'parenleft',')':'parenright','&':'ampersand','+':'plus','·':'periodcentered','°':'degree','º':'ordmasculine','Ĳ':'IJ','ĳ':'IJ','”':'quotedbl','“':'quotedbl','×':'plus'}
for i,n in enumerate('zero one two three four five six seven eight nine'.split()): cm[48+i]=n
for k,n in namen.items(): cm[ord(k)]=n
for l in 'ABCDEFGHIJKLMNOPQRSTUVWXYZ': cm[ord(l)]=cm[ord(l.lower())]=l
import unicodedata as ud
mk={'\u0301':'acute','\u0300':'grave','\u0308':'dieresis','\u0302':'circumflex','\u0303':'tilde','\u030a':'ring'}
for u in range(0xC0,0x100):
    d=ud.normalize('NFD',chr(u).upper())
    if len(d)==2 and d[0] in G and d[1] in mk:
        n=d[0]+mk[d[1]]; g=G[d[0]]; m=M[mk[d[1]]]; G.setdefault(n,U([g,translate(m,(g.bounds[0]+g.bounds[2]-m.bounds[0]-m.bounds[2])/2,0)])); cm[u]=n
G['Ccedilla']=U([G['C'],p((210,0),(300,0),(330,-60),(260,-150),(130,-150),(130,-95),(220,-90),(200,-50))]); cm[0xC7]=cm[0xE7]='Ccedilla'
cm[32]=cm[0xA0]='space'; zij={k:26 for k in'ATVWXYKLJ'}
def pen(P,dx):
    t=TTGlyphPen(None)
    for q in getattr(P,'geoms',[P]):
        if q.is_empty or q.geom_type!='Polygon' or q.area<30: continue
        q=orient(q,-1)
        for ri in [q.exterior,*q.interiors]:
            l=[(round(x+dx),round(y)) for x,y in ri.coords[:-1]]; t.moveTo(l[0]); [t.lineTo(k) for k in l[1:]]; t.closePath()
    return t.glyph()
gl={'.notdef':pen(r(0,0,400,H).difference(r(80,80,320,H-80)),40),'space':TTGlyphPen(None).glyph()}; mt={'.notdef':(480,40),'space':(230,0)}
for n,P in G.items():
    P=P.buffer(.5,join_style=2).buffer(-.5,join_style=2); s=zij.get(n[0] if len(n)<3 or n[1:] in mk.values() else n,38); x0,_,x1,_=P.bounds; gl[n]=pen(P,s-x0); mt[n]=(round(x1-x0+2*s),round(s))
f=FontBuilder(1000,isTTF=True); f.setupGlyphOrder(list(gl)); f.setupCharacterMap(cm); f.setupGlyf(gl); f.setupHorizontalMetrics(mt); f.setupHorizontalHeader(ascent=900,descent=-200); f.setupNameTable(dict(familyName='Nelleke Baksteen',styleName='Regular',uniqueFontIdentifier='Nelleke Baksteen 1.0',fullName='Nelleke Baksteen',version='Version 1.0',psName='NellekeBaksteen-Regular',copyright='nelleke-3d-modelleke, CC BY-NC 4.0')); f.setupOS2(sTypoAscender=900,sTypoDescender=-200,usWinAscent=900,usWinDescent=200,sCapHeight=H,sxHeight=H); f.setupPost()
KP='A T -60;A V -55;A Y -60;A W -40;T A -60;V A -55;Y A -60;W A -40;L T -70;L V -60;L Y -70;P A -45;F A -40;K O -25;R T -15;R V -20;T O -20;T J -40;O T -18'.split(';')
addOpenTypeFeaturesFromString(f.font,'languagesystem DFLT dflt; languagesystem latn dflt; feature liga { sub I J by IJ; } liga; feature kern { %s } kern;'%' '.join('pos %s;'%k for k in KP)); f.save(sys.argv[1]); print(len(gl),'tekens')
