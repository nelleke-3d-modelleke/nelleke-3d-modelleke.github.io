// kaart op de hoofdpagina: ondergrond op canvas (kaart.json, uit bron/kaart.py), gebouwen als gewone links erboven
const vak = document.querySelector('.kaartvak'), doek = vak.querySelector('canvas'), c = doek.getContext('2d'), kaartje = vak.querySelector('.kaartje');
const P = [...vak.querySelectorAll('.punt')].map(a => ({ a, x: +a.dataset.x, y: +a.dataset.y, dx: 0, dy: 0 }));
const stil = matchMedia('(prefers-reduced-motion:reduce)'), donker = matchMedia('(prefers-color-scheme:dark)');
let D, w = 0, h = 0, s = .7, cx = 78500, cy = 390150, wacht = 0, loop = 0, open = null;
const LICHT = { land: '#f3f1ea', gras: '#dfe8cf', bos: '#c7dab4', water: '#a9cfe3', weg: '#fff', pand: '#d3cdc3', rand: '#b9b2a6', spoor: '#8b8f94', tekst: '#4b5e6a', halo: '#ffffffd9', lijn: '#182c39' };
const NACHT = { land: '#1b2c37', gras: '#20382f', bos: '#234232', water: '#17475f', weg: '#3a4e5b', pand: '#4d616e', rand: '#637885', spoor: '#8598a4', tekst: '#cfd9df', halo: '#12202ae0', lijn: '#eef2f4' };
const S = { // nummer in kaartstijl.js, kleur van namen en lijntjes, papier achter de letters, lettertype
  potlood: [1, '#2b2b30', '#f8f6f2e6', '15px N-architect'], inkt: [2, '#111113', '#f7f4ede6', '15px N-architect'], blauwdruk: [3, '#eef4ff', '#0e3769e6', '14px N-architect'], aquarel: [4, '#3a3a44', '#fbf9f5d9', '17px N-caveat'],
  zeefdruk: [5, '#182c39', '#fbf1dcf0', '600 12px N-jost'], bergs: [6, '#161d17', '#fbf6e9f0', '600 12px N-jost'], lijnen: [7, '#212121', '#fffffff0', '600 12px Montserrat'], marker: [8, '#121017', '#fdfcfae6', '700 17px N-caveat'], nelleke: [9, '#13192b', '#f1e5d2e6', '700 17px N-caveat'], potloodaquarel: [10, '#312d31', '#fcfbf9e0', '15px N-architect'] };
let stijl = null, pas = null; const verf = document.createElement('canvas');

