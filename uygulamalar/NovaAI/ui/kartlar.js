'use strict';
// Cevap kartları: asistan bir iş yapınca sonucu kürenin altında kısa süre gösterir.
const bicim = (m) => String(m).split('\n').map((s) => { // başlık, madde ve kalın yazıyı güvenli biçimde kurar
  const b = /^\s*#{1,4}\s+(.*)/.exec(s), l = /^\s*[-*•]\s+(.*)/.exec(s), y = (b || l || [0, s])[1].trim(); if (!y) return null;
  return el(b ? 'h3' : 'p', { className: l ? 'mad' : '' }, ...y.split(/(\*\*[^*]+\*\*)/).filter(Boolean).map((p) => (/^\*\*[^*]+\*\*$/.test(p) ? el('b', { textContent: p.slice(2, -2) }) : p)));
}).filter(Boolean);
const Kart = (() => {
  let t = 0, ustunde = false; const gun = (z) => new Date(z + 'T12:00').toLocaleDateString('tr-TR', { weekday: 'long' });
  const say = (l) => el('div', { className: 'kSay' }, ...l.map(([a, v, s]) => el('div', { className: s || '' }, el('span', { textContent: a }), el('b', { textContent: v })))), list = (l) => el('ul', {}, ...l.map((x) => el('li', { textContent: x })));
  const B = {
    hava_durumu: (s) => [s.sehir, el('div', { className: 'kHava' }, el('b', { textContent: s.derece + '°' }), el('p', {}, s.durum, el('small', { textContent: `Hissedilen ${s.hissedilen}°, nem %${s.nem}, rüzgâr ${s.ruzgar} km/sa` }))), say(s.gunler.map((g, i) => [i ? gun(g.tarih) : 'Bugün', `${g.enYuksek}° / ${g.enDusuk}°`]))],
    doviz_kuru: (s) => ['Döviz, ' + s.tarih, say([['USD', 'Dolar'], ['EUR', 'Euro'], ['GBP', 'Sterlin']].filter(([k]) => s[k]).map(([k, a]) => [a, Panel.tl(s[k].satis)]))],
    namaz_vakti: (s) => { const n = new Date().toTimeString().slice(0, 5), v = [['İmsak', s.imsak], ['Güneş', s.gunes], ['Öğle', s.ogle], ['İkindi', s.ikindi], ['Akşam', s.aksam], ['Yatsı', s.yatsi]], i = v.findIndex((x) => x[1] > n); return ['Namaz vakitleri, ' + s.sehir, say(v.map((x, j) => [...x, j === i ? 'sec' : '']))]; },
    haber_basliklari: (s) => ['Haberler', list(s.haberler.slice(0, 5))],
    hesapla: (s) => ['Sonuç', el('p', { className: 'kBuyuk', textContent: Number(s.sonuc).toLocaleString('tr-TR', { maximumFractionDigits: 6 }) })],
    liste_oku: (s) => ['Listeler', ...s.listeler.filter((l) => l.bekleyen.length).flatMap((l) => [el('p', { className: 'sonuk', textContent: l.ad }), list(l.bekleyen.slice(0, 7))])],
    takvim_listele: (s) => (s.sonuc?.length ? ['Yaklaşanlar', list(s.sonuc.slice(0, 6).map((k) => `${k.baslik}, ${k.zaman}`))] : null),
    hatirlatici_ekle: (s) => ['Hatırlatıcı eklendi', el('p', { className: 'kOrta', textContent: s.eklendi }), el('p', { className: 'sonuk', textContent: s.zaman })],
    dosya_ara: (s) => [`${s.toplam} dosya bulundu`, list(s.dosyalar.slice(0, 6).map((d) => `${d.yol.split(/[\\/]/).pop()}, ${d.degisme}`))],
    belge_olustur: (s) => ['Belge hazır', el('p', { className: 'kOrta', textContent: s.kaydedildi.split(/[\\/]/).pop() }), el('p', { className: 'sonuk', textContent: 'Belgeler, NOVA AI klasöründe' })],
    ekran_goruntusu: (s) => ['Ekran görüntüsü kaydedildi', el('p', { className: 'sonuk', textContent: s.kaydedildi.split(/[\\/]/).pop() + ', Resimler klasöründe' })],
    telefon_durumu: (s) => ['Telefon', say([['Pil', '%' + s.pil], ['Bellek', '%' + s.ram], ['Boş yer', s.bosGB + ' GB']])],
    bilgisayar_durumu: (s) => ['Bilgisayar', say([['İşlemci', '%' + s.cpu], ['Bellek', '%' + s.ram], ...(s.disk ? [['Boş yer', s.disk.bosGB + ' GB']] : [])])],
    gunluk_ozet: (s) => [s.tarih, say([...(s.hava.simdi != null ? [[s.hava.sehir, `${s.hava.simdi}°`]] : []), ...(typeof s.dolar === 'number' ? [['Dolar', Panel.tl(s.dolar)], ['Euro', Panel.tl(s.euro)]] : [])]), ...(s.takvim.length + s.yapilacaklar.length ? [list([...s.takvim.map((k) => `${k.saat} ${k.baslik}`), ...s.yapilacaklar].slice(0, 5))] : []), ...(Array.isArray(s.haberler) ? [el('p', { className: 'sonuk', textContent: 'Öne çıkan haberler' }), list(s.haberler)] : [])],
  };
  function ciz(baslik, govde, sure = 22) {
    if (!D.ayar.kartlar || uykuda) return; clearTimeout(t); const k = $('kart'); k.replaceChildren(el('div', { className: 'kBas' }, el('h2', { textContent: baslik }), el('button', { textContent: 'Kapat', onclick: sil })), ...govde); k.hidden = false; k.scrollTop = 0; document.body.classList.add('kartli'); k.style.animation = 'none'; k.offsetWidth; k.style.animation = ''; kur(sure);
  }
  const kur = (s) => { clearTimeout(t); t = setTimeout(() => (ustunde ? kur(4) : sil()), s * 1000); }, sil = () => { clearTimeout(t); $('kart').hidden = true; document.body.classList.remove('kartli'); };
  // Tarama efekti: çubuk dolar, sonra cevap belirir
  function tarama(s) {
    const c = el('p', { className: 'kBuyuk kCevap', textContent: s.cevap }), g = el('div', { className: 'kTara', 'aria-hidden': 'true' }, ...Array.from({ length: 28 }, (_, i) => el('i', { style: `--i:${i}` })));
    ciz(s.soz.charAt(0).toLocaleUpperCase('tr') + s.soz.slice(1), s.tarama ? [g, c, el('p', { className: 'sonuk', textContent: 'Canlandırma, gerçek ölçüm değildir' })] : [c], 18);
  }
  function goster({ ad, sonuc }) {
    if (ad === 'ozel_komut') return tarama(sonuc);
    if (!sonuc) return; if (sonuc.hata) { if (!/vazgeçti|onaylamadı/.test(sonuc.hata)) ciz('Olmadı', [el('p', { textContent: String(sonuc.hata).slice(0, 260) })], 14); return; }
    const f = Object.hasOwn(B, ad) && B[ad]; if (!f) return; try { const r = f(sonuc); if (r && r.length > 1) ciz(r[0], r.slice(1)); } catch { /* beklenmeyen veri: kart çizilmez */ }
  }
  const web = (w) => ciz(w.soru, [el('div', { className: 'kWeb' }, ...bicim(w.cevap.slice(0, 900))), el('div', { className: 'kKay' }, el('button', { className: 'ince', textContent: 'Tamamını oku', onclick: () => { sil(); Panel.ac('web'); } }), ...w.kaynaklar.slice(0, 3).map((k, i) => el('button', { className: 'ince', textContent: k.ad, onclick: () => C('webAc', i) })))], 40);
  return { goster, web, sil, kur: () => { const k = $('kart'); k.onpointerenter = () => { ustunde = true; }; k.onpointerleave = () => { ustunde = false; }; } };
})();
