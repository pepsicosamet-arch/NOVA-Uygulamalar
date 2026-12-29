const BOY = { youtube: ['YouTube', 1280, 720], kare: ['Kare gönderi', 1080, 1080], dikey: ['Dikey gönderi', 1080, 1350], hikaye: ['Hikâye ve Reels', 1080, 1920] };
const FONT = [['Unbounded', 'Kalın başlık'], ['Figtree', 'Sade'], ['Impact', 'Dar ve sert'], ['Georgia', 'Tırnaklı'], ['Arial Black', 'Dolgun'], ['Consolas', 'Daktilo']];
const Y = (m, x, y, b, o = {}) => ({ id: kimlik(), t: 'y', m, x, y, b, g: .86, f: 'Unbounded', kal: 800, r: '#ffffff', ko: '#000000', kk: 0, zr: '', don: 0, hiza: 'left', golge: false, ...o });
const Z = o => ({ tur: 'gecis', r1: '#2a1140', r2: '#0c0713', aci: 135, foto: '', zoom: 1, x: .5, y: .5, karart: 0, ...o });
const SABLON = [
  () => ({ zemin: Z({ r1: '#c81d3a', r2: '#4a0714' }), k: [Y('SON DAKİKA', .5, .22, .042, { zr: '#ffffff', r: '#c81d3a' }), Y('Buraya haber başlığını yaz', .5, .56, .082)] }),
  () => ({ zemin: Z({ r1: '#ffd21f', r2: '#ff9a00' }), k: [Y('BUNU KİMSE BİLMİYOR', .5, .48, .105, { r: '#17120a', f: 'Impact', kal: 400 })] }),
  () => ({ zemin: Z({ r1: '#3b2bd6', r2: '#0a0733' }), k: [Y('Yeni bölüm', .5, .2, .05, { r: '#9ff0ff', kal: 600 }), Y('Oyuna baştan başladım', .5, .56, .092, { golge: true })] }),
  () => ({ zemin: Z({ tur: 'renk', r1: '#f3efe6' }), k: [Y('Bugünün notu', .5, .24, .04, { r: '#8a4b2a', f: 'Georgia', kal: 400, hiza: 'center' }), Y('Az eşya, çok huzur', .5, .54, .08, { r: '#231a14', f: 'Georgia', kal: 700, hiza: 'center' })] }),
  () => ({ zemin: Z({ r1: '#0f8a5f', r2: '#04271c' }), k: [Y('%50 İNDİRİM', .5, .42, .125, { hiza: 'center' }), Y('Yalnızca bu hafta', .5, .72, .046, { hiza: 'center', zr: '#ffe14d', r: '#04271c' })] }),
  () => ({ zemin: Z({ tur: 'renk', r1: '#08080a' }), k: [Y('NASIL YAPILIR?', .5, .3, .045, { r: '#ff5d8f', f: 'Figtree' }), Y('5 dakikada kendi programın', .5, .58, .086)] }),
];
let P, sec = null, gecmis = [], son = '';
const R = new Map(), tuval = $('#tuval');
const resim = s => { let i = R.get(s); if (!i) { i = new Image(); i.onload = ciz; i.src = s; R.set(s, i); } return i.complete && i.naturalWidth ? i : null; };
const kayitla = gecikme(() => cagir('yaz', 'kapak', P).catch(e => bildir(e.message, 1)), 500);
function degisti(gec = true) { const y = JSON.stringify(P); if (gec && y !== son) { if (son) gecmis.push(son); gecmis = gecmis.slice(-40); } son = y; $('#geri').disabled = !gecmis.length; ciz(); katmanlar(); kayitla(); }
const degistiYavas = gecikme(() => degisti(), 350);
function satirlar(c, m, en) { const r = []; for (const p of m.split('\n')) { let s = ''; for (const k of p.split(' ')) { const y = s ? s + ' ' + k : k; if (s && c.measureText(y).width > en) { r.push(s); s = k; } else s = y; } r.push(s); } return r; }
function olc(c, k, W, H) {
  if (k.t === 'r') { const i = resim(k.src), w = k.b * W; return { w, h: i ? w * i.naturalHeight / i.naturalWidth : w }; }
  const px = k.b * Math.min(W * 1.15, H * 1.5); c.font = `${k.kal} ${px}px "${k.f}", "Segoe UI", sans-serif`; const s = satirlar(c, k.m, k.g * W), w = k.hiza === 'center' ? Math.max(...s.map(x => c.measureText(x).width), 10) : k.g * W; return { px, s, w, h: s.length * px * 1.16 };
}
function katCiz(c, k, W, H) {
  const o = olc(c, k, W, H); c.save(); c.translate(k.x * W, k.y * H); c.rotate(k.don * Math.PI / 180);
  if (k.t === 'r') { const i = resim(k.src); if (i) { if (k.yuv) { c.beginPath(); c.roundRect(-o.w / 2, -o.h / 2, o.w, o.h, k.yuv * Math.min(o.w, o.h) / 2); c.clip(); } c.drawImage(i, -o.w / 2, -o.h / 2, o.w, o.h); } }
  else {
    c.textBaseline = 'middle'; c.textAlign = 'left'; c.lineJoin = 'round';
    o.s.forEach((s, n) => { const g = c.measureText(s).width, x = k.hiza === 'center' ? -g / 2 : k.hiza === 'right' ? o.w / 2 - g : -o.w / 2, y = -o.h / 2 + (n + .5) * o.px * 1.16;
      if (k.zr && s) { c.fillStyle = k.zr; c.fillRect(x - o.px * .28, y - o.px * .6, g + o.px * .56, o.px * 1.17); }
      if (k.golge) { c.shadowColor = '#000b'; c.shadowBlur = o.px * .22; c.shadowOffsetY = o.px * .06; }
      if (k.kk) { c.strokeStyle = k.ko; c.lineWidth = o.px * k.kk / 100; c.strokeText(s, x, y); c.shadowColor = 'transparent'; }
      c.fillStyle = k.r; c.fillText(s, x, y); c.shadowColor = 'transparent'; });
  }
  c.restore();
}
function boya(c, p, W, H) {
  const z = p.zemin; c.clearRect(0, 0, W, H);
  if (z.tur === 'gecis') { const a = z.aci * Math.PI / 180, l = (Math.abs(W * Math.cos(a)) + Math.abs(H * Math.sin(a))) / 2, g = c.createLinearGradient(W / 2 - Math.cos(a) * l, H / 2 - Math.sin(a) * l, W / 2 + Math.cos(a) * l, H / 2 + Math.sin(a) * l); g.addColorStop(0, z.r1); g.addColorStop(1, z.r2); c.fillStyle = g; } else c.fillStyle = z.r1;
  c.fillRect(0, 0, W, H);
  if (z.tur === 'foto' && z.foto) { const i = resim(z.foto); if (i) { const k = Math.max(W / i.naturalWidth, H / i.naturalHeight) * z.zoom, w = i.naturalWidth * k, h = i.naturalHeight * k; c.drawImage(i, (W - w) * z.x, (H - h) * z.y, w, h); } if (z.karart) { c.fillStyle = `rgba(0,0,0,${z.karart})`; c.fillRect(0, 0, W, H); } }
  p.k.forEach(k => katCiz(c, k, W, H));
}
const secili = () => P.k.find(k => k.id === sec);
function ciz() {
  const [, W, H] = BOY[P.boy]; if (tuval.width !== W || tuval.height !== H) { tuval.width = W; tuval.height = H; }
  const c = tuval.getContext('2d'); boya(c, P, W, H); const k = secili();
  if (k) { const o = olc(c, k, W, H), b = 10; c.save(); c.translate(k.x * W, k.y * H); c.rotate(k.don * Math.PI / 180); c.lineWidth = 4; c.strokeStyle = '#000'; c.strokeRect(-o.w / 2 - b, -o.h / 2 - b, o.w + 2 * b, o.h + 2 * b); c.lineWidth = 2; c.strokeStyle = '#fff'; c.strokeRect(-o.w / 2 - b, -o.h / 2 - b, o.w + 2 * b, o.h + 2 * b); c.fillStyle = '#ff5d8f'; c.beginPath(); c.arc(o.w / 2 + b, o.h / 2 + b, 15, 0, 7); c.fill(); c.stroke(); c.restore(); }
}
function boylar() { $('#boylar').innerHTML = Object.entries(BOY).map(([k, [a]]) => `<button data-i="boy/${k}"${k === P.boy ? ' aria-current="true"' : ''}>${a}</button>`).join(''); }
function katmanlar() { $('#katmanlar').innerHTML = `<div><button data-i="sec/"${sec ? '' : ' aria-pressed="true"'}>Arka plan</button></div>` + [...P.k].reverse().map(k => `<div><button data-i="sec/${k.id}"${k.id === sec ? ' aria-pressed="true"' : ''}>${k.t === 'r' ? 'Resim' : kac(k.m.slice(0, 40)) || 'Boş yazı'}</button><button data-i="one/${k.id}" title="Öne getir" aria-label="Öne getir">↑</button></div>`).join(''); }
const kay = (ad, a, d, en, boy, adim = 1) => `<label>${ad}<input type="range" data-a="${a}" min="${en}" max="${boy}" step="${adim}" value="${d}"></label>`;
const renk = (ad, a, d) => `<label class="renk"><input type="color" data-a="${a}" value="${d}">${ad}</label>`;
function ayarlar() {
  const k = secili(), z = P.zemin;
  $('#sag').innerHTML = !k ? `<h3>Arka plan</h3><div class="uc">${[['renk', 'Renk'], ['gecis', 'Geçiş'], ['foto', 'Fotoğraf']].map(([a, b]) => `<button data-i="zemin/${a}" aria-pressed="${z.tur === a}">${b}</button>`).join('')}</div>` +
    (z.tur === 'foto' ? `<button data-i="foto">Fotoğraf seç</button>${z.foto ? kay('Yakınlık', 'zoom', z.zoom, 1, 3, .01) + kay('Yatay konum', 'x', z.x, 0, 1, .01) + kay('Dikey konum', 'y', z.y, 0, 1, .01) + kay('Karartma', 'karart', z.karart, 0, .85, .01) : ''}` : renk('Renk', 'r1', z.r1) + (z.tur === 'gecis' ? renk('İkinci renk', 'r2', z.r2) + kay('Yön', 'aci', z.aci, 0, 360) : ''))
    : k.t === 'r' ? `<h3>Resim</h3>${kay('Boyut', 'b', k.b, .04, 1.6, .005)}${kay('Köşe yuvarlaklığı', 'yuv', k.yuv || 0, 0, 1, .01)}${kay('Döndür', 'don', k.don, -180, 180)}<button data-i="sil">Sil</button>`
    : `<h3>Yazı</h3><textarea data-a="m" rows="3" aria-label="Yazı">${kac(k.m)}</textarea><label>Yazı tipi<select data-a="f">${FONT.map(([f, a]) => `<option value="${f}"${f === k.f ? ' selected' : ''}>${a}</option>`).join('')}</select></label>${kay('Boyut', 'b', k.b, .02, .26, .001)}${kay('Satır genişliği', 'g', k.g, .2, 1, .01)}<div class="uc">${[['left', 'Sola'], ['center', 'Ortala'], ['right', 'Sağa']].map(([a, b]) => `<button data-i="hiza/${a}" aria-pressed="${k.hiza === a}">${b}</button>`).join('')}</div>${renk('Yazı rengi', 'r', k.r)}<label class="kutu"><input type="checkbox" data-a="zrvar"${k.zr ? ' checked' : ''}>Arkasına renkli bant</label>${k.zr ? renk('Bant rengi', 'zr', k.zr) : ''}${kay('Kenar çizgisi', 'kk', k.kk, 0, 40)}${k.kk ? renk('Çizgi rengi', 'ko', k.ko) : ''}<label class="kutu"><input type="checkbox" data-a="golge"${k.golge ? ' checked' : ''}>Gölge</label>${kay('Döndür', 'don', k.don, -45, 45)}<div class="uc"><button data-i="kopya">Çoğalt</button><button data-i="sil">Sil</button></div>`;
}
$('#sag').addEventListener('input', e => { const a = e.target.dataset.a, h = secili() || P.zemin; if (!a) return; const v = e.target.type === 'range' ? Number(e.target.value) : e.target.type === 'checkbox' ? e.target.checked : e.target.value;
  if (a === 'zrvar') { h.zr = v ? '#ffffff' : ''; if (v && h.r === '#ffffff') h.r = '#17120a'; ayarlar(); } else { const yeni = a === 'kk' && !!h.kk !== !!v; h[a] = v; if (yeni) { ayarlar(); $('[data-a=kk]').focus(); } } ciz(); degistiYavas(); });