const grens = () => Math.max(w / 7500, h / 4900);
function spreid() { // punten die elkaar raken uit elkaar duwen, met een lijntje naar de echte plek
  const g = Math.round(Math.min(w < 700 ? 44 : 52, Math.max(28, 20 + 48 * s))), m = g + 1; vak.style.setProperty('--g', g + 'px'); // kleiner als je uitzoomt
  for (const p of P) { p.dx = 0; p.dy = 0; }
  for (let n = 0; n < 400; n++) {
    let raak = false;
    for (const p of P) { p.dx *= .99; p.dy *= .99; }
    for (let i = 0; i < P.length; i++) for (let j = 0; j < i; j++) {
      const p = P[i], q = P[j]; let x = (p.x - q.x) * s + p.dx - q.dx, y = (q.y - p.y) * s + p.dy - q.dy, d = Math.hypot(x, y);
      if (d >= m) continue; if (d < .01) { x = 1; y = .3; d = 1; }
      const k = (m - d) / d * .22; p.dx += x * k; p.dy += y * k; q.dx -= x * k; q.dy -= y * k; raak = true;
    }
    if (!raak) break;
  }
}
function teken() {
  wacht = 0; const K = donker.matches ? NACHT : LICHT, r = devicePixelRatio || 1, X = x => (x - cx) * s + w / 2, Y = y => (cy - y) * s + h / 2;
  c.setTransform(r, 0, 0, r, 0, 0); const N = pas && S[stijl], kl = N ? N[1] : K.lijn; c.clearRect(0, 0, w, h); if (!N) { c.fillStyle = K.land; c.fillRect(0, 0, w, h); }
  if (D) {
    if (N) pas(D, N[0], doek.width, doek.height, r, s, X(D.o[0]), Y(D.o[1]));
    else { c.setTransform(r * s / 2, 0, 0, r * s / 2, r * X(D.o[0]), r * Y(D.o[1]));
    for (const n of ['gras', 'bos', 'water', 'weg', 'pand']) { c.fillStyle = K[n]; c.fill(D[n], 'evenodd'); }
    c.lineWidth = 1.4 / s; if (s > 1) { c.strokeStyle = K.rand; c.stroke(D.pand); }
    c.strokeStyle = K.spoor; c.lineWidth = Math.max(6, 3 / s); c.stroke(D.spoor); }
    c.setTransform(r, 0, 0, r, 0, 0); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = (N ? N[3] : '600 12px Montserrat') + ',sans-serif'; c.lineJoin = 'round'; c.lineWidth = 3.5; const L = [];
    if (s > .95) for (const [n, a, b, g, l] of D.straat) {
      const x = X(D.o[0] + a / 2), y = Y(D.o[1] - b / 2); if (x < -60 || y < -20 || x > w + 60 || y > h + 20) continue;
      const t = c.measureText(n).width; if (t > l * s * 1.25 || L.some(q => Math.hypot(q[0] - x, q[1] - y) < (q[2] + t) / 2.4)) continue; L.push([x, y, t]);
      c.save(); c.translate(x, y); c.rotate(-(g > 90 ? g - 180 : g < -90 ? g + 180 : g) * Math.PI / 180); c.strokeStyle = N ? N[2] : K.halo; c.strokeText(n, 0, 0); c.fillStyle = N ? N[1] : K.tekst; c.fillText(n, 0, 0); c.restore();
    }
  }
  c.setTransform(r, 0, 0, r, 0, 0);
  for (const p of P) {
    const x = X(p.x), y = Y(p.y); p.a.style.transform = `translate(${x + p.dx}px,${y + p.dy}px) translate(-50%,-50%)`;
    if (Math.hypot(p.dx, p.dy) > 6) { c.strokeStyle = kl; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + p.dx, y + p.dy); c.stroke(); c.fillStyle = kl; c.beginPath(); c.arc(x, y, 3.5, 0, 7); c.fill(); }
  }
}
const vraag = () => { wacht ||= requestAnimationFrame(teken); };
function zet(x, y, z) {
  const oud = s; s = Math.min(4, Math.max(grens(), z)); const a = w / 2 / s, b = h / 2 / s;
  cx = Math.min(82500 - a, Math.max(75000 + a, x)); cy = Math.min(392400 - b, Math.max(387500 + b, y)); if (s !== oud) spreid(); vraag();
}
function zoom(k, px = w / 2, py = h / 2) { const x = cx + (px - w / 2) / s, y = cy - (py - h / 2) / s, z = Math.min(4, Math.max(grens(), s * k)); zet(x - (px - w / 2) / z, y + (py - h / 2) / z, z); }
function vlieg(x, y, z) {
  cancelAnimationFrame(loop); if (stil.matches) return zet(x, y, z);
  const t0 = performance.now(), a = [cx, cy, Math.log(s)], b = [x, y, Math.log(z)];
  const stap = t => { const k = Math.min(1, Math.max(0, (t - t0) / 450)), e = 1 - (1 - k) ** 3, m = a.map((v, i) => v + (b[i] - v) * e); zet(m[0], m[1], Math.exp(m[2])); if (k < 1) loop = requestAnimationFrame(stap); }; loop = requestAnimationFrame(stap);
}
function past(Q, rand) { const x = Q.map(p => p.x), y = Q.map(p => p.y), a = Math.min(...x), b = Math.max(...x), d = Math.min(...y), e = Math.max(...y); return [(a + b) / 2, (d + e) / 2, Math.min((w - rand) / (b - a), (h - rand - 50) / (e - d))]; }
const onder = ([x, y, z]) => [x, y + 25 / z, z], stad = () => onder(past(P, 70)), centrum = () => onder(past(P.filter(p => p.y > 389700 && p.y < 390700 && (w < 700 ? p.x > 78100 && p.x < 78900 : p.x < 79300)), w < 700 ? 60 : 110));

