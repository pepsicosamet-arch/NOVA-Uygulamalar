let sayfa = 'cop', Y = [], olcum = {}, sonuc = { ayni: null, buyuk: null }, secim = new Set(), mesgul = '', ilerle = '', disk;
nova.dinle('ilerle', t => { ilerle = t; const e = $('#ilerle'); if (e) e.textContent = t; });
const klasorBas = (b, n, i, m) => `<div class="bas"><h1>${b}</h1>${mesgul ? '<button data-i="durdur">Durdur</button>' : `<button data-i="${i}/ev">Bütün dosyalarıma bak</button><button class="ana" data-i="${i}/sec">Klasör seç</button>`}</div>` + (mesgul ? `<div class="bos"><h2>Aranıyor</h2><p id="ilerle">${kac(ilerle)}</p></div>` : sonuc[sayfa] ? '' : `<div class="bos"><h2>${n}</h2><p>${m}</p></div>`);
function dosya(x, kalir) { return `<div class="dosya${kalir ? ' kalir' : ''}"><label class="kutu"><input type="checkbox" data-s="${kac(x.p)}"${secim.has(x.p) ? ' checked' : ''}><span title="${kac(x.p)}">&lrm;${kac(x.p)}</span></label><small>${gunYaz(x.t)}</small><button class="sade" data-i="goster/${kac(x.p)}">Klasörde göster</button></div>`; }
const secB = () => { let b = 0; const r = sonuc[sayfa]; (r.grup ? r.grup.flat() : r.liste).forEach(x => { if (secim.has(x.p)) b += x.b; }); return b; };
function ciz() {
  $$('#ust nav button').forEach(b => b.toggleAttribute('aria-current', b.dataset.i === 'sayfa/' + sayfa)); const m = $('#ana'), kay = m.scrollTop;
  if (sayfa === 'cop') { const top = Object.values(olcum).reduce((t, x) => t + (x.b || 0), 0);
    m.innerHTML = `<div class="bas"><h1>${mesgul ? 'Bakılıyor' : top ? boyut(top) + ' yer açılabilir' : 'Silinecek çöp yok'}</h1><button data-i="olc"${mesgul ? ' disabled' : ''}>Yeniden bak</button><button class="ana" data-i="hepsi"${mesgul || !top ? ' disabled' : ''}>Hepsini temizle</button></div>` +
      (disk ? `<div id="disk"><div class="cubuk"><i style="width:${100 - disk.bos / disk.tum * 100}%"></i></div><span class="mute">Diskte ${boyut(disk.bos)} boş, toplam ${boyut(disk.tum)}</span></div>` : '') +
      Y.map(y => { const o = olcum[y.id]; return `<div class="yer"><div><h3>${y.ad}</h3><p class="mute">${y.ne}</p></div><b>${o ? boyut(o.b) : '…'}</b><button data-i="temizle/${y.id}"${mesgul || !o || !o.b ? ' disabled' : ''}>Temizle</button></div>`; }).join(''); }
  else if (sayfa === 'ayni') { const r = sonuc.ayni, bos = r && !r.grup.length;
    m.innerHTML = klasorBas('Aynı dosyalar', 'Aynı dosyanın kopyalarını bul', 'ayni', 'Adı farklı olsa bile içeriği birebir aynı olan dosyaları bulur. En eskisi kalır, kopyaları işaretlenir. Sildiklerin Geri Dönüşüm Kutusu’na gider.') +
      (r && !mesgul ? (bos ? `<div class="bos"><h2>Kopya dosya yok</h2><p>${r.n.toLocaleString('tr-TR')} dosyaya bakıldı.</p></div>` : `${r.yarim ? '<p class="mute">Arama yarıda durduruldu, liste eksik olabilir.</p>' : ''}${r.grup.map(g => `<div class="grup"><h3>${g.length} kopya, her biri ${boyut(g[0].b)}</h3>${g.map(x => dosya(x, !secim.has(x.p))).join('')}</div>`).join('')}`) : ''); }
  else { const r = sonuc.buyuk; m.innerHTML = klasorBas('Büyük dosyalar', 'En çok yer kaplayanları gör', 'buyuk', '20 MB’tan büyük dosyaları büyükten küçüğe sıralar. Hiçbirini kendiliğinden silmez, sen işaretlersin.') + (r && !mesgul ? r.liste.map(x => `<div class="grup"><h3>${boyut(x.b)}</h3>${dosya(x)}</div>`).join('') || '<div class="bos"><h2>Büyük dosya yok</h2></div>' : ''); }
  if (sayfa !== 'cop' && sonuc[sayfa] && !mesgul && (sonuc[sayfa].grup || sonuc[sayfa].liste).length) m.insertAdjacentHTML('beforeend', `<div id="alt"><span>${secim.size} dosya, ${boyut(secB())}</span><button class="ana" data-i="kutuya"${secim.size ? '' : ' disabled'}>Geri Dönüşüm Kutusu’na at</button></div>`);
  m.scrollTop = kay;
}
async function olc() { mesgul = 'olc'; olcum = {}; ciz(); try { disk = await cagir('disk'); for (const y of Y) { olcum[y.id] = await cagir('olc', y.id); ciz(); } } finally { mesgul = ''; ciz(); } }
async function temizle(l) { mesgul = 't'; ciz(); let b = 0, k = 0; try { for (const i of l) { const r = await cagir('temizle', i); b += r.b; k += r.kalan; } } finally { mesgul = ''; } await olc(); bildir(`${boyut(b)} yer açıldı${k ? `. ${k} dosya kullanımda olduğu için kaldı` : ''}`); }
const tara = i => async v => { let k; if (v === 'ev') k = await cagir('ev'); else [k] = await cagir('sec', { klasor: true }); if (!k) return; mesgul = i; ilerle = ''; secim.clear(); sonuc[i] = null; ciz(); try { sonuc[i] = await cagir(i, k); if (i === 'ayni') sonuc.ayni.grup.forEach(g => g.slice(1).forEach(x => secim.add(x.p))); } finally { mesgul = ''; ciz(); } };
islemler({
  sayfa: s => { if (mesgul) return bildir('Önce süren işin bitmesini bekle veya durdur'); sayfa = s; secim.clear(); sonuc.ayni = sonuc.buyuk = null; ciz(); }, olc, ayni: tara('ayni'), buyuk: tara('buyuk'), durdur: () => cagir('durdur'), goster: p => cagir('goster', p),
  temizle: i => temizle([i]), hepsi: async () => { if (await sor('Çöpler silinsin mi?', 'Bu dosyalar kalıcı olarak silinir. Belgelerine, resimlerine ve programlarına dokunulmaz.', 'Temizle')) await temizle(Y.map(y => y.id)); },
  kutuya: async () => { const r = sonuc[sayfa]; if (r.grup && r.grup.some(g => g.every(x => secim.has(x.p)))) throw Error('Bir grubun bütün kopyaları işaretli. En az birini bırak.');
    if (!await sor(`${secim.size} dosya atılsın mı?`, 'Geri Dönüşüm Kutusu’na gider, istersen oradan geri alırsın.', 'Kutuya at')) return; const s = await cagir('kutuya', [...secim]), g = new Set(s.giden); secim.clear();
    if (r.grup) r.grup = r.grup.map(x => x.filter(y => !g.has(y.p))).filter(x => x.length > 1); else r.liste = r.liste.filter(x => !g.has(x.p)); ciz(); bildir(`${s.giden.length} dosya kutuya gitti${s.kalan.length ? `, ${s.kalan.length} dosya taşınamadı` : ''}`, s.kalan.length > 0); },
});
$('#ana').addEventListener('change', e => { const p = e.target.dataset.s; if (!p) return; e.target.checked ? secim.add(p) : secim.delete(p); ciz(); });
(async () => { Y = await cagir('yerler'); olc(); })();
