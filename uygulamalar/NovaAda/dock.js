const dock = $('#dock'), balon = $('#balon'); let L = [], fareIcinde = false, balonId = null, tur = '', z1, z2, z3, suruklenen = '';
function olc() {
  const r = dock.getBoundingClientRect(), g = gizliMi(), a = []; if (!r.width) return cagir('alan', 'dock', []);
  a.push(g ? [r.left, innerHeight - 4, r.width, 5] : [r.left, innerHeight - r.height - 6, r.width, r.height + 8]); if (!balon.hidden) { const b = balon.getBoundingClientRect(); a.push([b.left - 4, b.top - 4, b.width + 8, innerHeight - b.top - dock.offsetHeight]); } cagir('alan', 'dock', a);
}
const gizliMi = () => !!A.dockGizle && !fareIcinde, gizle = () => { dock.classList.toggle('gizli', gizliMi()); olc(); };
function ciz() {
  document.documentElement.style.setProperty('--s', A.boy + 'px'); const o = x => `<button data-id="${kac(x.id)}" class="${x.p.some(p => p.on) ? 'on' : ''}" aria-label="${kac(x.ad)}${x.p.length ? ', açık' : ''}"${x.sabit ? ' draggable="true"' : ''}>${x.simge ? `<img src="${x.simge}" alt="" draggable="false">` : `<span class="harf">${kac([...x.ad][0]?.toLocaleUpperCase('tr') || '?')}</span>`}${x.p.length ? `<span class="isk">${'<i></i>'.repeat(Math.min(3, x.p.length))}</span>` : ''}</button>`;
  const s = L.filter(x => x.sabit), a = L.filter(x => !x.sabit); dock.innerHTML = (A.baslat ? `<button class="bsl" data-bas="1" aria-label="Başlat">${ik('baslat')}</button>` : '') + s.map(o).join('') + (s.length && a.length ? '<hr>' : '') + a.map(o).join('');
  if (balonId && !L.some(x => x.id === balonId)) balonKapat(); gizle();
}
const balonKapat = () => { balon.hidden = true; balonId = null; tur = ''; olc(); };
function balonAc(b, ic, t, sinif = '') { clearTimeout(z2); balon.className = sinif; balon.innerHTML = ic; balon.hidden = false; balonId = b.dataset.id || 'baslat'; tur = t; const r = b.getBoundingClientRect(), y = balon.offsetWidth / 2 + 8; balon.style.left = Math.max(y, Math.min(innerWidth - y, r.left + r.width / 2)) + 'px'; olc(); }
async function onizle(b, x) {
  const c = r => `<div class="onz">${x.p.slice(0, 6).map(p => `<div class="pen" data-h="${p.h}" role="button"><b>${kac(p.b)}</b><div class="r">${r[p.h] ? `<img src="${r[p.h]}" alt="">` : p.k ? 'Simge durumunda' : ''}</div><button class="x" data-k="${p.h}" aria-label="Kapat">${ik('sil')}</button></div>`).join('')}</div>`;
  balonAc(b, c({}), 'on'); const r = await cagir('onizle', x.p.map(p => p.h)).catch(() => ({})); if (balonId === x.id && tur === 'on') balonAc(b, c(r), 'on');
}
dock.addEventListener('pointerover', e => { const b = e.target.closest('button'); if (!b || tur === 'menu' || suruklenen) return; const id = b.dataset.id || 'baslat'; clearTimeout(z2); if (id === balonId) return; clearTimeout(z1); z1 = setTimeout(() => { const d = $$('button', dock).find(q => (q.dataset.id || 'baslat') === id), x = L.find(q => q.id === id); if (!d) return; if (x?.p.length && A.onizleme) onizle(d, x); else balonAc(d, kac(x ? x.ad : 'Başlat'), 'ad', 'ad'); }, balonId ? 90 : 320); });
dock.addEventListener('pointerleave', () => { clearTimeout(z1); if (tur === 'ad') z2 = setTimeout(balonKapat, 120); });
dock.addEventListener('click', dene(async e => { const b = e.target.closest('button'); if (!b) return; clearTimeout(z1); balonKapat(); if (b.dataset.bas) return cagir('baslatMenu'); try { await cagir('tikla', b.dataset.id); } catch (h) { balonAc($$('button', dock).find(q => q.dataset.id === b.dataset.id) || b, kac(h.message), 'ad', 'ad'); } }));
dock.addEventListener('contextmenu', e => { e.preventDefault(); clearTimeout(z1); const b = e.target.closest('button'), x = b && L.find(q => q.id === b.dataset.id); const m = (i, t) => `<button data-m="${i}">${t}</button>`;
  balonAc(b || dock, `<div class="mn">${x ? (x.p.length ? m('yeni', 'Yeni pencere aç') : m('yeni', 'Aç')) + (x.sabit ? m('birak', 'Dock’tan kaldır') : m('sabitle', 'Dock’a sabitle')) + (x.p.length ? m('kapatHepsi', x.p.length > 1 ? 'Bütün pencereleri kapat' : 'Kapat') : '') : ''}${m('cubuk', A.cubuk ? 'Windows görev çubuğunu göster' : 'Windows görev çubuğunu gizle')}${m('ayarAc', 'NOVA Ada ayarları')}</div>`, 'menu'); if (x) balonId = x.id; });
balon.addEventListener('click', dene(async e => { const k = e.target.closest('[data-k]'), h = e.target.closest('[data-h]'), m = e.target.closest('[data-m]'); if (k) { await cagir('pencereKapat', +k.dataset.k); k.parentElement.remove(); if (!$('.pen', balon)) balonKapat(); else olc(); } else if (h) { await cagir('one', +h.dataset.h); balonKapat(); } else if (m) { const id = balonId, i = m.dataset.m; balonKapat(); if (i === 'cubuk') await cagir('ayarYaz', { cubuk: !A.cubuk }); else await cagir(i, id); } }));
// sabitleri sürükleyerek sırala, dışarıdan program bırakıp ekle
dock.addEventListener('dragstart', e => { const b = e.target.closest('button'); suruklenen = b?.dataset.id || ''; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', 'nova'); balonKapat(); }); dock.addEventListener('dragend', () => { suruklenen = ''; $$('.hedef').forEach(x => x.classList.remove('hedef')); });
dock.addEventListener('dragover', e => { e.preventDefault(); $$('.hedef').forEach(x => x.classList.remove('hedef')); if (suruklenen) e.target.closest('button[draggable]')?.classList.add('hedef'); });
dock.addEventListener('drop', dene(async e => { e.preventDefault(); const y = [...e.dataTransfer.files].map(f => nova.yol(f)).filter(Boolean); if (y.length) return cagir('ekle', y); const h = e.target.closest('button[draggable]')?.dataset.id; if (suruklenen && suruklenen !== h) await cagir('sirala', suruklenen, h || ''); suruklenen = ''; }));
nova.dinle('fare', i => { fareIcinde = i; clearTimeout(z3); if (i) gizle(); else { clearTimeout(z1); z3 = setTimeout(() => { balonKapat(); gizle(); }, tur === 'menu' ? 700 : 300); } });
nova.dinle('liste', l => { L = l; if (!suruklenen) ciz(); }); nova.dinle('ayar', a => { ayarla(a); ciz(); });
(async () => { ayarla(await cagir('ayar')); await cagir('dockListe'); })();
