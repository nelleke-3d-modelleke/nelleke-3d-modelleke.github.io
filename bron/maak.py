"""maak.py hoofd <uit>                    hoofdpagina, uitleg en gedeelde bestanden
maak.py gebouw <slug> <repomap> <uit>  pagina van een gebouw: beelden uit renders/, 3D uit renders/scene.npz (vooraf uit model/*.FCStd gehaald)"""
import os,re,ast,json,glob,html,math,sys,shutil,hashlib,subprocess,tempfile,numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
W=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0,W+'/bron'); from gebouwen import G,BIJ; from plaatsen import PLAATS
O='https://github.com/nelleke-3d-modelleke/'; e=lambda t:html.escape(t,quote=True)
def beeld(q):
    a,b,w,k=q
    if not os.path.exists(b) or os.path.getmtime(b)<os.path.getmtime(a):
        i=Image.open(a).convert('RGB'); i.thumbnail((w,w)); i.save(b,quality=k,method=6)
def cams(R):
    for n in ast.parse(open(R+'/scripts/render.py').read()).body:
        if isinstance(n,ast.Assign) and getattr(n.targets[0],'id','')=='CAM': return {k:c for k,c in eval(compile(ast.Expression(n.value),'CAM','eval'),{'math':math}).items() if c[1]!=(0,1,0)}
    return {}