const sirala = y => { sec = y; katmanlar(); ayarlar(); ciz(); };
islemler({
  boy: b => { P.boy = b; boylar(); degisti(); }, sec: i => sirala(i || null),
  one: i => { const k = P.k.find(x => x.id === i); P.k = P.k.filter(x => x !== k).concat(k); degisti(); },
  sablon: i => { const b = P.boy, s = SABLON[i](); const r = P.k.filter(k => k.t === 'r'); P = { boy: b, ...s, k: [...s.k, ...r] }; sirala(null); degisti(); },
  yazi: () => { const k = Y('Yeni yazı', .5, .5, .08, { hiza: 'center' }); P.k.push(k); sirala(k.id); degisti(); $('#sag textarea').select(); },
  resim: async () => { const d = await dosyaSec('image/*'); if (!d) return; const s = await resimAl(d, 1600, 'image/png'), k = { id: kimlik(), t: 'r', src: s, x: .5, y: .5, b: .3, don: 0, yuv: 0 }; P.k.push(k); sirala(k.id); degisti(); },
  foto: async () => { const d = await dosyaSec('image/*'); if (!d) return; P.zemin.foto = await resimAl(d, 2400); if (!P.zemin.karart) P.zemin.karart = .35; degisti(); ayarlar(); },
  zemin: async t => { P.zemin.tur = t; degisti(); ayarlar(); }, hiza: h => { secili().hiza = h; degisti(); ayarlar(); },
  kopya: () => { const k = { ...secili(), id: kimlik() }; k.y = Math.min(.95, k.y + .08); P.k.push(k); sirala(k.id); degisti(); },
  sil: () => { P.k = P.k.filter(k => k.id !== sec); sirala(null); degisti(); },
  geri: () => { if (!gecmis.length) return; son = gecmis.pop(); P = JSON.parse(son); if (!secili()) sec = null; $('#geri').disabled = !gecmis.length; boylar(); sirala(sec); kayitla(); },
  kaydet: async () => { const [a, W, H] = BOY[P.boy], c = document.createElement('canvas'); c.width = W; c.height = H; boya(c.getContext('2d'), P, W, H);
    let k = .95, v; do { v = c.toDataURL('image/jpeg', k).split(',')[1]; k -= .07; } while (v.length * .75 > 2e6 && k > .4); // YouTube en çok 2 MB kabul eder
    const y = await cagir('kaydet', { ad: `${a} kapağı.jpg`, tur: ['JPG resim', 'jpg'], b64: v }); if (y) { bildir('Kaydedildi'); cagir('goster', y); } },
});
const yer = e => { const r = tuval.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * tuval.width, (e.clientY - r.top) / r.height * tuval.height]; };
function vur(k, x, y) { const W = tuval.width, H = tuval.height, o = olc(tuval.getContext('2d'), k, W, H), a = -k.don * Math.PI / 180, dx = x - k.x * W, dy = y - k.y * H, u = dx * Math.cos(a) - dy * Math.sin(a), v = dx * Math.sin(a) + dy * Math.cos(a); return { ic: Math.abs(u) < o.w / 2 + 14 && Math.abs(v) < o.h / 2 + 14, tut: Math.hypot(u - o.w / 2 - 10, v - o.h / 2 - 10) < 30 }; }
let su = null;
tuval.onpointerdown = e => { const [x, y] = yer(e); let k = secili(), m = k && vur(k, x, y); if (m && m.tut) su = { m: 'b', k, b: k.b, u: Math.hypot(x - k.x * tuval.width, y - k.y * tuval.height) };
  else { if (!(m && m.ic)) k = [...P.k].reverse().find(q => vur(q, x, y).ic); if (k?.id !== sec) sirala(k ? k.id : null); if (k) su = { m: 't', k, x: k.x - x / tuval.width, y: k.y - y / tuval.height }; } if (su) tuval.setPointerCapture(e.pointerId); };
