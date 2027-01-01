const ada = $('#ada'), govde = $('#govde'); let D = { durum: {}, radyo: {}, muzik: null }, acik = false, sekme = 'ana', fareIcinde = false, z1, z2, zH, haberler = [], mT = 0, tutuluyor = false, sesZ;
const SEK = [['ana', 'Ana'], ['takvim', 'Takvim'], ['raf', 'Dosya rafı'], ['not', 'Notlar'], ['sayac', 'Sayaç'], ['yz', 'Yapay zekâ']], BOYLAR = { ana: 306, takvim: 346, raf: 290, not: 320, sayac: 250, yz: 400 };
const iki = n => String(n).padStart(2, '0'), ses = () => { try { const c = new AudioContext(), t = c.currentTime; [660, 880].forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t + i * .16); g.gain.linearRampToValueAtTime(.16, t + i * .16 + .02); g.gain.exponentialRampToValueAtTime(.001, t + i * .16 + .5); o.connect(g).connect(c.destination); o.start(t + i * .16); o.stop(t + i * .16 + .55); }); setTimeout(() => c.close(), 1200); } catch {} };

// ---- boyut ve açılıp kapanma
function olc() {
  const muz = D.muzik?.cal || say.bit, ince = A.ince && !acik && !fareIcinde && !haberler.length && !say.bit; ada.classList.toggle('ince', !!ince);
  const [w, h] = acik ? [640, BOYLAR[sekme]] : haberler.length ? [380, 44] : ince ? [150, 7] : [muz || D.durum.pil >= 0 ? 232 : 150, 32];
  ada.style.setProperty('--en', w + 'px'); ada.style.setProperty('--boy', h + 'px'); const x = (innerWidth - w) / 2; cagir('alan', 'ada', [[x - 4, 0, w + 8, h + 4]]);
}
function ac(s) { if (s) sekme = s; if (acik) { ciz(); return; } acik = true; ada.classList.add('acik'); $('#panel').hidden = false; ciz(); }
function kapat() { if (!acik) return; acik = false; ada.classList.remove('acik'); $('#panel').hidden = true; document.activeElement?.blur(); mT = performance.now(); olc(); kapaliCiz(); }
nova.dinle('fare', i => { fareIcinde = i; clearTimeout(z1); clearTimeout(z2); if (i) { if (A.acilis === 'uzerine' && !acik) z1 = setTimeout(() => ac(), 160); olc(); } else { z2 = setTimeout(() => { if (!tutuluyor && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) kapat(); }, 420); if (!acik) olc(); } });
nova.dinle('odakgitti', () => { if (!fareIcinde) kapat(); }); nova.dinle('ackapa', () => acik ? kapat() : ac());
$('#kapali').onclick = () => ac(); addEventListener('keydown', e => { if (e.key === 'Escape') kapat(); });
nova.dinle('belir', (s, m, sesli) => { haberler.push([s, m]); if (sesli) ses(); if (haberler.length === 1) haberGoster(); });
function haberGoster() { const h = haberler[0]; ada.classList.toggle('haberli', !!h); if (h) { $('#haber').innerHTML = ik(h[0]) + `<span>${kac(h[1])}</span>`; zH = setTimeout(() => { haberler.shift(); haberGoster(); }, 4200); } olc(); }

// ---- kapalı hâl
function kapaliCiz() {
  if (acik) return; const t = new Date(), d = D.durum, m = D.muzik; $('#orta').textContent = `${iki(t.getHours())}.${iki(t.getMinutes())}`;
  const sol = m?.cal ? (m.kapak ? `<img src="${m.kapak}" alt="">` : ik('muzik')) : '<i class="nokta"></i>', sag = say.bit ? `<b class="sayi">${sayYaz()}</b>` : m?.cal ? '<span class="eq"><i></i><i></i><i></i></span>' : d.pil >= 0 ? (d.sarj ? ik('sarj') : '') + `%${d.pil}` : '';
  if ($('#solu').dataset.h !== sol) { $('#solu').innerHTML = sol; $('#solu').dataset.h = sol; } if ($('#sagi').dataset.h !== sag) { $('#sagi').innerHTML = sag; $('#sagi').dataset.h = sag; }
}

