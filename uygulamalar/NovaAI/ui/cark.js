'use strict';
// Komut çarkı: dairesel menü. Dilimin üstüne gelince ortada adı yazar.
const Cark = (() => {
  const NS = 'http://www.w3.org/2000/svg', IK = {
    ara: 'M-3 -3m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0M2 2l7 7', dil: 'M-9 -6h11v8h-6l-3 3v-3h-2zM3 -1h6v7h-2v3l-3-3h-5v-3', goz: 'M-10 0S-6-6.5 0-6.5 10 0 10 0 6 6.5 0 6.5-10 0-10 0ZM-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0', kam: 'M-9 -5h4l2-3h6l2 3h4v11h-18zM-3.5 0.5a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0', liste: 'M-9 -6l2 2 3-4M-9 3l2 2 3-4M0 -5h9M0 4h9', takvim: 'M-8 -7h16v15h-16zM-8 -2h16M-4 -9v4M4 -9v4', muzik: 'M-5 7V-7l11-2V5M-5 7a2.5 2.5 0 1 1-5 0a2.5 2.5 0 0 1 5 0M6 5a2.5 2.5 0 1 1-5 0a2.5 2.5 0 0 1 5 0', gunes: 'M-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0M0 -9v2M0 7v2M-9 0h2M7 0h2M-6.4 -6.4l1.4 1.4M5 5l1.4 1.4M-6.4 6.4l1.4-1.4M5 -5l1.4-1.4', ay: 'M3 -8a8 8 0 1 0 5 12a7 7 0 0 1-5-12', ayar: 'M-9 -5h10M5 -5h4M1 -8v6M-9 5h3M-2 5h11M-6 2v6', kalem: 'M-8 8l1-5L4 -8l4 4L-3 7zM1 -5l4 4', kisi: 'M-4 -5a4 4 0 1 0 8 0a4 4 0 1 0-8 0M-8 9c0-6 16-6 16 0', kontrol: 'M-10 1h4l3-8 5 14 3-6h5' };
  const n = (a, r) => `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`, s = (t, o, ...c) => { const e = document.createElementNS(NS, t); for (const k in o) e.setAttribute(k, o[k]); e.append(...c); return e; };
  let acikE = null;
  function kapat() { acikE?.remove(); acikE = null; }
  function ac(ogeler, alt) {
    kapat(); const N = ogeler.length, D = Math.PI * 2 / N, b = document.createElement('div'); b.id = 'cark'; const ad = s('text', { class: 'cAd', y: 0 }, alt), ip = s('text', { class: 'cIp', y: 26 }, 'Bir komut seçin'), v = s('svg', { viewBox: '-210 -210 420 420', role: 'menu', 'aria-label': 'Komut çarkı' });
    v.append(s('circle', { r: 205, class: 'cZem' }), s('circle', { r: 196, class: 'cHalka', 'stroke-dasharray': '150 30 60 24' }), s('circle', { r: 188, class: 'cHalka ters', 'stroke-dasharray': '4 9' }));
    ogeler.forEach(([k, t, f], i) => { const a = i * D - Math.PI / 2 - D / 2 + .022, e = a + D - .044, m = (a + e) / 2, g = s('g', { class: 'cDilim', tabindex: 0, role: 'menuitem', 'aria-label': t, style: `--i:${i}` }, s('path', { d: `M${n(a, 98)}L${n(a, 176)}A176 176 0 0 1 ${n(e, 176)}L${n(e, 98)}A98 98 0 0 0 ${n(a, 98)}Z` }), s('path', { class: 'cIk', d: IK[k] || IK.ara, transform: `translate(${n(m, 137)}) scale(1.35)` }));
      const goster = () => { ad.textContent = t; ip.textContent = ''; }, git = () => { kapat(); f(); }; g.addEventListener('pointerenter', goster); g.addEventListener('focus', goster); g.addEventListener('click', git); g.addEventListener('keydown', (o) => { if (o.key === 'Enter' || o.key === ' ') { o.preventDefault(); o.stopPropagation(); git(); } if (/Arrow/.test(o.key)) { o.preventDefault(); const l = [...v.querySelectorAll('.cDilim')]; l[(i + (/Right|Down/.test(o.key) ? 1 : N - 1)) % N].focus(); } }); v.append(g); });
    v.append(s('circle', { r: 90, class: 'cOrta' }), ad, ip); b.append(v); b.onclick = (e) => { if (e.target === b || e.target.classList?.contains('cOrta') || e.target.classList?.contains('cZem')) kapat(); }; b.oncontextmenu = (e) => { e.preventDefault(); kapat(); }; document.body.append(b); acikE = b; v.querySelector('.cDilim').focus({ preventScroll: true }); ad.textContent = alt; ip.textContent = 'Bir komut seçin';
  }
  return { ac, kapat, acik: () => !!acikE };
})();
