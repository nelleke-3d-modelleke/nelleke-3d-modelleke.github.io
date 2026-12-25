const D=JSON.parse(document.getElementById('gegevens').textContent), $=i=>document.getElementById(i), toneel=$('toneel'), balk=$('balk'), knop=$('start'); let V=null, bezig=null, mod=0;
const maak=(t,o={},...k)=>{const e=Object.assign(document.createElement(t),o); e.append(...k); return e};
async function open3d(naam,m=mod){
  if(bezig) await bezig; if(V&&m!==mod){ location.hash='3d'+(naam?'='+naam:''); sessionStorage.setItem('deel-'+D.slug,m); location.reload(); return }
  mod=m; if(!V){ bezig=(async()=>{ knop.disabled=true; const o=D.modellen[mod], mb=(o.bytes/1e6).toFixed(1).replace('.',','); knop.nextElementSibling.textContent=mb+' MB'; knop.textContent='Laden…';
    try{ const {start}=await import('./lib/viewer.js'); V=await start(toneel,o,x=>knop.textContent=x<1?`Laden… ${Math.round(x*100)}%`:'Even opbouwen…'); toneel.classList.add('aan'); bediening(o) }
    catch(e){ console.error(e); knop.disabled=false; knop.textContent='Opnieuw proberen'; knop.nextElementSibling.textContent='De 3D-weergave wil niet starten. Heeft je browser WebGL aanstaan?' } })(); await bezig; bezig=null }
  if(V&&naam){ const s=D.modellen[mod].standen.find(x=>x[0]==naam); if(s){ if('BC'.split('').every(V.heeft)) fase(/1915|portaal/.test(naam)?'C':'B'); V.ga(...s.slice(2)); $('stand').value=naam } }
}
let fase=()=>{};
function groepje(naam,opties,kies,nu){ const g=maak('div',{className:'keus',role:'group'}); g.setAttribute('aria-label',naam); const zet=w=>{for(const b of g.children)b.setAttribute('aria-pressed',b.dataset.w==w)}; for(const [w,t] of opties){const b=maak('button',{type:'button',textContent:t}); b.dataset.w=w; b.onclick=()=>{zet(w);kies(w)}; g.append(b)} zet(nu); g.zet=zet; return g }
function bediening(o){
  const pad=maak('div',{className:'pad',hidden:true}); for(const [k,t,n] of [['voor','▲','Vooruit'],['links','◀','Links'],['rechts','▶','Rechts'],['achter','▼','Achteruit'],['op','＋','Omhoog'],['neer','−','Omlaag']]){ const b=maak('button',{type:'button',textContent:t,className:k}); b.setAttribute('aria-label',n); b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);V.druk.add(k)}; b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>V.druk.delete(k); b.oncontextmenu=e=>e.preventDefault(); pad.append(b) }
  const tip=maak('p',{className:'tip'}), modus=w=>{const f=w=='vlieg'; V.modus(f); pad.hidden=!f; tip.textContent=f?(matchMedia('(pointer:coarse)').matches?'Sleep om te kijken, vlieg met de knoppen':'Sleep om te kijken. W A S D: vliegen, E en Q: hoger en lager, Shift: sneller'):'Sleep om te draaien, scroll of knijp om dichterbij te komen'}; 
  balk.append(groepje('Bewegen',[['draai','Draaien'],['vlieg','Vliegen']],modus,'draai'));
  const s=maak('select',{id:'stand'}); s.setAttribute('aria-label','Standpunt'); s.append(maak('option',{value:'',textContent:'Standpunt'}),...o.standen.map(x=>maak('option',{value:x[0],textContent:x[1]}))); s.onchange=()=>s.value&&open3d(s.value); balk.append(s);
  if('BC'.split('').every(V.heeft)){ const g=groepje('Tijd',[['B','1900'],['C','1915']],f=>{V.zie('B',f=='B');V.zie('C',f=='C')},'B'); fase=f=>{g.zet(f);V.zie('B',f=='B');V.zie('C',f=='C')}; balk.append(g) }
  if(D.modellen.length>1) balk.append(groepje('Model',D.modellen.map((m,i)=>[i,m.naam]),i=>+i!=mod&&open3d('',+i),mod));
  if(V.heeft('O')){ const b=maak('button',{type:'button',textContent:'Buurpanden',className:'los'}); b.setAttribute('aria-pressed',true); b.onclick=()=>{const a=b.getAttribute('aria-pressed')!='true'; b.setAttribute('aria-pressed',a); V.zie('O',a)}; balk.append(b) }
  if(document.fullscreenEnabled){ const b=maak('button',{type:'button',textContent:'Volledig scherm',className:'los'}); b.onclick=()=>document.fullscreenElement?document.exitFullscreen():toneel.requestFullscreen(); balk.append(b) }
  balk.hidden=false; toneel.append(pad,tip); modus('draai'); window.nelleke=V;
}
knop.onclick=()=>open3d('',mod);
const dl=$('groot'), L=[...document.querySelectorAll('#beelden button')]; let nu=0;
const deel=n=>D.modellen.findIndex(m=>m.standen.some(s=>s[0]==n));
const toon=i=>{nu=(i+L.length)%L.length; const b=L[nu]; dl.querySelector('img').src=`beeld/${b.dataset.n}.webp`; dl.querySelector('img').alt=b.dataset.b; dl.querySelector('span').textContent=b.dataset.b; $('hier').hidden=deel(b.dataset.n)<0};
L.forEach((b,i)=>b.onclick=()=>{toon(i);dl.showModal()}); $('terug').onclick=()=>toon(nu-1); $('door').onclick=()=>toon(nu+1); $('dicht').onclick=()=>dl.close(); dl.onclick=e=>{if(e.target==dl)dl.close()}; dl.onkeydown=e=>{if(e.key=='ArrowLeft')toon(nu-1);if(e.key=='ArrowRight')toon(nu+1)};
$('hier').onclick=()=>{const n=L[nu].dataset.n; dl.close(); toneel.scrollIntoView({block:'center'}); open3d(n,deel(n))};
const h=location.hash.match(/^#3d(?:=(\w+))?/); if(h){ const n=h[1]||'', d=n?deel(n):+sessionStorage.getItem('deel-'+D.slug)||0; history.replaceState(null,'',location.pathname); toneel.scrollIntoView({block:'center'}); open3d(n,Math.max(0,d)) }