// ---- sayfalar
function ciz() {
  const t = new Date(); $('#sekme').innerHTML = SEK.map(([k, a]) => `<button data-i="sekme/${k}" title="${a}" aria-label="${a}"${k === sekme ? ' aria-current="true"' : ''}>${ik(k)}<span>${a}</span></button>`).join('') + `<b>${t.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })}</b>`;
  olc(); return S[sekme]();
}
const yerYaz = () => { const m = D.muzik; if (!m?.sure) return 0; return Math.min(100, (m.yer + (m.cal ? (Date.now() - m.al) / 1000 : 0)) / m.sure * 100); };
let ay = null, secGun = gunAnahtar(Date.now()), takvim = [], notlar = [], secNot = '', soh = [], bekliyor = false;
const S = {
  ana() {
    const m = D.muzik, d = D.durum, r = D.radyo, k = (i, ad, ic, p, kap) => `<button data-i="${i}"${p == null ? '' : ` aria-pressed="${p}"`}${kap ? ' disabled' : ''}>${ik(ic)}${ad}</button>`;
    const sur = (id, ic, v, t) => `<div class="sur"><button class="yuv" data-i="${t}" aria-label="${id === 'ses' ? 'Sesi kapat ya da aç' : 'Parlaklık'}">${ik(ic)}</button><input type="range" id="k-${id}" min="${id === 'ses' ? 0 : 5}" max="100" value="${Math.max(0, v)}" style="--v:${Math.max(0, v)}%" aria-label="${id === 'ses' ? 'Ses' : 'Parlaklık'}"${v < 0 ? ' disabled' : ''}><b class="sayi">${v < 0 ? '' : v}</b></div>`;
    govde.innerHTML = `<div class="ana2"><div class="calan">${m?.kapak ? `<img src="${m.kapak}" alt="">` : `<div class="bosk">${ik('muzik')}</div>`}<h3>${kac(m?.ad || 'Çalan bir şey yok')}</h3><p>${kac(m ? m.kim : 'Müzik ya da video açınca burada görünür')}</p><div class="ilerle"><i id="ile" style="width:${yerYaz()}%"></i></div><div class="tus"><button class="yuv" data-i="muzik/geri" aria-label="Önceki"${m ? '' : ' disabled'}>${ik('geri')}</button><button class="yuv ana" data-i="muzik/cal" aria-label="${m?.cal ? 'Duraklat' : 'Çal'}"${m ? '' : ' disabled'}>${ik(m?.cal ? 'dur' : 'cal')}</button><button class="yuv" data-i="muzik/ileri" aria-label="Sonraki"${m ? '' : ' disabled'}>${ik('ileri')}</button></div></div>
<div class="kum"><div class="dugmeler">${k('wifi', 'Wi-Fi', 'wifi', r.wifi === 'acik', r.wifi === 'yok')}${k('bt', 'Bluetooth', 'bt', r.bt === 'acik', r.bt === 'yok')}${k('ekran', 'Ekran al', 'ekran')}${k('kilit', 'Kilitle', 'kilit')}${k('ayar', 'Ayarlar', 'ayar')}${k('sekme/yz', 'Yapay zekâ', 'yz')}</div>${sur('ses', d.sessiz ? 'sessiz' : 'ses', d.ses, 'sessiz')}${d.parlak >= 0 ? sur('parlak', 'parlak', d.parlak, 'bos') : ''}</div></div>`;
    for (const id of ['ses', 'parlak']) { const g = $('#k-' + id); if (g) { g.oninput = () => { tutuluyor = true; g.nextElementSibling.textContent = g.value; g.style.setProperty('--v', g.value + '%'); clearTimeout(sesZ); sesZ = setTimeout(() => cagir(id, +g.value), 40); }; g.onchange = () => { setTimeout(() => { tutuluyor = false; }, 900); g.blur(); }; } }
  },
  async takvim() {
    takvim = await cagir('takvim'); if (sekme !== 'takvim') return; ay = ay || new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const bas = new Date(ay); bas.setDate(1 - (ay.getDay() + 6) % 7); const bugun = gunAnahtar(Date.now()); let g = '';
    for (let i = 0; i < 42; i++) { const d = new Date(bas.getFullYear(), bas.getMonth(), bas.getDate() + i), k = gunAnahtar(d); g += `<button class="g${d.getMonth() !== ay.getMonth() ? ' diger' : ''}${k === bugun ? ' bugun' : ''}${takvim.some(e => e.gun === k) ? ' var' : ''}" data-i="gun/${k}" aria-pressed="${k === secGun}">${d.getDate()}</button>`; }
    const l = takvim.filter(e => e.gun === secGun).sort((a, b) => a.saat.localeCompare(b.saat));
    govde.innerHTML = `<div class="iki2"><div class="ay"><div class="ust"><h3>${ay.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })}</h3><button class="yuv" data-i="ay/-1" aria-label="Önceki ay">${ik('sol')}</button><button class="yuv" data-i="ay/1" aria-label="Sonraki ay">${ik('sag')}</button></div>${['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map(x => `<small>${x}</small>`).join('')}${g}</div>
<div class="gun"><h3>${new Date(secGun + 'T12:00').toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })}</h3><div class="lis">${l.map(e => `<div class="oge"><b>${kac(e.saat)}</b><span title="${kac(e.ad)}">${kac(e.ad)}</span><button class="yuv" data-i="tsil/${kac(e.id)}" aria-label="Sil">${ik('sil')}</button></div>`).join('') || '<p class="mute">Bu gün boş. Saat yazarsan vakti gelince çentikte haber verir.</p>'}</div><form id="tf"><input type="time" id="ts" aria-label="Saat"><input id="ta" placeholder="Ne var?" aria-label="Ne var?" maxlength="200" autocomplete="off"><button class="ana yuv" aria-label="Ekle">${ik('arti')}</button></form></div></div>`;
    $('#tf').onsubmit = dene(async e => { e.preventDefault(); const ad = $('#ta').value.trim(), saat = $('#ts').value; if (!ad) return $('#ta').focus(); await cagir('takvimYaz', [...takvim, { id: kimlik(), gun: secGun, saat, ad }]); await S.takvim(); $('#ta').focus(); });
  },
  async raf() {
    const l = await cagir('rafListe'); if (sekme !== 'raf') return;
    govde.innerHTML = `<div class="rafl">${l.length ? `<div class="dos">${l.map(d => `<div class="dosya" draggable="true" data-yol="${kac(d.yol)}" title="${kac(d.ad)}">${d.simge ? `<img src="${d.simge}" alt="" draggable="false">` : ik('not')}<span>${kac(d.ad)}</span><button aria-label="Raftan çıkar">${ik('sil')}</button></div>`).join('')}</div><div class="alt"><small>Çift tıkla aç, sürükleyip istediğin yere bırak. Dosyalar yerinden oynamaz.</small><button data-i="rtemiz">Rafı boşalt</button></div>` : `<div class="orta" style="flex:1">${ik('raf')}<h3>Dosyalarını buraya sürükle</h3><p>Elindekini burada beklet, sonra başka bir klasöre ya da programa sürükle.</p></div>`}</div>`;
    $$('.dosya').forEach(e => { const y = e.dataset.yol; e.ondragstart = v => { v.preventDefault(); cagir('rafTasi', y); }; e.ondblclick = dene(() => cagir('rafAc', y)); $('button', e).onclick = dene(async () => { await cagir('rafSil', y); S.raf(); }); });
  },
  async not() {
    notlar = await cagir('notlar'); if (sekme !== 'not') return; if (!notlar.some(n => n.id === secNot)) secNot = notlar[0]?.id || ''; const n = notlar.find(x => x.id === secNot);
    govde.innerHTML = `<div class="notl"><div class="gun"><button data-i="nyeni">Yeni not</button><div class="nl">${notlar.map(x => `<button data-i="nsec/${x.id}" aria-pressed="${x.id === secNot}">${kac(x.m.trim().split('\n')[0].slice(0, 60) || 'Boş not')}</button>`).join('')}</div></div>${n ? `<div class="yn"><textarea id="nm" placeholder="Yazmaya başla" aria-label="Not">${kac(n.m)}</textarea><footer><button data-i="nkopya">Kopyala</button><button data-i="nsil">Sil</button></footer></div>` : '<div class="orta"><h3>Henüz not yok</h3><p>Aklına geleni yaz, kendiliğinden kaydedilir.</p></div>'}</div>`;
    const g = $('#nm'); if (g) { const kay = gecikme(() => cagir('notYaz', notlar), 300); g.oninput = () => { n.m = g.value; const b = $('.nl [aria-pressed=true]'); if (b) b.textContent = n.m.trim().split('\n')[0].slice(0, 60) || 'Boş not'; kay(); }; g.onblur = () => cagir('notYaz', notlar); }
  },
  sayac() { govde.innerHTML = `<div class="say"><strong id="sy">${say.bit || say.kalan ? sayYaz() : '00.00'}</strong><div>${say.bit || say.kalan ? `<button class="ana" data-i="sdur">${say.bit ? 'Duraklat' : 'Devam et'}</button><button data-i="ssifir">Sıfırla</button>` : [1, 5, 10, 25, 45, 60].map(x => `<button data-i="sbas/${x}">${x} dk</button>`).join('')}</div></div>`; },
  async yz() {
    const v = await cagir('yzVar'); if (sekme !== 'yz') return;
    if (!v) { govde.innerHTML = `<div class="orta">${ik('yz')}<h3>Yapay zekâyı bağla</h3><p>Google’dan ücretsiz bir Gemini anahtarı al, ayarlara yapıştır. Anahtar yalnızca bu bilgisayarda şifreli durur.</p><button class="ana" data-i="ayar">Ayarları aç</button></div>`; return; }
    const once = $('#sm')?.value || ''; govde.innerHTML = `<div class="soh"><div class="ak">${soh.map(m => `<div class="m${m.ben ? ' ben' : ''}${m.hata ? ' ht' : ''}">${kac(m.metin)}</div>`).join('') || '<div class="orta" style="flex:1"><h3>Bir şey sor</h3><p>Ekranımı da gönder’i seçersen o an ekranında ne varsa ona bakarak yanıtlar.</p></div>'}${bekliyor ? '<div class="m">Düşünüyor…</div>' : ''}</div><label class="kutu"><input type="checkbox" id="se"> Ekranımı da gönder</label><form id="sf"><input id="sm" placeholder="Sorunu yaz" aria-label="Soru" autocomplete="off"><button class="ana"${bekliyor ? ' disabled' : ''}>Sor</button>${soh.length ? '<button type="button" data-i="yzsil">Temizle</button>' : ''}</form></div>`;
    const k = $('.ak'); k.scrollTop = k.scrollHeight; $('#sm').value = once; $('#sm').focus();
    $('#sf').onsubmit = async e => { e.preventDefault(); const t = $('#sm').value.trim(), ek = $('#se').checked; if (!t || bekliyor) return; $('#sm').value = ''; soh.push({ ben: true, metin: t }); bekliyor = true; await S.yz(); try { soh.push({ metin: await cagir('yzSor', soh.filter(m => !m.hata), ek) }); } catch (h) { soh.push({ metin: h.message, hata: true }); } bekliyor = false; if (sekme === 'yz' && acik) S.yz(); else belirYerel('yz', 'Yapay zekâ yanıtladı'); };
  },
};
const belirYerel = (s, m) => { haberler.push([s, m]); if (haberler.length === 1) haberGoster(); };
const say = { bit: 0, kalan: 0 }, sayYaz = () => { const s = Math.max(0, Math.ceil((say.bit ? say.bit - Date.now() : say.kalan) / 1000)); return `${iki(Math.floor(s / 60))}.${iki(s % 60)}`; };
islemler({
  sekme: k => { sekme = k; ciz(); }, muzik: a => cagir('muzik', a), wifi: () => cagir('wifi', D.radyo.wifi !== 'acik'), bt: () => cagir('bt', D.radyo.bt !== 'acik'), sessiz: () => cagir('sessiz', !D.durum.sessiz), ekran: () => { kapat(); return cagir('ekranAl'); }, kilit: () => { kapat(); return cagir('kilitle'); }, ayar: () => { kapat(); return cagir('ayarAc'); },
  ay: n => { ay = new Date(ay.getFullYear(), ay.getMonth() + +n, 1); return S.takvim(); }, gun: k => { secGun = k; const d = new Date(k + 'T12:00'); ay = new Date(d.getFullYear(), d.getMonth(), 1); return S.takvim(); }, tsil: async id => { await cagir('takvimYaz', takvim.filter(e => e.id !== id)); return S.takvim(); },
  rtemiz: async () => { await cagir('rafSil', ''); return S.raf(); }, nyeni: async () => { secNot = kimlik(); await cagir('notYaz', [{ id: secNot, m: '' }, ...notlar]); await S.not(); $('#nm').focus(); }, nsec: id => { secNot = id; return S.not(); }, nkopya: () => cagir('kopyala', $('#nm').value), nsil: async () => { $('#nm').onblur = null; await cagir('notYaz', notlar.filter(n => n.id !== secNot)); return S.not(); },
  sbas: d => { say.bit = Date.now() + d * 6e4; say.kalan = 0; S.sayac(); }, sdur: () => { if (say.bit) { say.kalan = say.bit - Date.now(); say.bit = 0; } else { say.bit = Date.now() + say.kalan; say.kalan = 0; } S.sayac(); }, ssifir: () => { say.bit = say.kalan = 0; S.sayac(); }, yzsil: () => { soh = []; return S.yz(); },
});
// dosya sürükleyince raf açılır
let sz; addEventListener('dragover', e => { if (![...e.dataTransfer.types].includes('Files')) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; if (!acik || sekme !== 'raf') ac('raf'); $('.rafl')?.classList.add('ustunde'); clearTimeout(sz); sz = setTimeout(() => $('.rafl')?.classList.remove('ustunde'), 200); });
addEventListener('drop', e => { e.preventDefault(); const y = [...e.dataTransfer.files].map(f => nova.yol(f)).filter(Boolean); if (y.length) cagir('rafEkle', y).then(() => ac('raf')); });

