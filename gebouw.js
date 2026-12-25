const D=JSON.parse(document.getElementById('gegevens').textContent), $=i=>document.getElementById(i), toneel=$('toneel'), balk=$('balk'), knop=$('start'); let V=null, bezig=null, mod=0, markeer=()=>{};
const maak=(t,o={},...k)=>{const e=Object.assign(document.createElement(t),o); e.append(...k); return e};
async function open3d(naam,m=mod){
  if(bezig) await bezig; if(V&&m!==mod){ location.hash='3d'+(naam?'='+naam:''); sessionStorage.setItem('deel-'+D.slug,m); location.reload(); return }
  mod=m; if(!V){ bezig=(async()=>{ knop.disabled=true; const o=D.modellen[mod], mb=(o.bytes/1e6).toFixed(1).replace('.',','); knop.nextElementSibling.textContent=mb+' MB'; knop.textContent='Laden…'; knop.classList.add('laadt');
    try{ const {start}=await import('./lib/viewer.js'); V=await start(toneel,o,x=>{knop.style.setProperty('--p',x*100+'%'); knop.textContent=x<1?`Laden… ${Math.round(x*100)}%`:'Even opbouwen…'}); toneel.classList.add('aan'); bediening(o) }
    catch(e){ console.error(e); knop.disabled=false; knop.classList.remove('laadt'); knop.textContent='Opnieuw proberen'; knop.nextElementSibling.textContent='De 3D-weergave wil niet starten. Heeft je browser WebGL aanstaan?' } })(); await bezig; bezig=null }
  if(V&&naam){ const s=D.modellen[mod].standen.find(x=>x[0]==naam); if(s){ if('BC'.split('').every(V.heeft)) fase(/1915|portaal/.test(naam)?'C':'B'); V.ga(...s.slice(2)); markeer(naam) } }
}
let fase=()=>{};
// lijniconen, 24 x 24
const IC={draai:'M21 12a9 9 0 1 1-3-6.7M21 3v5h-5',vlieg:'M22 2 11 13M22 2l-7 20-4-9-9-4z',stand:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0zM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',buren:'M3 21h18M5 21V9l5-4v16M10 21V11h9v10M13 14.5h.01M16 14.5h.01M13 18h.01M16 18h.01',thuis:'M3 11l9-8 9 8M5.5 9v11h13V9M10 20v-6h4v6',groot:'M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5',klein:'M3 8h5V3M21 8h-5V3M3 16h5v5M21 16h-5v5',hulp:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.3 9.2a2.8 2.8 0 0 1 5.4 1c0 1.8-2.7 2.3-2.7 4M12 17.2h.01',klok:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',toren:'M9 21V9l3-6 3 6v12zM6 21h12',kerk:'M4 21V8l2.5-5L9 8v13M9 12l6-4 6 4v9H4M13.5 21v-4h3v4',op:'M12 20V5M5 12l7-7 7 7',neer:'M12 4v15M5 12l7 7 7-7',dicht:'M5 5l14 14M19 5 5 19',kubus:'M12 2.5 3.5 7.2v9.6l8.5 4.7 8.5-4.7V7.2zM3.5 7.2 12 12l8.5-4.8M12 12v9.5'};
const icoon=n=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg'); s.setAttribute('viewBox','0 0 24 24'); s.setAttribute('aria-hidden','true'); s.setAttribute('class','ic'); const p=document.createElementNS(s.namespaceURI,'path'); p.setAttribute('d',IC[n]); s.append(p); return s};
const knopje=(ic,naam,doe,tekst)=>{const b=maak('button',{type:'button',onclick:doe},...(ic?[icoon(ic)]:[]),...(tekst?[maak('span',{textContent:tekst})]:[])); b.setAttribute('aria-label',naam); if(!tekst||ic) b.dataset.tip=naam; return b};
function groepje(naam,opties,kies,nu){ const g=maak('div',{className:'keus',role:'group'}); g.setAttribute('aria-label',naam); const zet=w=>{for(const b of g.children)b.setAttribute('aria-pressed',b.dataset.w==w)}; for(const [w,t,ic,uitleg] of opties){const b=knopje(ic,uitleg||t,()=>{zet(w);kies(w)},t); b.dataset.w=w; g.append(b)} zet(nu); g.zet=zet; return g }
function bediening(o){
  const grof=matchMedia('(pointer:coarse)').matches; let klok=0;
  const tip=maak('p',{className:'tip',role:'status'}), zeg=t=>{tip.textContent=t; tip.classList.add('zien'); clearTimeout(klok); klok=setTimeout(()=>tip.classList.remove('zien'),7000)};
  // joystick en hoogteknoppen voor aanraakschermen
  const bol=maak('i'), stick=maak('div',{className:'stick'},bol), hoogte=maak('div',{className:'hoogte'}); let vast=null; stick.setAttribute('aria-hidden','true');
  const los=()=>{vast=null; V.stuur.x=V.stuur.y=0; bol.style.translate=''}, duw=e=>{const r=stick.getBoundingClientRect(), m=r.width*.34; let x=e.clientX-r.left-r.width/2, y=e.clientY-r.top-r.height/2; const l=Math.hypot(x,y); if(l>m){x*=m/l;y*=m/l} bol.style.translate=`${x}px ${y}px`; V.stuur.x=x/m; V.stuur.y=y/m};
  stick.onpointerdown=e=>{e.preventDefault(); vast=e.pointerId; stick.setPointerCapture(vast); duw(e)}; stick.onpointermove=e=>e.pointerId==vast&&duw(e); stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=los;
  for(const [k,n] of [['op','Omhoog'],['neer','Omlaag']]){ const b=knopje(k,n); delete b.dataset.tip; b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);V.druk.add(k)}; b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>V.druk.delete(k); b.oncontextmenu=e=>e.preventDefault(); hoogte.append(b) }
  let nu='draai'; const uitleg=()=>zeg(nu=='vlieg'?(grof?'Sleep om te kijken. Vlieg met de joystick, stijg en daal rechts.':'Sleep om te kijken. Vlieg met W A S D of de pijltjes, E omhoog, Q omlaag, Shift is sneller.'):(grof?'Sleep om te draaien, knijp om dichterbij te komen.':'Sleep om te draaien, scroll om dichterbij te komen, rechts slepen om te verschuiven.'));
  const modus=w=>{nu=w; V.modus(w=='vlieg'); toneel.classList.toggle('vliegt',w=='vlieg'); uitleg()};
  balk.append(groepje('Bewegen',[['draai','Draaien','draai','Om het gebouw draaien'],['vlieg','Vliegen','vlieg','Zelf rondvliegen']],modus,nu));
  // standpunten met plaatjes
  const strook=maak('div',{className:'strook',hidden:true}), rij=maak('div'); strook.setAttribute('aria-label','Standpunten'); strook.setAttribute('role','group');
  const sk=knopje('stand','Kies een standpunt',()=>wissel(strook.hidden),'Standpunten'), wissel=a=>{strook.hidden=!a; sk.setAttribute('aria-expanded',a); toneel.classList.toggle('kiest',a); if(a)tip.classList.remove('zien')}; wissel(false);
  for(const [n,t] of o.standen){ const im=maak('img',{alt:'',loading:'lazy',src:`beeld/${n}-k.webp`}), b=maak('button',{type:'button'},im,maak('span',{textContent:t})); b.dataset.n=n; b.onclick=()=>open3d(n); rij.append(b) }
  strook.append(rij); balk.append(sk);
  markeer=n=>{for(const b of rij.children){const a=b.dataset.n==n; b.setAttribute('aria-pressed',a); if(a&&!strook.hidden)b.scrollIntoView({block:'nearest',inline:'center',behavior:'smooth'})}}; markeer('');
  strook.onkeydown=sk.onkeydown=e=>{if(e.key=='Escape'&&!strook.hidden){e.stopPropagation();wissel(false);sk.focus()}};
  if('BC'.split('').every(V.heeft)){ const zie=f=>{V.zie('B',f=='B');V.zie('C',f=='C')}, g=groepje('Tijd',[['B','1900','','Het station rond 1900'],['C','1915','','Het station na de uitbouw van 1915']],zie,'B'); g.prepend(maak('span',{className:'voor'},icoon('klok'))); g.zet=(w=>f=>{for(const b of g.querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.w==f)})(); for(const b of g.querySelectorAll('button')){const k=b.onclick;b.onclick=()=>{k();g.zet(b.dataset.w)}} g.zet('B'); g.querySelector('.voor').removeAttribute('aria-pressed'); fase=f=>{g.zet(f);zie(f)}; balk.append(g) }
  if(D.modellen.length>1) balk.append(groepje('Model',D.modellen.map((m,i)=>[i,m.naam,i?'kerk':'toren',m.naam+' tonen']),i=>+i!=mod&&open3d('',+i),mod));
  const eind=maak('div',{className:'keus kaal'});
  if(V.heeft('O')){ const b=knopje('buren','Buurpanden tonen of verbergen',()=>{const a=b.getAttribute('aria-pressed')!='true'; b.setAttribute('aria-pressed',a); V.zie('O',a)}); b.setAttribute('aria-pressed',true); eind.append(b) }
  eind.append(knopje('thuis','Terug naar het begin',()=>{markeer('');V.thuis()}),Object.assign(knopje('hulp','Uitleg van de bediening',uitleg),{className:'hulp'}));
  if(document.fullscreenEnabled){ const b=knopje('groot','Volledig scherm',()=>document.fullscreenElement?document.exitFullscreen():toneel.requestFullscreen()); document.addEventListener('fullscreenchange',()=>{const a=!!document.fullscreenElement; b.replaceChildren(icoon(a?'klein':'groot')); b.dataset.tip=a?'Volledig scherm sluiten':'Volledig scherm'; b.setAttribute('aria-label',b.dataset.tip)}); eind.append(b) }
  balk.append(eind); balk.hidden=false; toneel.append(strook,stick,hoogte,tip); modus('draai'); window.nelleke=V;
}
knop.prepend(icoon('kubus'));
// logo rechtsboven in beeld, ook op volledig scherm
{ const a=maak('a',{className:'beeldmerk',href:'../'},maak('img',{src:'../beeld/logo.png',alt:'',className:'heel'}),maak('img',{src:'../beeld/icoon.png',alt:'',className:'klein'})); a.setAttribute('aria-label','Nelleke 3D Modelleke, naar alle gebouwen'); toneel.append(a) }
knop.onclick=()=>open3d('',mod);
const dl=$('groot'), L=[...document.querySelectorAll('#beelden button')]; let nu=0;
const deel=n=>D.modellen.findIndex(m=>m.standen.some(s=>s[0]==n));
const toon=i=>{nu=(i+L.length)%L.length; const b=L[nu]; dl.querySelector('img').src=`beeld/${b.dataset.n}.webp`; dl.querySelector('img').alt=b.dataset.b; dl.querySelector('span').textContent=b.dataset.b; $('hier').hidden=deel(b.dataset.n)<0};
L.forEach((b,i)=>b.onclick=()=>{toon(i);dl.showModal()}); $('terug').onclick=()=>toon(nu-1); $('door').onclick=()=>toon(nu+1); $('dicht').onclick=()=>dl.close(); dl.onclick=e=>{if(e.target==dl)dl.close()}; dl.onkeydown=e=>{if(e.key=='ArrowLeft')toon(nu-1);if(e.key=='ArrowRight')toon(nu+1)};
$('hier').onclick=()=>{const n=L[nu].dataset.n; dl.close(); toneel.scrollIntoView({block:'center'}); open3d(n,deel(n))};
const h=location.hash.match(/^#3d(?:=(\w+))?/); if(h){ const n=h[1]||'', d=n?deel(n):+sessionStorage.getItem('deel-'+D.slug)||0; history.replaceState(null,'',location.pathname); toneel.scrollIntoView({block:'center'}); open3d(n,Math.max(0,d)) }