tuval.onpointermove = e => { if (!su) return; const [x, y] = yer(e), k = su.k; if (su.m === 't') { k.x = x / tuval.width + su.x; k.y = y / tuval.height + su.y; if (Math.abs(k.x - .5) < .012) k.x = .5; if (Math.abs(k.y - .5) < .012) k.y = .5; } else k.b = Math.min(k.t === 'r' ? 1.6 : .26, Math.max(.02, su.b * Math.hypot(x - k.x * tuval.width, y - k.y * tuval.height) / su.u)); ciz(); };
tuval.onpointerup = tuval.onpointercancel = () => { if (su) { su = null; degisti(); ayarlar(); } };
addEventListener('keydown', e => { if (e.ctrlKey && e.key.toLowerCase() === 'z' && !/TEXTAREA|INPUT/.test(e.target.tagName)) { e.preventDefault(); $('#geri').click(); } const k = secili(); if (!k || e.target !== tuval) return; const o = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (o) { e.preventDefault(); k.x += o[0] * .005; k.y += o[1] * .005; ciz(); degistiYavas(); } if (e.key === 'Delete') $('[data-i=sil]')?.click(); });
(async () => {
  await Promise.all(['800 40px Unbounded', '600 40px Unbounded', '800 40px Figtree'].map(f => document.fonts.load(f, 'AğışİŞ')));
  P = await cagir('oku', 'kapak').catch(e => (bildir(e.message, 1), null)) || { boy: 'youtube', ...SABLON[0]() };
  SABLON.forEach((s, i) => { const b = document.createElement('button'), c = document.createElement('canvas'); c.width = 320; c.height = 180; b.dataset.i = 'sablon/' + i; b.setAttribute('aria-label', 'Şablon ' + (i + 1)); b.append(c); boya(c.getContext('2d'), s(), 320, 180); $('#sablonlar').append(b); });
  boylar(); sirala(null); degisti(false);
})();