setInterval(() => { if (say.bit && Date.now() >= say.bit) { say.bit = say.kalan = 0; belirYerel('sayac', 'Süre doldu'); ses(); if (acik && sekme === 'sayac') S.sayac(); } kapaliCiz(); if (acik && sekme === 'sayac' && say.bit) $('#sy').textContent = sayYaz(); if (acik && sekme === 'ana' && $('#ile')) $('#ile').style.width = yerYaz() + '%'; }, 250);
for (const k of ['durum', 'radyo', 'muzik']) nova.dinle(k, v => { if (k === 'muzik' && v) v.al = Date.now(); D[k] = v; if (acik) { if (sekme === 'ana' && !tutuluyor) S.ana(); } else { kapaliCiz(); olc(); } });
nova.dinle('yz', () => { if (acik && sekme === 'yz') S.yz(); }); nova.dinle('ayar', a => { ayarla(a); mevsimBasla(); olc(); });

// ---- mevsim: kar, çiçek, yaprak, ateş böceği
let tane = [], mR = 0; const tuval = $('#mevsim'), c2 = tuval.getContext('2d');
function mevsimBasla() { cancelAnimationFrame(mR); c2.clearRect(0, 0, 9999, 9999); if (A.mevsim === 'yok' || matchMedia('(prefers-reduced-motion:reduce)').matches) return; tane = Array.from({ length: A.mevsim === 'atesbocegi' ? 18 : 34 }, () => ({ x: Math.random(), y: Math.random(), b: .5 + Math.random(), f: Math.random() * 6.3, d: Math.random() * 6.3 })); mevsimCiz(performance.now()); }
function mevsimCiz(t) {
  mR = requestAnimationFrame(mevsimCiz); if (!acik) { if (mT !== -1) { c2.clearRect(0, 0, 9999, 9999); mT = -1; } return; } const dt = Math.min(.05, mT > 0 ? (t - mT) / 1000 : 0); mT = t;
  const w = ada.clientWidth, h = ada.clientHeight, o = devicePixelRatio; if (tuval.width !== Math.round(w * o) || tuval.height !== Math.round(h * o)) { tuval.width = Math.round(w * o); tuval.height = Math.round(h * o); } c2.setTransform(o, 0, 0, o, 0, 0); c2.clearRect(0, 0, w, h); const m = A.mevsim, acikY = A.yuzey === 'acik';
  for (const p of tane) {
    p.f += dt; if (m === 'atesbocegi') { p.x += Math.sin(p.f * .7 + p.d) * dt * .02; p.y += Math.cos(p.f * .5 + p.d) * dt * .03; } else { p.y += dt * (m === 'kar' ? .07 : .09) * p.b; p.x += Math.sin(p.f + p.d) * dt * .03; } if (p.y > 1.05) { p.y = -.05; p.x = Math.random(); }
    c2.save(); c2.translate(p.x * w, p.y * h); c2.globalAlpha = m === 'atesbocegi' ? .15 + .55 * Math.max(0, Math.sin(p.f * 1.6 + p.d)) : .32;
    if (m === 'kar') { c2.fillStyle = acikY ? '#7fa6c9' : '#fff'; c2.beginPath(); c2.arc(0, 0, 1.4 * p.b + .6, 0, 7); c2.fill(); } else if (m === 'atesbocegi') { c2.fillStyle = acikY ? '#c98a00' : '#ffe27a'; c2.shadowColor = '#ffd24a'; c2.shadowBlur = 10; c2.beginPath(); c2.arc(0, 0, 1.8 * p.b, 0, 7); c2.fill(); }
    else { c2.rotate(p.f * .9 + p.d); c2.scale(p.b, p.b); c2.fillStyle = m === 'cicek' ? '#ff9ec2' : ['#e0762a', '#c9481f', '#dca032'][Math.floor(p.d) % 3]; c2.beginPath(); c2.moveTo(0, -6); c2.quadraticCurveTo(m === 'cicek' ? 6 : 5, 0, 0, 6); c2.quadraticCurveTo(m === 'cicek' ? -3 : -5, 0, 0, -6); c2.fill(); } c2.restore();
  }
}
(async () => { ayarla(await cagir('ayar')); const h = await cagir('hepsi'); for (const k of ['durum', 'radyo', 'muzik']) if (h[k]) D[k] = h[k]; if (D.muzik) D.muzik.al = Date.now(); mevsimBasla(); kapaliCiz(); olc(); })();
