'use strict';
// Çip yuvası ve büyüyen, sürüklenen paneller
const Cip = (() => {
  const NS = 'http://www.w3.org/2000/svg';
  function devre(id) { // Her karakterin devresi adından türer: hep aynı, hep farklı
    let t = [...id].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7); const r = () => ((t = Math.imul(t ^ t >>> 15, 2246822519) + 1 | 0) >>> 8 & 1023) / 1023;
    const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 80 56'); let d = '', n = '';
    for (let i = 0; i < 9; i++) {
      const sol = i % 2, y = 5 + i * 5.7, x1 = sol ? 0 : 80, x2 = 40 + (sol ? -1 : 1) * (12 + r() * 16), k = (r() < .5 ? -1 : 1) * (3 + r() * 7), x3 = x2 + (sol ? 1 : -1) * Math.abs(k), x4 = x3 + (sol ? 1 : -1) * r() * 9;
      d += `M${x1} ${y}H${x2}L${x3} ${y + k}H${x4}`; n += `M${x4 - 1.6} ${y + k}a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0`;
    }
    for (const [v, c] of [[d, 'iz'], [n, 'dugum']]) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', v); p.setAttribute('class', c); s.append(p); }
    return s;
  }
  function ciz(yer, ayar, sec) {
    const e = Object.entries(ayar.karakterler);
    if (yer.children.length !== e.length) yer.replaceChildren(...e.map(([id]) => { const b = document.createElement('button'), ad = document.createElement('b'), c = document.createElement('i'); b.className = 'cip'; c.append(devre(id)); b.append(c, ad); b.onclick = () => { if (b.ariaPressed !== 'true') sec(id); }; return b; }));
    e.forEach(([id, k], i) => { const b = yer.children[i]; b.style.setProperty('--kr', k.renk); b.title = k.ozet; b.lastChild.textContent = k.ad; b.ariaPressed = id === ayar.karakter; });
  }
  return { ciz };
})();

