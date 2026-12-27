'use strict';
// Hikâye modu: "Sessiz Kule" — beş bölüm, üç mini oyun, dört son. Bilgisayara ve verilere dokunmaz.
const Hikaye = (() => {
  // t: metin, k: konuşan, s: seçimler [yazı, hedef, etki], o: oyun [ad, başarınca, olmazsa]
  const H = {
    1: { b: 'Birinci bölüm: Gece nöbeti', sahne: 'dag', t: 'Spil Dağı’nın tepesindeki eski telsiz kulesinde gece nöbetindesin. Kule yıllardır yayın yapmıyor; görevin yalnızca ışıkların yandığını görmek.\n\nSaat 03.14’te ölü alıcının ibresi kıpırdıyor.', s: [['Alıcıya yaklaş', '1a'], ['Önce NOVA’ya sor', '1b', { guven: 1 }]] },
    '1a': { t: 'Hoparlörden kum gibi bir hışırtı geliyor. Hışırtının içinde bir düzen var: üç kısa, bir uzun. Sonra yine.', s: [['Frekansı ayarla', '1o']] },
    '1b': { t: 'NOVA: “Bu alıcının fişi 1987’de çekilmiş. Kayıtlara göre bağlı olduğu bir elektrik hattı yok. Yine de dinlemenizi öneririm. Merak ettim.”', s: [['Frekansı ayarla', '1o']] },
    '1o': { t: 'Dalgayı arkadaki soluk çizgiyle üst üste getir ve bir süre orada tut.', o: ['frekans', '2', '2'] },
    2: { b: 'İkinci bölüm: Ses', sahne: 'dalga', t: 'Hışırtı açılıyor ve bir kadın sesi duyuluyor:\n\n“Kule Üç, burası Nöbetçi Nermin. Rüzgâr sertleşti. Beni duyan var mı?”\n\nNöbet defterinde aynı isim var. Son kaydı 1987 kışından.', s: [['“Seni duyuyorum Nermin.”', '2a', { iz: 1 }], ['Cevap verme, dinle', '2b'], ['Konuşmayı kaydet', '2c', { kayit: 1 }]] },
    '2a': { t: '“Şükür! Hangi kuledesiniz?” diyor. Ona kendi kulenin adını söylüyorsun. Uzun bir sessizlik oluyor.\n\n“Orada şu anda ben oturuyorum” diyor.', s: [['Devam et', '3']] },
    '2b': { t: 'Kadın bekliyor. Sonra alçak sesle, kendi kendine konuşur gibi: “Demek yine kimse yok.”\n\nSes kesiliyor. Çayın soğumuş.', s: [['Devam et', '3']] },
    '2c': { t: 'Bant dönüyor. Kadın hava durumunu okuyor, sonra durup gülüyor: “Biri kayda aldı, değil mi? Bandın sesini duyuyorum.”', s: [['Devam et', '3', { iz: 1 }]] },
    3: { b: 'Üçüncü bölüm: DEMİR’in teklifi', sahne: 'kule', t: 'DEMİR: “Hesabı yaptım. Nermin’in fırtınası kırk dakika sonra kuleye varacak. Onun kırk dakikası. Ana hattı bana bağlarsan ona haber gönderebilirim.”\n\nNOVA: “Bunun bir bedeli var. DEMİR söylemiyor, ben söyleyeyim: hat yanarsa bir daha hiçbir sesi duyamayız.”', s: [['DEMİR’e güven, hattı bağla', '3a', { demir: 1 }], ['NOVA’yı dinle, hattı koru', '3b', { guven: 1 }]] },
    '3a': { t: 'DEMİR: “Güzel. Panoda bütün lambaların yanması gerek. Birine bastığında komşuları da değişir. Acele etme ama oyalanma.”', s: [['Panoyu aç', '3o']] },
    '3b': { t: 'NOVA: “Teşekkür ederim. Yedek hattı kuracağız. Yavaştır ama yanmaz. Panodaki bütün lambalar yanmalı.”', s: [['Panoyu aç', '3o']] },
    '3o': { t: 'Bir lambaya basınca o lamba ve bitişiğindekiler durum değiştirir. Dokuzunu da yak.', o: ['pano', '4', '4x'] },
    '4x': { t: 'Panodan kıvılcım çıkıyor. Lambaların yarısı yanıyor, yarısı sönük. Hat zayıf ama ayakta.\n\nÇAĞLA: “Olsun! Yarım ışık da ışıktır.”', s: [['Devam et', '4', { zayif: 1 }]] },
    4: { b: 'Dördüncü bölüm: Fırtına', sahne: 'firtina', t: 'Pencerede kar yok ama hoparlörde rüzgâr uğulduyor. Nermin’in sesi kesik kesik geliyor:\n\n“Kapı dondu… sığınağın kilidi beş tonla açılıyordu… sırasını unuttum…”\n\nDefterin arka sayfasında, solmuş mürekkeple bir ton sırası çizili.', s: [['Sırayı çal', '4o']] },
    '4o': { t: 'Işıkların sırasını izle, sonra aynı sırayla bas.', o: ['sira', '4a', '4b'] },
    '4a': { t: 'Hoparlörde ağır bir kilit sesi. Ayak sesleri. Bir kapı kapanıyor ve rüzgâr susuyor.\n\n“İçerideyim” diyor Nermin. “Sen kimsin?”', s: [['Adını söyle', '5', { kapi: 1, iz: 1 }], ['“Sadece nöbetçiyim.”', '5', { kapi: 1 }]] },
    '4b': { t: 'Tonlar karışıyor. Nermin bir süre dinliyor, sonra gülüyor:\n\n“Sırası bu değildi ama bana doğrusunu hatırlattın.”\n\nUzakta bir kilit açılıyor.', s: [['Devam et', '5', { kapi: 1 }]] },
    5: { b: 'Beşinci bölüm: Sabah', sahne: 'safak', t: 'Doğu aydınlanıyor. İbre yavaşça sıfıra iniyor. Hattı bir kez daha kullanabilirsin.\n\nNe yapıyorsun?', s: [['Nermin’e bugünü anlat', 'son1'], ['Hattı açık bırak', 'son2'], ['Alıcının fişini bul ve çek', 'son3']] },
    son1: { son: 1, sahne: 'safak', t: (d) => d.iz ? 'Ona Manisa’nın bugününü, ovadaki ışıkları anlatıyorsun. Sonra hat kapanıyor.\n\nÖğleyin kuleye yaşlı bir kadın çıkıyor. Elinde iki bardak çay var.\n\n“Kırk yıldır bu nöbeti bekliyorum” diyor. “Adını o gece deftere yazmıştım.”\n\nSon: İki bardak çay' : 'Anlatıyorsun ama ona adını hiç söylemediğin için karşındaki kim olduğunu bilemiyor.\n\n“Güzelmiş” diyor. “Bir gün görürüm.”\n\nDefterin son sayfasında yeni bir satır var: “Bu gece biri bana sabahı anlattı.”\n\nSon: İmzasız satır' },
    son2: { son: 1, sahne: 'kule', t: (d) => d.demir ? 'Hat ısınıyor. DEMİR ilk kez yavaş konuşuyor: “Burada kalıp onu dinleyeceğim. Biri dinlemeli.”\n\nErtesi gece kuleden geçenler iki kişinin sohbet ettiğini duyuyor. İçeride kimse yok.\n\nSon: Kuledeki DEMİR' : 'Yedek hat cılız ama sabırlı. Her gece 03.14’te ibre kıpırdıyor.\n\nBazen Nermin, bazen başka nöbetçiler. NOVA hepsine aynı cümleyle başlıyor: “Sizi duyuyoruz.”\n\nSon: Açık hat' },
    son3: { son: 1, sahne: 'dag', t: 'Kabloyu duvar boyunca izliyorsun. Ucunda fiş yok. Kablo, 1987 tarihli bir bant kutusuna giriyor.\n\nKutunun üstünde kendi el yazın var:\n\n“Dinlersen yeniden başlar.”\n\nSon: Bant' },
  };
  const el = (t, o = {}, ...c) => { const e = Object.assign(document.createElement(t), o); e.append(...c); return e; };

  // Manzara: gece dağı, kule, dalga, fırtına, şafak. Hepsi kodla çizilir.
  function manzara(cv, durum) {
    const x = cv.getContext('2d'); let canli = true;
    const r = (i) => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); };
    const ciz = (z) => {
      if (!canli) return; requestAnimationFrame(ciz); const t = z / 1000, w = cv.width = cv.clientWidth, h = cv.height = cv.clientHeight; if (!w) return;
      const s = durum.sahne, g = x.createLinearGradient(0, 0, 0, h), saf = s === 'safak';
      (saf ? ['#1b2850', '#8b5273', '#f3a673'] : s === 'firtina' ? ['#0d141f', '#273445', '#3a4a5c'] : ['#040816', '#0c1a35', '#23406a']).forEach((c, i) => g.addColorStop(i / 2, c)); x.fillStyle = g; x.fillRect(0, 0, w, h);
      if (s !== 'firtina') for (let i = 0; i < 110; i++) { x.globalAlpha = (saf ? .25 : .9) * (.4 + .6 * Math.abs(Math.sin(t * .7 + i))); x.fillStyle = '#fff'; x.fillRect(r(i) * w, r(i + 300) * h * .6, 1.6, 1.6); } x.globalAlpha = 1;
      if (saf) { const q = x.createRadialGradient(w * .7, h * .66, 0, w * .7, h * .66, w * .6); q.addColorStop(0, '#fff1c8'); q.addColorStop(.12, '#ffd28acc'); q.addColorStop(1, '#ffd28a00'); x.fillStyle = q; x.fillRect(0, 0, w, h); }
      const dag = (y, a, c, k) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= w; i += 4) { const n = i / w; x.lineTo(i, h * (y - a * Math.exp(-(((n - .5) * 2.6) ** 2)) + .022 * Math.sin(n * 17 + k) + .011 * Math.sin(n * 47 + k * 3))); } x.lineTo(w, h); x.fill(); };
      dag(.74, .12, saf ? '#5a4468' : '#152a4a', 1); dag(.86, .24, saf ? '#33284a' : '#0c1930', 4);
      const kx = w * .5, ky = h * .63, kh = h * (s === 'kule' ? .42 : .3), en = kh * .13; x.strokeStyle = saf ? '#1d1730' : '#8ba4c4'; x.lineWidth = 2; x.beginPath();
      x.moveTo(kx - en, ky); x.lineTo(kx - 3, ky - kh); x.moveTo(kx + en, ky); x.lineTo(kx + 3, ky - kh);
      for (let i = 0; i < 9; i++) { const a = i / 9, b = (i + 1) / 9, wa = en * (1 - a) + 3 * a, wb = en * (1 - b) + 3 * b; x.moveTo(kx - wa, ky - kh * a); x.lineTo(kx + wb, ky - kh * b); x.moveTo(kx + wa, ky - kh * a); x.lineTo(kx - wb, ky - kh * b); } x.stroke();
      const yan = .4 + .6 * Math.max(0, Math.sin(t * 2.4)); const q = x.createRadialGradient(kx, ky - kh, 0, kx, ky - kh, 38); q.addColorStop(0, `rgba(255,90,60,${yan})`); q.addColorStop(1, 'rgba(255,90,60,0)'); x.fillStyle = q; x.fillRect(kx - 40, ky - kh - 40, 80, 80);
      x.fillStyle = saf ? '#1d1730' : '#0a1426'; x.fillRect(kx + en + 6, ky - 20, 40, 32); x.fillStyle = '#ffd98a'; x.fillRect(kx + en + 15, ky - 11, 11, 11);
      if (s === 'dalga' || s === 'kule') { x.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--r'); for (let i = 0; i < 5; i++) { const a = (t * .35 + i / 5) % 1; x.globalAlpha = (1 - a) * .6; x.beginPath(); x.arc(kx, ky - kh, 20 + a * w * .55, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); } x.globalAlpha = 1; }
      if (s === 'firtina') { x.fillStyle = '#ffffffc8'; for (let i = 0; i < 240; i++) { const v = .4 + r(i); x.fillRect((r(i) * w + t * 190 * v) % w, (r(i + 500) * h + t * 90 * v) % h, 1 + v * 1.6, 1 + v * 1.6); } }
    };
    requestAnimationFrame(ciz); return () => { canli = false; };
  }

  const OYUN = {
    frekans(k, bit) {
      const cv = el('canvas'), a = el('input', { type: 'range', min: 0, max: 1000, value: 90, ariaLabel: 'Frekans' }), b = el('input', { type: 'range', min: 0, max: 1000, value: 900, ariaLabel: 'Genlik' }), y = el('p', { className: 'sonuk' });
      const ha = 350 + Math.random() * 500, hb = 200 + Math.random() * 450; let tut = 0, son = 0, acik = true;
      k.append(cv, el('label', {}, 'Frekans'), a, el('label', {}, 'Güç'), b, y); a.focus();
      const kare = (z) => {
        if (!acik || !cv.isConnected) return; const dt = Math.min(.1, (z - son) / 1000); son = z; const x = cv.getContext('2d'), w = cv.width = cv.clientWidth, h = cv.height = 150;
        const c = (f, g, r, l) => { x.strokeStyle = r; x.lineWidth = l; x.beginPath(); for (let i = 0; i < w; i += 2) x.lineTo(i, h / 2 + Math.sin(i / w * (6 + f / 28) + z / 700) * (8 + g / 17)); x.stroke(); };
        c(ha, hb, '#5d7698', 6); const iyi = Math.abs(a.value - ha) < 26 && Math.abs(b.value - hb) < 90; c(+a.value, +b.value, iyi ? '#fff' : '#ff8a6b', 2.5);
        tut = iyi ? tut + dt : 0; y.textContent = iyi ? 'Yakaladın, böyle tut…' : 'İki çizgi üst üste gelmeli.'; if (tut > 1.6) { acik = false; return bit(true); } requestAnimationFrame(kare);
      }; requestAnimationFrame(kare);
    },
    pano(k, bit) {
      const d = Array(9).fill(true); const bas = (i) => [i, i % 3 ? i - 1 : -1, i % 3 < 2 ? i + 1 : -1, i - 3, i + 3].forEach((j) => { if (j >= 0 && j < 9) d[j] = !d[j]; });
      [0, 1, 2, 3, 4, 5, 6, 7, 8].sort(() => Math.random() - .5).slice(0, 3).forEach(bas); let hamle = 14; const y = el('p', { className: 'sonuk' });
      const b = d.map((_, i) => el('button', { onclick: () => { if (hamle <= 0 || d.every(Boolean)) return; bas(i); hamle--; ciz(); if (d.every(Boolean)) setTimeout(() => bit(true), 500); else if (!hamle) setTimeout(() => bit(false), 600); } }));
      const ciz = () => { b.forEach((e, i) => { e.className = d[i] ? 'on' : ''; e.ariaLabel = `${i + 1}. lamba ${d[i] ? 'yanıyor' : 'sönük'}`; }); y.textContent = `Kalan hamle: ${hamle}`; };
      k.append(el('div', { className: 'izgara' }, ...b), y); ciz();
    },
    sira(k, bit) {
      const s = Array.from({ length: 5 }, () => Math.floor(Math.random() * 9)); let i = 0, acik = false; const y = el('p', { className: 'sonuk', textContent: 'İzle…' }), ac = new AudioContext();
      const ton = (n) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 220 * 2 ** (n / 6); g.gain.setValueAtTime(.12, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + .4); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + .4); };
      const yak = (n) => { b[n].className = 'on'; ton(n); setTimeout(() => { b[n].className = ''; }, 340); };
      const b = Array.from({ length: 9 }, (_, n) => el('button', { ariaLabel: `${n + 1}. ton`, onclick: () => { if (!acik) return; yak(n); if (n !== s[i]) { acik = false; return son(false); } if (++i === s.length) { acik = false; son(true); } } }));
      const son = (r) => setTimeout(() => { ac.close(); bit(r); }, 700);
      k.append(el('div', { className: 'izgara' }, ...b), y); s.forEach((n, j) => setTimeout(() => b[0].isConnected && yak(n), 700 + j * 620)); setTimeout(() => { acik = true; y.textContent = 'Şimdi sıra sende.'; }, 700 + s.length * 620);
    },
  };

  function ac(kutu, kapat) {
    let d; try { d = JSON.parse(localStorage.getItem('hikaye')); } catch { /* yeni */ } if (!d || !H[d.yer]) d = { yer: '1', sahne: 'dag', sonlar: [] };
    const cv = el('canvas'), an = el('div', { className: 'anlati' }); kutu.replaceChildren(el('div', { className: 'sahne' }, el('div', { className: 'manzara' }, cv), an)); const dur = manzara(cv, d);
    const git = (yer, etki) => { Object.entries(etki || {}).forEach(([a, b]) => { d[a] = (d[a] || 0) + b; }); d.yer = yer; goster(); };
    const goster = () => {
      const n = H[d.yer]; if (n.sahne) d.sahne = n.sahne; if (n.b) d.b = n.b; const metin = typeof n.t === 'function' ? n.t(d) : n.t;
      if (n.son) { const ad = metin.split('Son: ')[1]; if (!d.sonlar.includes(ad)) d.sonlar.push(ad); } localStorage.setItem('hikaye', JSON.stringify(d));
      const ust = el('div', { className: 'bas' }, el('div', {}, el('h1', { textContent: 'Sessiz Kule' }), el('p', { className: 'bolum', textContent: n.son ? `Bulduğun sonlar: ${d.sonlar.length} / 5` : d.b })), el('button', { className: 'ince', textContent: 'Kapat', onclick: kapat }));
      const sec = el('div', { className: 'secim' }); an.replaceChildren(ust, el('p', { className: 'metin', textContent: metin }));
      if (n.o) { const o = el('div', { className: 'oyun' }); an.append(o); OYUN[n.o[0]](o, (r) => git(r ? n.o[1] : n.o[2])); sec.append(el('button', { textContent: 'Oyunu geç', onclick: () => git(n.o[2]) })); }
      (n.s || []).forEach(([y, h, e]) => sec.append(el('button', { textContent: y, onclick: () => git(h, e) })));
      if (n.son) sec.append(el('button', { textContent: 'Baştan oyna', onclick: () => { for (const a of ['guven', 'iz', 'kayit', 'demir', 'zayif', 'kapi']) delete d[a]; git('1'); } }));
      an.append(sec); an.scrollTop = 0; if (!n.o) sec.querySelector('button')?.focus({ preventScroll: true });
    };
    goster(); return dur;
  }
  return { ac, H };
})();