def maat(R,sc):
    Z=np.load(R+'/renders/%s.npz'%sc); lo=[];hi=[]
    for i,m in enumerate(json.loads(str(Z['meta']))):
        if re.search('mgeving|errein|poorstaven|iels|allast|erron -|lein|ras|ater|tuin|traat',m[0]) or not len(Z['v%d'%i]): continue
        v=Z['v%d'%i]/1000; 
        for M in Z['m%d'%i][:400]: q=v[::max(1,len(v)//400)]@M[:3,:3].T+M[:3,3]/1000; lo.append(q.min(0)); hi.append(q.max(0))
    a,b=np.min(lo,0),np.max(hi,0); return [round(float(x),2) for x in (a+b)/2],round(float(np.linalg.norm(b-a)/2),1)
v=lambda f:hashlib.md5(open(f,'rb').read()).hexdigest()[:8]
def pagina(uit,titel,oms,inh,r='',js='',beeldje='beeld/logo.png'):
    u='https://nelleke-3d-modelleke.github.io/'
    t=f'''<!DOCTYPE html>
<html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{e(titel)}</title>
<meta name="description" content="{e(oms)}"><meta property="og:title" content="{e(titel)}"><meta property="og:description" content="{e(oms)}"><meta property="og:image" content="{u}{beeldje}"><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{r}beeld/icoon.png"><link rel="preload" href="{r}lettertype/montserrat.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="{r}stijl.css"></head><body>
<header class="top"><a class="merk" href="{r or './'}"><img src="{r}beeld/icoon.png" width="44" height="44" alt=""><span>Nelleke <b>3D Modelleke</b></span></a><nav><a href="{r}#gebouwen">Gebouwen</a><a href="{r}uitleg/">Uitleg</a><a href="{O[:-1]}">GitHub</a></nav></header>
<main>{inh}</main>
<footer class="band"><p><strong>Nelleke 3D Modelleke</strong><br>3D-modellen van Bergse gebouwen, gemaakt met hulp van Claude.</p><p>Modellen en beelden: <a href="https://creativecommons.org/licenses/by-nc/4.0/deed.nl">CC BY-NC 4.0</a>. Vrij te gebruiken met naamsvermelding, niet commercieel.</p><p>Buurpanden: 3DBAG (CC BY 4.0). Hoogtes en omtrekken: AHN, BAG en luchtfoto’s van PDOK.</p></footer>{js}</body></html>'''
    os.makedirs(os.path.dirname(uit) or '.',exist_ok=True); open(uit,'w').write(t)
def schuif(i,oud,nieuw,w,h,l1,l2,bron,r=''):
    return f'''<figure class="schuif"><div class="vlak" style="aspect-ratio:{w}/{h};--a:{w}/{h}"><img src="{nieuw}" width="{w}" height="{h}" alt="{e(l2)}"><img class="oud" src="{r}beeld/{oud}" width="{w}" height="{h}" alt="{e(l1)}"><span class="l">{e(l1)}</span><span class="n">{e(l2)}</span><i></i><input id="{i}" type="range" min="0" max="100" value="50" aria-label="Schuif tussen de twee beelden"></div><figcaption>{bron}</figcaption></figure>'''
VERG={'lombardenstraat-34':('lombardenstraat-1975.webp','voorgevel',1600,1200,'Rond 1975','Nu','Sleep de lijn. Allebei de beelden komen uit het 3D-model en zijn vanaf dezelfde plek gemaakt. De stand van 1975 is nagetekend van foto’s uit het <a href="https://westbrabantsarchief.nl/collectie/beeldbank/detail/9992d441-65d7-4bcc-955d-334def324a46">West-Brabants Archief</a>.'),
 'abg':('abg-oud.webp','foto1978',1600,1590,'Foto, 1978','3D-model','Sleep de lijn. Foto: Paul van Galen, <a href="https://commons.wikimedia.org/wiki/File:Hoofdingang_-_Bergen_op_Zoom_-_20033016_-_RCE.jpg">Rijksdienst voor het Cultureel Erfgoed</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.nl">CC BY-SA 4.0</a>, verkleind. Het model is gerenderd vanaf dezelfde plek als waar de fotograaf stond.'),
 'provoosthuis':('provoosthuis-oud.webp','foto2010',1600,1200,'Foto, 2010','3D-model','Sleep de lijn. Foto: arch, <a href="https://commons.wikimedia.org/wiki/File:Bergen_op_Zoom_2010_06-_046.JPG">Wikimedia Commons</a>, publiek domein, verkleind. Het model is gerenderd vanaf dezelfde plek als waar de fotograaf stond.'),
 'peperbus':('peperbus-oud.webp','kerk_foto2014',1600,1200,'Foto, 2014','3D-model','Sleep de lijn. Foto: Chris06, <a href="https://commons.wikimedia.org/wiki/File:Bergen_op_Zoom_Gertrudiskerk4.JPG">Wikimedia Commons</a>, <a href="https://creativecommons.org/publicdomain/zero/1.0/deed.nl">CC0</a>, verkleind. Het model is gerenderd vanaf dezelfde plek als waar de fotograaf stond.'),
 'mariahoek':('mariahoek-oud.webp','foto2010',1600,2178,'Foto, 2010','3D-model','Sleep de lijn. Foto: Michiel1972, <a href="https://commons.wikimedia.org/wiki/File:RM517146_Bergen_op_Zoom_-_Steenbergsestraat_1.jpg">Wikimedia Commons</a>, <a href="https://creativecommons.org/licenses/by-sa/3.0/deed.nl">CC BY-SA 3.0</a>, uitsnede en verkleind. Het model is gerenderd vanaf dezelfde plek als waar de fotograaf stond.'),
 'oude-station':('station-oud.webp','foto1920',1589,1027,'Ansichtkaart, 1910 – 1930','3D-model','Sleep de lijn. Ansichtkaart: <a href="https://commons.wikimedia.org/wiki/File:HUA-162849-Gezicht_op_het_SS_station_Bergen_op_Zoom_te_Bergen_op_Zoom.jpg">Het Utrechts Archief</a>, publiek domein. Het model is gerenderd vanaf dezelfde plek als waar de fotograaf stond.'),
 'thalia':('thalia-oud.webp','foto1962',1656,1110,'Foto, 1962','3D-model','Sleep de lijn. Foto: G. Dukker, <a href="https://commons.wikimedia.org/wiki/File:Sociëteit_Thalia_aan_de_Parade_-_Bergen_op_Zoom_-_20033388_-_RCE.jpg">Rijksdienst voor het Cultureel Erfgoed</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.nl">CC BY-SA 4.0</a>, verkleind.'),
 'stationsstraat-12':('stationsstraat-oud.webp','foto1996',1600,1408,'Foto, 1996','3D-model','Sleep de lijn. Foto: J. de Koning, <a href="https://commons.wikimedia.org/wiki/File:Overzicht_voorgevels_met_hoektoren,_hoekpand_-_Bergen_op_Zoom_-_20346315_-_RCE.jpg">Rijksdienst voor het Cultureel Erfgoed</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.nl">CC BY-SA 4.0</a>, uitsnede en verkleind. Het model is gerenderd vanaf dezelfde plek als waar de fotograaf stond.')}
SCH=f'<script src="%sschuif.js"></script>'
def gebouw(s,R,U):
        q=next(i for i,g in enumerate(G) if g['s']==s); g=G[q]; R=os.path.abspath(R); os.makedirs(U+'/beeld',exist_ok=True); os.makedirs(U+'/model',exist_ok=True); L=[]; J=[]
        for f in sorted(glob.glob(R+'/renders/*.png')):
            n=os.path.basename(f)[:-4]
            if n.startswith('freecad'): continue
            J+=[(f,f'{U}/beeld/{n}.webp',1700,80),(f,f'{U}/beeld/{n}-k.webp',760,76)]; L.append((n,Image.open(f).size)); BIJ.setdefault(n,n.replace('_',' ').capitalize())
        L.sort(key=lambda x:x[0]!=g['k'])
        with ProcessPoolExecutor() as p: list(p.map(beeld,J))
        for a in('','-k'): shutil.copy(f"{U}/beeld/{L[0][0]}{a}.webp",f'{U}/beeld/kop{a}.webp')
        C=cams(R); M=[]
        for m in ([('peperbus','scene','De toren'),('sint-gertrudiskerk','scene_kerk','De hele kerk')] if s=='peperbus' else [(s,'scene','')]):
            f=f'{U}/model/{m[0]}.glb'
            with tempfile.TemporaryDirectory() as t:
                subprocess.run([sys.executable,W+'/bron/glb.py',R,m[1],t+'/r'],check=True); subprocess.run(['node',W+'/bron/glb.mjs',t+'/r',f,str(g.get('fijn',.006))],check=True)
            mid,str_=g.get('maat') or maat(R,m[1]); kerk=m[1]!='scene'
            st=[[n,BIJ[n],*C[n]] for n,_ in L if n in C and (s!='peperbus' or n.startswith('kerk')==kerk)]
            hoog=[mid[0]+str_*1.0,mid[1]-str_*1.5,mid[2]+str_*.75]; begin=next((x for x in st if x[0] in('lucht','lucht_voor','lucht_markt','lucht_west','kerk_lucht_zo')),None)
            M.append(dict(glb=f'model/{m[0]}.glb?{v(f)}',bytes=os.path.getsize(f),naam=m[2],midden=mid,straal=str_,zon=g['zon'],draai=g.get('draai',0),grond=g['z'],wiek=g.get('wiek'),schaduw=g.get('schaduw'),gat=g.get('gat'),grondkleur=int(g.get('gk','0xb9b1a5'),16),standen=st,begin=[[mid[0]+str_*1.5,mid[1]-str_*2.2,mid[2]+str_*.5],mid,46] if m[0] in('peperbus','nedalco-schoorsteen') else begin[2:] if begin else [hoog,mid,46]))
        mb=('%.1f'%(M[0]['bytes']/1e6)).replace('.',',')
        k=L[0]; dl=''.join(f'<a class="knop licht" href="{O}{s}/raw/main/model/{x}.FCStd">Download {e(x.replace("_"," "))} (FreeCAD)</a>' for x in g['d'])
        fig=''.join(f'<button style="--r:{w/h:.3f}" data-n="{n}" data-b="{e(BIJ[n])}"><img loading="lazy" src="beeld/{n}-k.webp" width="{w}" height="{h}" alt="{e(g["n"])}: {e(BIJ[n])}"></button>' for n,(w,h) in L)
        li=lambda x:'<ul>'+''.join(f'<li>{e(y)}</li>' for y in x)+'</ul>'
        vg=''
        if s in VERG: a=VERG[s]; vg='<section class="band"><h2>'+('Toen en nu over elkaar' if s=='lombardenstraat-34' else 'Foto en model over elkaar')+'</h2>'+schuif('schuif',a[0],f'beeld/{a[1]}.webp',*a[2:],r='../')+'</section>'
        vor,vol=G[q-1],G[(q+1)%len(G)]
        inh=f'''<section class="kop band"><h1>{e(g['n'])}</h1><p class="sub">{e(g['p'])}{' · verdwenen' if g.get('weg') else ''}</p></section>
<section id="toneel" class="toneel" aria-label="3D-weergave"><img class="poster" src="beeld/{k[0]}.webp" alt="{e(g['n'])}, {e(BIJ[k[0]])}"><div class="start"><button id="start" class="knop">Vlieg rond in 3D</button><small>{mb} MB</small></div><div id="balk" class="balk" hidden></div></section>
<section class="band twee"><div>{''.join(f'<p>{e(x)}</p>' for x in g['t'])}<p class="knoppen">{dl}<a class="knop licht" href="{O}{s}">Bestanden op GitHub</a></p></div><dl>{''.join(f'<dt>{e(a)}</dt><dd>{e(b)}</dd>' for a,b in g['f'])}</dl></section>{vg}
<section class="band"><h2>Beelden</h2><div class="rij" id="beelden">{fig}</div></section>
<section class="band vlak3"><div><h2>Gemeten</h2>{li(g['m'])}</div><div><h2>Aangenomen</h2>{li(g['a'])}</div><div><h2>Bronnen</h2><ul>{''.join(f'<li><a href="{e(b)}">{e(a)}</a></li>' for a,b in g['b'])}</ul>{'<p>'+e(g['x'])+'</p>' if g.get('x') else ''}</div></section>
<nav class="band verder"><a href="../{vor['s']}/"><small>Vorige</small>{e(vor['n'])}</a><a href="../{vol['s']}/"><small>Volgende</small>{e(vol['n'])}</a></nav>
<dialog id="groot"><img alt=""><p><span></span><button id="hier" class="knop">Ga hier staan in 3D</button></p><button id="terug" aria-label="Vorige">‹</button><button id="door" aria-label="Volgende">›</button><button id="dicht" aria-label="Sluiten">×</button></dialog>'''
        d=json.dumps(dict(slug=s,modellen=M,**({'tijd':g['tijd']} if 'tijd' in g else {})),ensure_ascii=False).replace('</','<\\/')
        pagina(U+'/index.html',f"{g['n']} in 3D",g['kort']+' Vlieg rond het 3D-model en bekijk de beelden.',inh,'../',f'<script type="application/json" id="gegevens">{d}</script>{SCH%"../"}<script type="module" src="../gebouw.js"></script>',f'{s}/beeld/kop.webp')
TEL='nul een twee drie vier vijf zes zeven acht negen tien elf twaalf dertien veertien vijftien zestien zeventien achttien negentien twintig eenentwintig tweeëntwintig drieëntwintig vierentwintig vijfentwintig zesentwintig zevenentwintig achtentwintig negenentwintig dertig'.split()
STIJL=[('','Kaart'),('nelleke','Nelleke'),('potlood','Potlood'),('inkt','Inkt'),('blauwdruk','Blauwdruk'),('aquarel','Aquarel'),('zeefdruk','Zeefdruk'),('bergs','Bergs'),('lijnen','Lijnen'),('marker','Marker'),('potloodaquarel','Potlood + aquarel')]
def hoofd(U):
    kaart=lambda g,gr=0:f'''<a class="kaart" href="{g['s']}/"><img loading="lazy" src="{g['s']}/beeld/kop{'' if gr else '-k'}.webp" alt=""><h3>{e(g['n'])}</h3><p class="jaar">{e(g['p'])}</p><p>{e(g['kort'])}</p></a>'''
    a=VERG['oude-station']
    punt=lambda g:f'''<a class="punt{' weg' if g.get('weg') else ''}" href="{g['s']}/" data-x="{PLAATS[g['s']][0]}" data-y="{PLAATS[g['s']][1]}" data-p="{e(g['p'])}{' · verdwenen' if g.get('weg') else ''}" data-k="{e(g['kort'])}"><img loading="lazy" src="{g['s']}/beeld/kop-k.webp" alt=""><span>{e(g['n'])}</span></a>'''
    kaartvak=f'''<section class="band" id="kaart"><h2>Op de kaart</h2><div class="kaartvak" data-kaart="kaart.json?{v(W+'/kaart.json')}" data-stijlen="./kaartstijl.js?{v(W+'/kaartstijl.js')}"><canvas aria-hidden="true"></canvas>{''.join(punt(g) for g in G if g['s'] in PLAATS)}<div class="kaartknop"><button data-doe="centrum">Centrum</button><button data-doe="stad">Hele stad</button><button data-doe="uit" aria-label="Uitzoomen">−</button><button data-doe="in" aria-label="Inzoomen">+</button></div><div class="kaartje" hidden><img alt=""><div><h3></h3><p class="jaar"></p><p class="kort"></p><a class="knop" href="./">Bekijk in 3D</a></div><button class="dicht" aria-label="Sluiten">×</button></div></div><div class="kaartstijl" role="group" aria-label="Tekenstijl van de kaart">{''.join(f'<button data-stijl="{a}" aria-pressed="{"false" if a else "true"}">{b}</button>' for a,b in STIJL)}</div><p class="kaartbij"><b></b>Verdwenen. Villa Meilust en molen De Twee Vrienden liggen buiten het centrum: kies <em>Hele stad</em>. Ondergrond: Kadaster, <a href="https://www.pdok.nl/introductie/-/article/basisregistratie-topografie-brt-topnl">TOP10NL</a>, <a href="https://creativecommons.org/licenses/by/4.0/deed.nl">CC BY 4.0</a>, bewerkt.</p></section>'''
    inh=f'''<section class="kop band"><h1>Bergen op Zoom in 3D</h1><p class="sub">{TEL[len(G)].capitalize()} gebouwen om omheen te vliegen. {TEL[sum(1 for g in G if g.get("weg"))].capitalize()} ervan bestaan niet meer.</p></section>{schuif('schuif',a[0],f'oude-station/beeld/{a[1]}.webp',*a[2:])}{kaartvak}
<section class="band" id="gebouwen"><h2>Verdwenen</h2><div class="kaarten groot">{''.join(kaart(g,1) for g in G if g.get('weg'))}</div><h2>Staat er nog</h2><div class="kaarten">{''.join(kaart(g) for g in G if not g.get('weg'))}</div></section>
<section class="band donker"><h2>Wat gemeten is, en wat niet</h2><div class="vlak3"><div><h3>Meten</h3><p>Daken en omtrekken komen uit laserhoogtemetingen en de gebouwenregistratie. Bij verdwenen gebouwen rekenen we vanuit oude foto’s terug.</p></div><div><h3>Tekenen</h3><p>Elk gebouw is een FreeCAD-model op ware grootte, van muur tot raamroede. De 3D-weergave op deze site komt rechtstreeks uit dat bestand.</p></div><div><h3>Benoemen</h3><p>Bij elk gebouw staat wat gemeten is en wat aangenomen, zoals kleuren bij zwart-witfoto’s.</p></div></div><p><a class="knop" href="uitleg/">Lees de uitleg</a></p></section>'''
    pagina(U+'/index.html','Bergen op Zoom in 3D',f'Gedetailleerde 3D-modellen van {TEL[len(G)]} gebouwen in Bergen op Zoom. Vlieg eromheen in je browser, ook om het gesloopte station, Thalia en Villa Meilust.',inh,'',SCH%''+f'<script type="module" src="kaart.js?{v(W+"/kaart.js")}"></script>','oude-stadhuis/beeld/kop.webp')
    T=O+'tooling'
    inh=f'''<section class="kop band"><h1>Uitleg</h1><p class="sub">Hoe je de modellen bekijkt, opent en zelf bouwt, en hoe ze gemaakt zijn.</p></section>
<section class="band tekst"><h2>Rondvliegen in de browser</h2><p>Open een gebouw en kies <strong>Vlieg rond in 3D</strong>. Er zijn twee manieren om te bewegen:</p>
<table><thead><tr><th></th><th>Draaien</th><th>Vliegen</th></tr></thead><tbody><tr><th>Kijken</th><td>Slepen</td><td>Slepen</td></tr><tr><th>Bewegen</th><td>Rechts slepen, of met twee vingers</td><td>W A S D of pijltjes; op een telefoon de joystick</td></tr><tr><th>Dichterbij</th><td>Scrollen of knijpen</td><td>Vooruit vliegen of scrollen</td></tr><tr><th>Hoger, lager</th><td>Slepen</td><td>E en Q; op een telefoon de knoppen rechts</td></tr><tr><th>Sneller</th><td></td><td>Shift ingedrukt houden</td></tr></tbody></table>
<p>Met <strong>Standpunten</strong> (de speld) spring je naar de plek van een van de beelden. Kiezen vanuit een beeld kan ook: klik het aan en kies <strong>Ga hier staan in 3D</strong>.</p>
<p>Laat je het beeld even staan, dan wordt het vanzelf verfijnd: zachte schaduwen, spiegelingen en licht dat van muur naar muur kaatst. Verwering is sfeer, geen onderzoek. Gebouwen eromheen zijn grijze blokken.</p>
<p>Bij het Spuihuis klap je met <strong>Markiezen</strong> de zonneschermen in en uit. Bij molen De Twee Vrienden laat je met <strong>Wieken</strong> de molen draaien. Bij Thalia zet je met <strong>Kiosk</strong> de muziekkiosk aan of uit.</p>
<p>Loopt het beeld niet soepel, zet dan <strong>HQ</strong> uit. De weergave wordt eenvoudiger en lichter. Een beeld dat je exporteert krijgt altijd de volle kwaliteit.</p>
<p>Met <strong>Weer en tijd</strong> kies je zon, wolken, mist, regen of sneeuw en schuif je van dag naar nacht. De zon staat waar hij op 1 mei in Bergen op Zoom staat (zomertijd). De verlichte ramen en het zachte licht op de gevels ’s nachts zijn sfeer, geen onderzoek.</p>
<p>Met <strong>Beeld maken</strong> kies je een tekenstijl: foto, Nelleke (marker in vaste kleuren, met verfvlakken op kalkpapier), potlood, inkt, blauwdruk, aquarel, zeefdruk, Bergs (zeefdruk in rood en groen), lijnen (zwarte omtrek met harde schaduw), marker of potlood + aquarel (fijne potloodlijnen met lichte waterverf, het gebouw los op papier). Met de schuif <strong>Detail</strong> ga je van een losse schets naar elke steen. Je kunt het gebouw ook in 2D zetten, zonder perspectief: elke gevel recht van voren, van boven of isometrisch. <strong>Renderen</strong> tekent het beeld op volle kwaliteit op je eigen apparaat; daarna download je het als JPG of als drukklare PDF, eventueel met witte rand en een eigen titel in een van veertien lettertypes, waaronder zeven naar letters uit 1903 tot 1927. Kies je een papierformaat (A4 tot 100 × 140 cm, 300 of 600 dpi; het grootste vel krijgt 300 dpi op een computer en ongeveer 200 dpi op een telefoon), dan heeft de PDF 3 mm afloop en snijtekens; titels zijn omgezet naar lijnen. Het beeld is RGB met sRGB-profiel, de drukker zet dat om naar CMYK. De renders in de galerij zijn apart gemaakt, met meer detail in steen en omgeving.</p>
<p>De webversie is lichter dan het echte model: rondingen zijn iets hoekiger, met een afwijking van hooguit ongeveer een centimeter.</p></section>
<section class="band tekst"><h2>Openen in FreeCAD</h2><ol><li>Installeer <a href="https://www.freecad.org/downloads.php">FreeCAD</a>. Het is gratis; de modellen zijn gemaakt met versie 26.3.</li><li>Download het <code>.FCStd</code>-bestand op de pagina van het gebouw.</li><li>Open het. Grote modellen laden een paar minuten.</li></ol><p>Links staan de onderdelen in groepen, bijvoorbeeld per gevel. Met de spatiebalk verberg of toon je een groep. Alles is op ware grootte getekend, in millimeters. Onderdelen die vaker voorkomen staan er één keer in; pas je die aan, dan verandert het overal.</p></section>
<section class="band tekst"><h2>Zelf bouwen en renderen</h2><p>Alles wat nodig is zit in één Docker-image. FreeCAD of Blender installeren hoeft dan niet.</p><pre>git clone {T}
git clone {O}oude-station
tooling/nelleke oude-station bouw
tooling/nelleke oude-station render --camera perron --uit /werk/renders/proef.png</pre><p>Meer opdrachten staan in de <a href="{T}">tooling-repo</a>.</p></section>
<section class="band tekst"><h2>Hoe een model ontstaat</h2><ol><li><strong>Bronnen zoeken.</strong> Bouwtekeningen, archieffoto’s, ansichtkaarten, kaarten en het monumentenregister.</li><li><strong>Meten.</strong> Voor gebouwen die er nog staan geven laserhoogtemetingen (AHN) en de gebouwenregistratie (BAG) de grote maten. Voor verdwenen gebouwen berekenen we waar de fotograaf stond, en daaruit de maten.</li><li><strong>Tekenen.</strong> Een script zet het model op in FreeCAD. Vanaf dan is het FreeCAD-bestand de bron: verandert dat, dan wordt de 3D-weergave op deze site vanzelf bijgewerkt.</li><li><strong>Controleren.</strong> Daken worden vergeleken met de laser, gevels met de foto’s.</li><li><strong>Beelden maken.</strong> Blender rekent de renders uit. Bomen, buurpanden en wolken zijn aankleding en zitten niet in het model.</li></ol></section>
<section class="band tekst"><h2>Wat het niet is</h2><p>Dit zijn geen bouwkundige opmetingen. Alleen de buitenkant is getekend, en wat op geen enkele bron te zien was is aangenomen. Dat staat bij elk gebouw vermeld. Heb je een foto of tekening die iets verbetert? Meld het bij het gebouw op <a href="{O[:-1]}">GitHub</a>, onder Issues.</p></section>
<section class="band tekst"><h2>Gebruiken</h2><p>De modellen en beelden vallen onder <a href="https://creativecommons.org/licenses/by-nc/4.0/deed.nl">CC BY-NC 4.0</a>. Je mag ze gebruiken en aanpassen, ook voor een spreekbeurt of een 3D-print, als je <em>nelleke-3d-modelleke</em> vermeldt en er geen geld mee verdient.</p></section>'''
    pagina(U+'/uitleg/index.html','Uitleg bij de 3D-modellen','Hoe je de 3D-modellen van Bergen op Zoom bekijkt, opent in FreeCAD en zelf bouwt.',inh,'../')
    for f in('stijl.css','schuif.js','gebouw.js','kaart.js','kaartstijl.js','kaart.json'): shutil.copy(W+'/'+f,U)
    for d in('beeld','lib','lettertype'): shutil.copytree(W+'/'+d,U+'/'+d,dirs_exist_ok=True)
if __name__=='__main__': {'hoofd':hoofd,'gebouw':gebouw}[sys.argv[1]](*sys.argv[2:])