const Panel = (() => {
  const veri = { hava: null, olcum: [] }; let ay = 0;
  const olc = (s) => { veri.son = s; veri.olcum.push([s.cpu ?? s.pil, s.ram]); if (veri.olcum.length > 90) veri.olcum.shift(); };
  const uzun = (z) => new Date(z).toLocaleString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  const tl = (n) => n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ₺';
  function cevirici(k) {
    const m = el('input', { type: 'number', value: 100, min: 0, ariaLabel: 'Miktar' }), s = el('select', { ariaLabel: 'Para birimi', style: 'width:130px' }, ...[['USD', 'Dolar'], ['EUR', 'Euro'], ['GBP', 'Sterlin']].filter(([c]) => k[c]).map(([v, t]) => el('option', { value: v, textContent: t }))), o = el('b', { style: 'font-size:22px' }), h = () => { o.textContent = '= ' + tl(m.value * k[s.value].satis); }; m.oninput = s.onchange = h; h();
    return el('div', { className: 'yan', style: 'margin-top:24px' }, m, s, o);
  }
  function madde(m, sonra, silinir) { const c = el('input', { type: 'checkbox', checked: m.bitti, onchange: async () => { await C('defter', 'isaretle', m.id); sonra?.(); } }); return el('label', { className: 'madde' + (m.bitti ? ' bitti' : '') }, c, el('span', { textContent: m.metin }), silinir ? el('button', { type: 'button', textContent: 'Sil', onclick: async () => { await C('defter', 'sil', m.id); sonra?.(); } }) : null); }
  const canli = (f, ms) => { f(); const i = setInterval(f, ms); kapatici = () => clearInterval(i); }; // pencere kapanınca durur
  const B = {
    saat() {
      const s = el('p', { className: 'dev' }), g = el('p', { className: 'sonuk' }), d = [['İstanbul', 'Europe/Istanbul'], ['Mekke', 'Asia/Riyadh'], ['Berlin', 'Europe/Berlin'], ['Londra', 'Europe/London'], ['New York', 'America/New_York'], ['Tokyo', 'Asia/Tokyo']], l = el('div', { className: 'dunya' });
      ac('dar', bas('Saat'), s, g, l);
      canli(() => { const n = new Date(); s.textContent = n.toLocaleTimeString('tr-TR'); g.textContent = n.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); l.replaceChildren(...d.map(([a, z]) => el('div', {}, el('span', { textContent: a }), el('b', { textContent: n.toLocaleTimeString('tr-TR', { timeZone: z, hour: '2-digit', minute: '2-digit' }) })))); }, 1000);
    },
    hava() {
      const h = veri.hava; if (!h) return ac('dar', bas('Hava'), el('p', { textContent: 'Hava bilgisi alınamadı. İnternet bağlantınızı ve Ayarlar’daki şehir adını kontrol edin.' }));
      ac('dar', bas(h.sehir), el('p', { className: 'dev', textContent: h.derece + '°' }), el('p', { textContent: `${h.durum}, hissedilen ${h.hissedilen}°, nem %${h.nem}, rüzgâr ${h.ruzgar} km/sa` }),
        el('div', { className: 'dunya' }, ...h.gunler.map((g) => el('div', {}, el('span', { textContent: new Date(g.tarih + 'T12:00').toLocaleDateString('tr-TR', { weekday: 'long' }) }), el('b', { textContent: `${g.enYuksek}° / ${g.enDusuk}°` }), el('span', { textContent: `${g.durum}, yağış %${g.yagis}` })))));
    },
    sistem() {
      const c = el('canvas', { className: 'grafik' }), y = el('p'), a = el('p', { className: 'sonuk' }); ac('', bas(MOBIL ? 'Telefon' : 'Bilgisayar'), y, c, a);
      canli(() => {
        const s = veri.son; if (!s) return; y.textContent = `${s.cpu == null ? 'Pil' : 'İşlemci'} %${s.cpu ?? s.pil} (parlak çizgi), bellek %${s.ram} (soluk çizgi)`; a.textContent = `Bellek ${s.ramGB} GB. ${s.disk ? `${MOBIL ? 'Telefonda' : 'Diskte'} ${s.disk.bosGB} GB boş yer var. ` : ''}${MOBIL ? 'Telefon' : 'Bilgisayar'} ${s.acikSaat} saattir açık.`;
        const w = c.width = c.clientWidth * 2, h = c.height = c.clientHeight * 2, x = c.getContext('2d'), r = kar().renk; x.strokeStyle = r + '30'; x.beginPath(); for (let i = 1; i < 4; i++) { x.moveTo(0, h * i / 4); x.lineTo(w, h * i / 4); } x.stroke();
        for (const [k, al, kal] of [[1, '70', 3], [0, 'ff', 5]]) { x.strokeStyle = r + al; x.lineWidth = kal; x.beginPath(); veri.olcum.forEach((o, i, t) => x.lineTo(t.length < 2 ? 0 : i / (t.length - 1) * w, h - 6 - o[k] / 100 * (h - 12))); x.stroke(); }
      }, 1000);
    },
    sayac() { const l = el('div'); ac('dar', bas('Geri sayım'), l, el('button', { className: 'ince', textContent: 'Hepsini iptal et', onclick: () => { C('sayacIptal'); kapat(); } })); canli(() => { const n = $('sayaclar').cloneNode(true); n.removeAttribute('id'); n.className = 'buyuksayac'; l.replaceChildren(n); }, 500); },
    takvim(kay = 0) {
      ay = kay; const n = new Date(), b = new Date(n.getFullYear(), n.getMonth() + ay, 1), son = new Date(b.getFullYear(), b.getMonth() + 1, 0).getDate(), bos = (b.getDay() + 6) % 7, git = (t, k) => el('button', { className: 'ince', textContent: t, onclick: () => B.takvim(k) });
      const gunler = Array.from({ length: son }, (_, i) => { const k = D.takvim.filter((z) => { const d = new Date(z.zaman); return d.getDate() === i + 1 && d.getMonth() === b.getMonth() && d.getFullYear() === b.getFullYear(); }); return el('div', { className: !ay && i + 1 === n.getDate() ? 'bugun' : '' }, el('b', { textContent: i + 1 }), ...k.slice(0, 3).map((z) => el('small', { textContent: z.baslik, title: uzun(z.zaman) }))); });
      ac('', bas(b.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })), el('div', { className: 'yan' }, git('Önceki ay', ay - 1), git('Bugün', 0), git('Sonraki ay', ay + 1)), el('div', { className: 'aylik' }, ...['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'].map((g) => el('span', { textContent: g })), ...Array.from({ length: bos }, () => el('span')), ...gunler));
    },
    kur() { const k = veri.kur; ac('dar', bas('Döviz kurları'), ...(k ? [el('p', { className: 'sonuk', textContent: `Merkez Bankası, ${k.tarih}. Bankaların kuru biraz farklı olur.` }), el('div', { className: 'dunya' }, ...[['USD', 'Dolar'], ['EUR', 'Euro'], ['GBP', 'Sterlin']].filter(([c]) => k[c]).map(([c, a]) => el('div', {}, el('span', { textContent: a }), el('b', { textContent: tl(k[c].satis) }), el('span', { textContent: 'Alış ' + tl(k[c].alis) })))), cevirici(k)] : [el('p', { textContent: 'Kur bilgisi alınamadı.' })])); },
    haber() { ac('', bas('Haberler'), ...(veri.haber?.length ? veri.haber.map((h, i) => el('button', { className: 'haberSatir', textContent: h.baslik, onclick: () => C('haberAc', i) })) : [el('p', { textContent: 'Haberler alınamadı. Ayarlar’dan haber adresini kontrol edin.' })])); },
    defter() {
      const yeni = el('input', { placeholder: 'Yeni liste adı', maxLength: 40, ariaLabel: 'Yeni liste adı' }), not = el('textarea', { rows: 3, placeholder: 'Not yazın', ariaLabel: 'Not' }); const yap = async (...a) => { await C('defter', ...a); B.defter(); };
      ac('', bas('Listeler ve notlar'), ...D.listeler.map((l) => { const g = el('input', { placeholder: 'Yeni madde', maxLength: 200, ariaLabel: l.ad + ' için yeni madde' }); return el('div', {}, el('div', { className: 'bas' }, el('h3', { textContent: l.ad }), l.maddeler.length ? null : el('button', { className: 'sonuk', textContent: 'Boş listeyi sil', style: 'margin-top:22px', onclick: () => yap('listeSil', l.ad) })), ...l.maddeler.map((m) => madde(m, () => B.defter(), true)), el('form', { className: 'yan', style: 'margin-top:8px', onsubmit: (e) => { e.preventDefault(); if (g.value.trim()) yap('ekle', l.ad, g.value); } }, g, el('button', { className: 'dolu', textContent: 'Ekle' }))); }),
        el('form', { className: 'yan', style: 'margin-top:20px', onsubmit: (e) => { e.preventDefault(); if (yeni.value.trim()) yap('ekle', yeni.value, ''); } }, yeni, el('button', { className: 'ince', textContent: 'Liste aç' })),
        el('h3', { textContent: 'Notlar' }), not, el('button', { className: 'dolu', textContent: 'Notu kaydet', style: 'margin:8px 0 14px', onclick: () => yap('not', not.value) }),
        ...D.notlar.map((n) => el('div', { className: 'kayit' }, el('span', { textContent: n.metin, style: 'white-space:pre-wrap;user-select:text' }), el('small', { textContent: uzun(n.tarih) }), el('button', { textContent: 'Sil', onclick: () => yap('notSil', n.id) }))));
    },
    web() { const w = veri.web; if (!w) return; ac('', bas(w.soru), el('div', { className: 'webCevap' }, ...bicim(w.cevap)), el('button', { className: 'ince', textContent: 'Yazıyı kopyala', style: 'margin-top:14px', onclick: (e) => { C('panoYaz', w.cevap); e.target.textContent = 'Kopyalandı'; } }), ...(w.kaynaklar.length ? [el('h3', { textContent: 'Kaynaklar' }), ...w.kaynaklar.map((k, i) => el('button', { className: 'haberSatir', textContent: k.ad, onclick: () => C('webAc', i) }))] : [])); },
    odak() { ac('dar', bas('Odaklanma'), el('p', { textContent: D.odak ? `${D.odak.tur} turun ${D.odak.i}. turundasınız. ${D.odak.mola ? 'Mola' : 'Çalışma'} süresi ${D.odak.dk} dakika.` : 'Odak bitti.' })); },
    kayit() { ac('dar', bas('Yaklaşanlar'), ...(D.takvim.length ? D.takvim.map((z) => { const e = el('div', { className: 'kayit' }, el('span', { textContent: z.baslik }), el('small', { textContent: uzun(z.zaman) }), el('button', { textContent: 'Sil', onclick: () => { C('kayitSil', z.id); e.remove(); } })); return e; }) : [el('p', { className: 'sonuk', textContent: 'Kayıt yok.' })])); },
  };
  const kaydet = () => { try { localStorage.setItem('duzen', JSON.stringify([...document.querySelectorAll('aside')].map((a) => [...a.children].map((s) => s.dataset.p)))); } catch { /* önemsiz */ } };
  function kur() {
    const yanlar = [...document.querySelectorAll('aside')];
    try { const d = JSON.parse(localStorage.getItem('duzen')); d?.forEach((l, i) => l.forEach((p) => { const s = document.querySelector(`[data-p="${CSS.escape(p)}"]`); if (s && yanlar[i]) yanlar[i].append(s); })); } catch { /* varsayılan düzen */ }
    setTimeout(() => document.body.classList.add('yerlesik'), 2600);
    document.querySelectorAll('[data-p]').forEach((s) => {
      s.tabIndex = 0; s.title = MOBIL ? '' : 'Büyütmek için tıklayın, taşımak için sürükleyin'; s.onkeydown = (e) => { if (e.key === 'Enter' && e.target === s) B[s.dataset.p](); };
      s.addEventListener('pointerdown', (e) => {
        if (e.button || e.target.closest('button,input,form,label')) return; const k = s.getBoundingClientRect(), bx = e.clientX, by = e.clientY; let g = null;
        const oynat = (v) => {
          if (MOBIL) return; // telefonda parmak kaydırma içindir
          if (document.body.classList.contains('kokpit')) { if (g || Math.hypot(v.clientX - bx, v.clientY - by) > 7) { g = { remove() {}, uc: 1 }; document.body.classList.add('tasiniyor'); kokpit.tasi(s, v.clientX - bx, v.clientY - by); } return; }
          if (!g) { if (Math.hypot(v.clientX - bx, v.clientY - by) < 7) return; document.body.classList.add('yerlesik', 'tasiniyor'); g = s.cloneNode(true); g.querySelectorAll('[id]').forEach((q) => q.removeAttribute('id')); g.className = 'golge'; g.style.width = k.width + 'px'; document.body.append(g); s.classList.add('yer'); }
          g.style.translate = `${k.x + v.clientX - bx}px ${k.y + v.clientY - by}px`;
          const y = yanlar.find((a) => { const r = a.getBoundingClientRect(); return v.clientX > r.x - 30 && v.clientX < r.right + 30; }); if (!y) return;
          const once = [...y.children].find((c) => { if (c === s || c.hidden) return false; const r = c.getBoundingClientRect(); return v.clientY < r.y + r.height / 2; }) || null;
          if (s.parentNode !== y || s.nextElementSibling !== once) y.insertBefore(s, once);
        };
        const birak = (v) => { removeEventListener('pointermove', oynat); removeEventListener('pointerup', birak); removeEventListener('pointercancel', birak); document.body.classList.remove('tasiniyor'); if (g?.uc) kokpit.birak(s); else if (g) { g.remove(); s.classList.remove('yer'); kaydet(); } else if (v.type === 'pointerup') B[s.dataset.p](); };
        addEventListener('pointermove', oynat); addEventListener('pointerup', birak); addEventListener('pointercancel', birak);
      });
    });
  }
  return { veri, olc, kur, madde, tl, ac: (p) => B[p]() };
})();