function toon(p) {
  open?.a.removeAttribute('aria-current'); open = p; kaartje.hidden = !p; if (!p) return;
  p.a.setAttribute('aria-current', 'true'); kaartje.querySelector('img').src = p.a.querySelector('img').src; kaartje.querySelector('h3').textContent = p.a.querySelector('span').textContent;
  kaartje.querySelector('.jaar').textContent = p.a.dataset.p; kaartje.querySelector('.kort').textContent = p.a.dataset.k; kaartje.querySelector('.knop').href = p.a.href;
  const a = p.a.getBoundingClientRect(), b = kaartje.getBoundingClientRect(); // punt achter het kaartje: schuif de kaart op
  if (a.left < b.right && a.bottom > b.top) w < 700 ? vlieg(cx, cy - (a.bottom - b.top + 14) / s, s) : vlieg(cx - (b.right - a.left + 14) / s, cy, s);
}
const plek = e => { const b = vak.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }, V = new Map(); let sleep = false, som = 0;
vak.addEventListener('pointerdown', e => { if (e.button || e.target.closest('.kaartje,.kaartknop')) return; cancelAnimationFrame(loop); if (!V.size) { sleep = false; som = 0; } V.set(e.pointerId, plek(e)); });
addEventListener('pointermove', e => {
  const o = V.get(e.pointerId); if (!o) return; const n = plek(e), A = [...V.values()]; som += Math.hypot(n[0] - o[0], n[1] - o[1]);
  if (!sleep && som < 6) return; if (!sleep) { sleep = true; vak.classList.add('sleept'); }
  if (V.size === 2) { const q = A.find(v => v !== o), d = Math.hypot(o[0] - q[0], o[1] - q[1]) || 1; zoom(Math.hypot(n[0] - q[0], n[1] - q[1]) / d, (n[0] + q[0]) / 2, (n[1] + q[1]) / 2); zet(cx - (n[0] - o[0]) / 2 / s, cy + (n[1] - o[1]) / 2 / s, s); }
  else zet(cx - (n[0] - o[0]) / s, cy + (n[1] - o[1]) / s, s);
  V.set(e.pointerId, n);
});
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (V.delete(e.pointerId) && !V.size) vak.classList.remove('sleept'); });
vak.addEventListener('dragstart', e => e.preventDefault());
vak.addEventListener('click', e => {
  if (e.target.closest('.kaartje')) { if (e.target.closest('.dicht')) { const p = open; toon(null); p?.a.focus({ preventScroll: true }); } return; }
  const k = e.target.closest('.kaartknop button'); if (k) return { in: () => vlieg(cx, cy, s * 1.6), uit: () => vlieg(cx, cy, Math.max(grens(), s / 1.6)), centrum: () => vlieg(...centrum()), stad: () => vlieg(...stad()) }[k.dataset.doe]();
  const a = e.target.closest('.punt');
  if (sleep && e.detail) { e.preventDefault(); return; }
  if (!a) return toon(null); if (e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault(); toon(P.find(p => p.a === a)); if (!e.detail) kaartje.querySelector('.knop').focus({ preventScroll: true });
});
vak.addEventListener('keydown', e => { if (e.key === 'Escape' && open) { const p = open; toon(null); p.a.focus({ preventScroll: true }); } });
vak.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); cancelAnimationFrame(loop); zoom(Math.exp(-e.deltaY * (e.deltaMode ? .05 : .006)), ...plek(e)); }, { passive: false });
vak.addEventListener('dblclick', e => { if (!e.target.closest('.punt,.kaartje,.kaartknop')) { const [x, y] = plek(e); zoom(1.8, x, y); } });
vak.addEventListener('focusin', e => { const p = P.find(q => q.a === e.target); vak.scrollTo(0, 0); if (!p || !p.a.matches(':focus-visible')) return; const x = (p.x - cx) * s + w / 2 + p.dx, y = (cy - p.y) * s + h / 2 + p.dy; if (x < 30 || y < 30 || x > w - 30 || y > h - 30) vlieg(p.x, p.y, s); });
donker.addEventListener('change', vraag);
new ResizeObserver(() => { const eerst = !w; w = vak.clientWidth; h = vak.clientHeight; const r = devicePixelRatio || 1; doek.width = Math.round(w * r); doek.height = Math.round(h * r); if (eerst) { zet(...centrum()); spreid(); } else zet(cx, cy, s); teken(); }).observe(vak);
vak.classList.add('klaar');
const rol = document.querySelector('.kaartstijl');
rol?.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const n = b.dataset.stijl;
  if (n && !pas) { b.setAttribute('aria-busy', 'true'); const m = await import(vak.dataset.stijlen).catch(() => null); if (!pas) { pas = m?.maak(verf); if (pas) doek.before(verf); } b.removeAttribute('aria-busy'); if (!pas) { rol.hidden = true; return; } }
  stijl = n || null; verf.hidden = !n; n ? vak.dataset.tekening = n : delete vak.dataset.tekening; for (const x of rol.children) x.setAttribute('aria-pressed', x === b);
  b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); vraag(); if (n) document.fonts?.load(S[n][3]).then(vraag);
});
new IntersectionObserver(async (e, o) => {
  if (!e.some(x => x.isIntersecting)) return; o.disconnect();
  const d = await (await fetch(vak.dataset.kaart)).json(); for (const n of ['gras', 'bos', 'water', 'weg', 'pand', 'spoor']) d[n] = new Path2D(d[n]); D = d; vraag(); document.fonts?.load('600 12px Montserrat').then(vraag);
}, { rootMargin: '600px' }).observe(vak);
