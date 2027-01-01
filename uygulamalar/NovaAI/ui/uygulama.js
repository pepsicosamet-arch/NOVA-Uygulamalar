'use strict';
const MOBIL = !!window.Kopru;
const $ = (i) => document.getElementById(i), C = (...a) => window.sahin.cagir(...a);
const el = (t, o = {}, ...c) => { const e = document.createElement(t); for (const [k, v] of Object.entries(o)) k in e ? (e[k] = v) : e.setAttribute(k, v); e.append(...c.filter((x) => x != null)); return e; };
const cekirdekler = [Goz.kur($('goz')), Cekirdek.kur($('hud')), Plazma.kur($('plazma'), () => document.body.classList.remove('plazma')), Plazma.alan($('alan')), Kokpit.kur($('sahne3d'), { mobil: MOBIL, veri: () => masaVeri(), konus: () => konus(), cark: () => carkAc(), uyku: () => C('uyku', !uykuda), cip: (id) => { tik(); C('ayarla', { karakter: id }); }, rutin: (id) => { if (!D.anahtarVar) return kurulum(); sus(); C('rutin', id); }, tik: () => tik(), yavas: () => { C('ayarla', { gorunum: 'kure' }); bildirim({ baslik: 'Düz görünüme geçildi', metin: '3D görünüm bu cihazda ağır çalıştı. Ayarlar > Görünüm bölümünden yeniden açabilirsiniz.' }); } })], kokpit = cekirdekler[4], goz = new Proxy({}, { set: (_, k, v) => { cekirdekler.forEach((c) => { c[k] = v; }); return true; } }); let D, canli = false, durumAd = 'bos', resim = null, kapatici = null;
let uykuda = false, radyo = null;
const kar = () => D.ayar.karakterler[D.ayar.karakter];

/* ---------- Ses: mikrofon ve hoparlör ---------- */
let mikAkis, mikCtx, mikOlcer, calCtx, cikis, olcer, sira = 0, kaynaklar = new Set(), mikSev = 0;
function hoparlor() {
  if (!calCtx) { calCtx = new AudioContext({ sampleRate: 24000 }); cikis = calCtx.createGain(); olcer = calCtx.createAnalyser(); olcer.fftSize = 512; cikis.connect(olcer).connect(calCtx.destination); }
  cikis.gain.value = D.ayar.sesSeviyesi; if (calCtx.state === 'suspended') calCtx.resume();
}
function cal(b64) {
  hoparlor(); const s = atob(b64), n = s.length >> 1, b = calCtx.createBuffer(1, n, 24000), f = b.getChannelData(0);
  for (let i = 0; i < n; i++) { let v = s.charCodeAt(2 * i) | (s.charCodeAt(2 * i + 1) << 8); if (v > 32767) v -= 65536; f[i] = v / 32768; }
  const k = calCtx.createBufferSource(); k.buffer = b; k.connect(cikis); sira = Math.max(sira, calCtx.currentTime + .06); k.start(sira); sira += b.duration; kaynaklar.add(k);
  k.onended = () => { kaynaklar.delete(k); if (!kaynaklar.size && durumAd === 'konusuyor' && canli) durumYaz('dinliyor'); };
}
function sus() { kaynaklar.forEach((k) => { k.onended = null; try { k.stop(); } catch { /* bitti */ } }); kaynaklar.clear(); sira = 0; speechSynthesis.cancel(); }
async function mikAc() {
  try { mikAkis = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }); }
  catch (e) { throw new Error(e.name === 'NotFoundError' ? 'Mikrofon bulunamadı. Bir mikrofon veya kulaklık takın.' : MOBIL ? 'Mikrofon izni verilmedi. Telefon Ayarları > Uygulamalar > NOVA AI > İzinler bölümünden Mikrofon’a izin verin.' : 'Mikrofon açılamadı. Windows Ayarlar > Gizlilik > Mikrofon bölümünden masaüstü uygulamalarına izin verin.'); }
  mikCtx = new AudioContext({ sampleRate: 16000 }); const mu = MOBIL ? URL.createObjectURL(new Blob([await (await fetch('mikrofon.js')).text()], { type: 'text/javascript' })) : 'mikrofon.js'; await mikCtx.audioWorklet.addModule(mu);
  const k = mikCtx.createMediaStreamSource(mikAkis), w = new AudioWorkletNode(mikCtx, 'mik'); k.connect(w); mikOlcer = mikCtx.createAnalyser(); mikOlcer.fftSize = 512; k.connect(mikOlcer);
  w.port.onmessage = (e) => { const a = new Int16Array(e.data); let t = 0; for (let i = 0; i < a.length; i += 8) t += (a[i] / 32768) ** 2; mikSev = Math.sqrt(t / (a.length / 8)); window.sahin.pcm(e.data); };
}
function mikKapat() { mikAkis?.getTracks().forEach((t) => t.stop()); mikCtx?.close(); mikAkis = mikCtx = mikOlcer = null; mikSev = 0; }
async function konus(uykuIcin) {
  if (uykuda && uykuIcin !== true) return C('uyku', false);
  if (canli) { canli = false; mikKapat(); mikDugme(); return C('canli', false); }
  if (!D.anahtarVar) return kurulum();
  canli = true; mikDugme(); hoparlor();
  try { await C('canli', true); await mikAc(); if (!canli) mikKapat(); } catch (e) { canli = false; mikKapat(); mikDugme(); C('canli', false); hata(e.message); }
}
function mikDugme() { $('kure').ariaPressed = canli; $('mik').ariaPressed = canli; $('mik').lastElementChild.textContent = canli ? 'Bitir' : 'Konuş'; }
const dizi = new Uint8Array(512), tayf = new Uint8Array(256);
setInterval(() => {
  let v = 0; if (kaynaklar.size) { olcer.getByteTimeDomainData(dizi); for (const x of dizi) v += ((x - 128) / 128) ** 2; v = Math.sqrt(v / 512) * 4.5; } else if (canli) v = mikSev * 5; else if (speechSynthesis.speaking) v = .25 + Math.random() * .4;
  const kay = kaynaklar.size ? olcer : canli ? mikOlcer : null; if (kay) { kay.getByteFrequencyData(tayf); kay.getByteTimeDomainData(dizi); } goz.tayf = kay ? tayf : null; goz.dalga = kay ? dizi : null;
  if (radyo) radyo.volume = kaynaklar.size || speechSynthesis.speaking ? .12 : canli && mikSev > .05 ? .3 : .8; if (uykuda) v = 0;
  goz.seviye = Math.min(1, v);
}, 33);
function seslendir(m) {
  const s = speechSynthesis.getVoices().find((v) => v.lang.startsWith('tr')); if (!s) return;
  const u = new SpeechSynthesisUtterance(m.replace(/[*#_`]/g, '').slice(0, 900)); u.voice = s; u.lang = 'tr-TR'; u.volume = Math.min(1, D.ayar.sesSeviyesi); speechSynthesis.speak(u);
}

/* ---------- Durum ve sohbet ---------- */
const ARAC = { robot_supurge: 'Robot süpürgeye iletiyorum', hava_durumu: 'Havaya bakıyorum', web_ara: 'İnternette arıyorum', muzik_cal: 'Müziği açıyorum', ekrana_bak: 'Ekranınıza bakıyorum', kamerayla_bak: 'Kameradan bakıyorum', dosya_ara: 'Dosyaları arıyorum', dosya_oku: 'Dosyayı okuyorum', belge_olustur: 'Belgeyi hazırlıyorum', uygulama_ac: 'Programı açıyorum', yol_tarifi: 'Yol tarifini açıyorum', gunluk_ozet: 'Gününüzü derliyorum', sayfa_oku: 'Sayfayı okuyorum', radyo_cal: 'Radyoyu arıyorum', whatsapp_gonder: 'Mesajı hazırlıyorum', doviz_kuru: 'Kurlara bakıyorum', haber_basliklari: 'Haberlere bakıyorum' };
function durumYaz(d) {
  if (uykuda) { durumAd = 'uyuyor'; $('durum').textContent = canli ? 'Uyuyorum. “Uyan” deyin ya da dokunun' : 'Uyuyorum. Uyandırmak için dokunun'; goz.acik = 0; goz.dusun = 0; return; }
  if (d === 'bos' && canli) d = 'dinliyor'; durumAd = d;
  $('durum').textContent = { bos: D.ayar.yaziAlani ? 'Hazır' : (document.body.classList.contains('kokpit') ? 'Konuşmak için holograma dokunun' : 'Konuşmak için küreye dokunun'), baglaniyor: 'Bağlanıyorum…', dinliyor: D.ayar.tercuman ? `Çeviriyorum: Türkçe ve ${D.ayar.tercuman}` : D.ayar.sadeceAdim ? `“${kar().ad}” derseniz cevap veririm` : 'Sizi dinliyorum', konusuyor: 'Konuşuyorum', dusunuyor: 'Düşünüyorum…' }[d] || d;
  goz.acik = d === 'bos' ? 0 : 1; goz.dusun = d === 'dusunuyor' || d === 'baglaniyor' ? 1 : 0;
}
function mesaj(m) {
  if (!m) return; $('sohbet').querySelector('.ornek')?.remove();
  // Gizliyken cevap sesle duyulmayacaksa yazısını kısa süre göster ki cevap kaybolmasın
  const gec = m.kim === 'asistan' && m.yeni && m.kaynak === 'yazi' && !(D.ayar.yaziyiSeslendir && turkceSes()), e = el('div', { className: 'm ' + m.kim + (gec ? ' goster' : '') }, m.metin, m.kaynak === 'telefon' && m.kim === 'ben' ? el('small', { textContent: 'Telefondan' }) : null); if (gec) $('sohbet').querySelectorAll('.goster').forEach((x) => x.classList.remove('goster')); $('sohbet').append(e); if (gec) setTimeout(() => e.classList.remove('goster'), 25000); if (m.kim === 'hata') setTimeout(() => e.remove(), 30000);
  while ($('sohbet').children.length > 150) $('sohbet').firstChild.remove(); $('sohbet').scrollTop = 1e9; $('altyazi').textContent = '';
}
let acikMi = false; // sohbet bu oturumda elle açıldı mı
const gizliMi = () => D.ayar.sohbetGizli && !acikMi;
function gizliYaz() { const g = gizliMi(); document.body.classList.toggle('gizli', g); $('sohbetBtn').textContent = $('gozBtn').title = $('gozBtn').ariaLabel = g ? 'Sohbeti göster' : 'Sohbeti gizle'; if (!g) $('sohbet').scrollTop = 1e9; }
function pinIste(f) {
  if (!D.pinVar) return f(); const g = el('input', { type: 'password', inputMode: 'numeric', maxLength: 8, ariaLabel: 'PIN', autocomplete: 'off' }), h = el('p', { className: 'hatayazi', role: 'status' });
  ac('dar', bas('PIN girin'), el('form', { onsubmit: async (e) => { e.preventDefault(); try { await C('pinSina', g.value); kapat(); f(); } catch (x) { h.textContent = x.message; g.value = ''; } } }, el('div', { className: 'yan' }, g, el('button', { className: 'dolu', textContent: 'Aç' })), h)); g.focus();
}
const turkceSes = () => speechSynthesis.getVoices().some((v) => v.lang.startsWith('tr'));
const hatalar = []; const hataYaz = (t) => { hatalar.push(`${new Date().toLocaleTimeString('tr-TR')} ${t}`); if (hatalar.length > 25) hatalar.shift(); };
const hata = (t) => { hataYaz(t); mesaj({ kim: 'hata', metin: t }); };
function sohbetCiz() {
  $('sohbet').replaceChildren(); D.gecmis.forEach(mesaj);
  if (!D.gecmis.length) $('sohbet').append(el('div', { className: 'ornek' }, ...['Bugün hava nasıl?', 'Barış Manço çal', ...(MOBIL ? ['Feneri aç', 'Kameraya bak, bu ne?'] : ['10 dakikalık sayaç kur', 'Ekranımda ne yazıyor?', 'Son indirdiğim dosyaları bul'])].map((t) => el('button', { textContent: t, onclick: () => gonder(t) }))));
}
async function gonder(t) {
  document.body.classList.remove('yaziyor');
  t = t.trim(); if (!t && !resim) return; if (!D.anahtarVar) return kurulum();
  const r = resim; resimAta(null); $('girdi').value = ''; sus();
  try { const c = await C('yaz', t, r); if (c.cevap && D.ayar.yaziyiSeslendir && !canli) seslendir(c.cevap); } catch (e) { hata(e.message); }
}
function resimAta(r) { if (r) yaziAc(); resim = r; $('ek').hidden = !r; if (r) $('ekResim').src = `data:${r.mimeType};base64,${r.data}`; }
async function resimOku(f) {
  if (!f?.type.startsWith('image/')) return hata('Yalnızca resim eklenebilir. Belgeler için “şu dosyayı bul” deyin.');
  try { const b = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(b.width, b.height)), c = el('canvas', { width: Math.round(b.width * k), height: Math.round(b.height * k) }); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); resimAta({ mimeType: 'image/jpeg', data: c.toDataURL('image/jpeg', .85).split(',')[1] }); $('girdi').focus(); } catch { hata('Bu resim açılamadı.'); }
}
function bildirim(b) {
  const e = el('div', {}, el('b', { textContent: b.baslik }), b.metin); $('bildirimler').append(e); setTimeout(() => e.remove(), 12000);
  hoparlor(); [660, 880, 1320].forEach((f, i) => { const o = calCtx.createOscillator(), g = calCtx.createGain(), t = calCtx.currentTime + i * .16; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .7); o.connect(g).connect(calCtx.destination); o.start(t); o.stop(t + .7); });
  if (!canli) setTimeout(() => seslendir(`${b.baslik}. ${b.metin}`), 800);
}

/* ---------- Paneller ---------- */
// Konsolun üstünde yazan canlı bilgiler
function masaVeri() {
  const g = new Date(), son = new Date(); son.setHours(23, 59, 59); const sa = (z) => new Date(z).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }), bugun = D.takvim.filter((k) => k.zaman <= son.getTime() && k.zaman >= g - 36e5).map((k) => `${sa(k.zaman)} ${k.baslik}`), is = D.listeler.flatMap((l) => l.maddeler.filter((m) => !m.bitti).map((m) => m.metin)), s = D.takvim.find((k) => k.zaman > g);
  return { karakterler: D.ayar.karakterler, rutinler: D.ayar.rutinler, olcum: Panel.veri.olcum, canli, mobil: MOBIL, sonraki: s ? `${new Date(s.zaman).toDateString() === g.toDateString() ? sa(s.zaman) : new Date(s.zaman).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })} ${s.baslik}` : '', bugun: [...bugun, ...is].length ? [...bugun, ...is] : ['Bugün için kayıt yok'], hizli: [['Komutlar', yetenekler], ['Tercüman', tercuman], ['Listeler', () => Panel.ac('defter')], ['Haberler', () => Panel.ac('haber')], ['Takvim', () => Panel.ac('takvim')], ['Kişiler', kisiler], ['Araştır', () => { yaziAc(); $('girdi').value = 'Detaylı araştır: '; }], ['Kontrol', kontrol], ['Ayarlar', ayarlar]] };
}
function carkAc() {
  const g = (t) => () => gonder(t); Cark.ac([['ara', 'Komutlar', yetenekler], ['dil', 'Tercüman', tercuman], ['goz', MOBIL ? 'Haberler' : 'Ekrana bak', MOBIL ? () => Panel.ac('haber') : g('Ekranıma bak ve ne olduğunu kısaca anlat.')], ['kam', 'Kameraya bak', g('Kameraya bak, ne görüyorsun?')], ['liste', 'Listeler', () => Panel.ac('defter')], ['takvim', 'Takvim', () => Panel.ac('takvim')], ['muzik', 'Müziği duraklat', g('Müziği duraklat veya devam ettir')], ['kalem', 'Yazarak sor', yaziAc], ['gunes', 'Günlük özet', g('Günlük özetimi anlat')], ['kontrol', 'Sistem kontrolü', kontrol], ['ayar', 'Ayarlar', ayarlar], ['ay', uykuda ? 'Uyandır' : 'Uyku', () => C('uyku', !uykuda)]], kar().ad);
}
function ciz() {
  const k = kar(); document.documentElement.style.setProperty('--r', k.renk); goz.renk = k.renk; goz.girdap = D.ayar.karakter === 'tufan'; goz.kim = D.ayar.karakter; goz.sade = /kure|kokpit/.test(D.ayar.gorunum); kokpit.kalite = D.ayar.kalite; document.body.classList.toggle('hud', D.ayar.gorunum !== 'goz'); document.body.classList.toggle('kure', D.ayar.gorunum === 'kure' || D.ayar.gorunum === 'kokpit');
  const k3 = D.ayar.gorunum === 'kokpit' && !kokpit.yok && !document.body.classList.contains('mini'); document.body.classList.toggle('kokpit', k3); $('gorunumBtn').textContent = D.ayar.gorunum === 'kokpit' ? 'Düz görünüme geç' : '3D kokpite geç';
  const pz = cekirdekler[2]; pz.kalite = D.ayar.kalite; if (D.ayar.kalite === 'yuksek') pz.kapali = false; pz.ac = !k3 && /kure|kokpit/.test(D.ayar.gorunum) && D.ayar.kalite !== 'sade' && !pz.yok; document.body.classList.toggle('plazma', pz.ac && !pz.kapali);
  document.body.classList.toggle('yalniz', D.ayar.panelGizli); $('yalnizBtn').textContent = D.ayar.panelGizli ? 'Panelleri göster' : 'Panelleri gizle'; document.documentElement.style.setProperty('--yazi', D.ayar.yaziBoyu); $('marka').textContent = 'NOVA AI'; $('hikayeBtn').hidden = !D.ayar.hikaye;
  Cip.ciz($('yuva'), D.ayar, (id) => { tik(); C('ayarla', { karakter: id }); });
  const n = new Date(), y = n.getFullYear(), a = n.getMonth(), gunler = new Date(y, a + 1, 0).getDate(), bos = (new Date(y, a, 1).getDay() + 6) % 7;
  const olan = new Set(D.takvim.map((x) => new Date(x.zaman)).filter((d) => d.getMonth() === a && d.getFullYear() === y).map((d) => d.getDate()));
  $('ayAd').textContent = n.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
  $('takvim').replaceChildren(...['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'].map((g) => el('span', { className: 'g', textContent: g })), ...Array.from({ length: bos }, () => el('span')), ...Array.from({ length: gunler }, (_, i) => el('span', { textContent: i + 1, className: (i + 1 === n.getDate() ? 'bugun ' : '') + (olan.has(i + 1) ? 'var' : '') })));
  $('kayitlar').replaceChildren(...(D.takvim.length ? D.takvim.slice(0, 8).map((x) => el('div', { className: 'kayit' }, el('span', { textContent: x.baslik }), el('small', { textContent: new Date(x.zaman).toLocaleString('tr-TR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + ({ gunluk: ', her gün', haftalik: ', her hafta' }[x.tekrar] || '') }), el('button', { textContent: 'Sil', ariaLabel: x.baslik + ' sil', onclick: () => C('kayitSil', x.id) }))) : [el('p', { className: 'sonuk', textContent: 'Kayıt yok. “Yarın 9’da ilacımı hatırlat” diyebilirsiniz.' })]));
  document.body.classList.toggle('yazisiz', !D.ayar.yaziAlani); gizliYaz(); const pn = D.ayar.paneller; document.querySelectorAll('[data-p]').forEach((s) => { if (s.dataset.p in pn) s.hidden = !pn[s.dataset.p]; });
  $('tercBtn').textContent = D.ayar.tercuman ? `Tercüman: ${D.ayar.tercuman}` : 'Tercüman'; $('tercBtn').ariaPressed = !!D.ayar.tercuman;
  const bek = D.listeler.flatMap((l) => l.maddeler.filter((m) => !m.bitti).map((m) => ({ ...m, l: l.ad })));
  $('defter').replaceChildren(...(bek.length ? bek.slice(0, 5).map((m) => Panel.madde(m)) : [el('p', { className: 'sonuk', textContent: '“Alışverişe süt ekle” diyebilirsiniz.' })]), ...(bek.length > 5 ? [el('p', { className: 'sonuk', textContent: `${bek.length - 5} madde daha` })] : []));
  $('rutinler').replaceChildren(...D.ayar.rutinler.map((r) => el('button', { textContent: r.ad, title: r.komut, onclick: () => { if (!D.anahtarVar) return kurulum(); sus(); C('rutin', r.id); } })));
  cekirdekler[3].ac = !k3; if (k3) { kokpit.basla(); kokpit.cipler(); } else kokpit.bitir();
  sayac(); durumYaz(durumAd);
}
async function kurCek() { try { const k = Panel.veri.kur = await C('kur'); $('kur').replaceChildren(...[['USD', 'Dolar'], ['EUR', 'Euro']].filter(([c]) => k[c]).map(([c, a]) => el('div', { className: 'kurSatir' }, el('span', { textContent: a }), el('b', { textContent: Panel.tl(k[c].satis) })))); } catch { $('kur').replaceChildren(el('p', { className: 'sonuk', textContent: 'Kur alınamadı.' })); } }
async function haberCek() { try { const h = Panel.veri.haber = await C('haber'); $('haber').replaceChildren(...h.slice(0, 3).map((x) => el('p', { className: 'haberKisa', textContent: x.baslik }))); } catch (e) { Panel.veri.haber = null; $('haber').replaceChildren(el('p', { className: 'sonuk', textContent: 'Haberler alınamadı.' })); } }
function tik() { hoparlor(); const o = calCtx.createOscillator(), g = calCtx.createGain(), t = calCtx.currentTime; o.type = 'square'; o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(70, t + .06); g.gain.setValueAtTime(.09, t); g.gain.exponentialRampToValueAtTime(.001, t + .09); o.connect(g).connect(calCtx.destination); o.start(t); o.stop(t + .1); }
function sayac() {
  $('odakP').hidden = !D.odak; if (D.odak) { const k = Math.max(0, Math.ceil((D.odak.bitis - Date.now()) / 1000)); $('odakAd').textContent = D.odak.mola ? 'Mola' : `Odak, ${D.odak.i}. tur`; $('odakS').textContent = String(Math.floor(k / 60)).padStart(2, '0') + ':' + String(k % 60).padStart(2, '0'); }
  const ilk = [...D.sayaclar].sort((a, b) => a.bitis - b.bitis)[0]; goz.sayac = D.odak ? Math.max(0, (D.odak.bitis - Date.now()) / 6e4 / D.odak.dk) : ilk ? Math.max(0, (ilk.bitis - Date.now()) / 1000 / ilk.sure) : null;
  $('sayacP').hidden = !D.sayaclar.length;
  $('sayaclar').replaceChildren(...D.sayaclar.map((s) => { const k = Math.max(0, Math.ceil((s.bitis - Date.now()) / 1000)), z = (n) => String(n).padStart(2, '0'); return el('div', { className: 'sayac' }, (k >= 3600 ? Math.floor(k / 3600) + ':' : '') + z(Math.floor(k / 60) % 60) + ':' + z(k % 60), el('small', { textContent: s.ad })); }));
}
let gun = new Date().getDate();
function saat() { const n = new Date(); $('saat').textContent = n.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }); $('tarih').textContent = n.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' }); if (D.sayaclar.length || D.odak) sayac(); if (gun !== n.getDate()) { gun = n.getDate(); ciz(); } }
async function hava() {
  try { const h = await C('hava'); Panel.veri.hava = h; $('hava').replaceChildren(el('p', { className: 'derece', textContent: h.derece + '°' }), el('p', { textContent: `${h.sehir}, ${h.durum}` }), el('p', { className: 'sonuk', textContent: `Hissedilen ${h.hissedilen}°, rüzgâr ${h.ruzgar} km/sa` }), ...h.gunler.map((g, i) => el('div', { className: 'gun', title: `Yağış olasılığı %${g.yagis}` }, el('span', { textContent: i ? new Date(g.tarih + 'T12:00').toLocaleDateString('tr-TR', { weekday: 'short' }) : 'Bugün' }), el('span', { className: 'sonuk', textContent: g.durum }), el('span', { textContent: `${g.enYuksek}° / ${g.enDusuk}°` })))); }
  catch { $('hava').replaceChildren(el('p', { className: 'sonuk', textContent: 'Hava bilgisi alınamadı.' })); }
}
async function sistem() {
  if (document.hidden) return; const s = await C('sistem'); Panel.olc(s); const o = (a, y) => el('div', { className: 'kadran', style: `--d:${y}` }, el('b', { textContent: `%${Math.round(y)}` }), a);
  const l = [...(s.cpu == null ? [] : [o('İşlemci', s.cpu)]), o(`Bellek ${s.ramGB}\u00a0GB`, s.ram)]; if (s.disk) l.push(o(`${MOBIL ? '' : 'Diskte '}${s.disk.bosGB}\u00a0GB boş`, s.disk.dolu));
  if (s.pil != null) l.unshift(o('Pil', s.pil)); const b = MOBIL ? null : await navigator.getBattery?.().catch(() => null); if (b && !(b.charging && b.level === 1)) l.push(o('Pil', b.level * 100)); $('sistem').className = 'kadranlar'; $('sistem').replaceChildren(...l);
}

/* ---------- Pencereler ---------- */
function ac(sinif, ...c) { kapat(); $('kutu').className = sinif; $('kutu').replaceChildren(...c.filter(Boolean)); $('perde').hidden = false; $('kutu').scrollTop = 0; $('kutu').focus(); }
function kapat() { kapatici?.(); kapatici = null; $('perde').hidden = true; $('kutu').replaceChildren(); }
const bas = (t) => el('div', { className: 'bas' }, el('h1', { textContent: t }), el('button', { className: 'ince', textContent: 'Kapat', onclick: kapat }));
const satir = (t, a, g) => el('label', { className: 'satir' }, el('span', {}, t, a ? el('small', { textContent: a }) : null), g);
const onay = (k) => el('input', { type: 'checkbox', checked: D.ayar[k], onchange: (e) => C('ayarla', { [k]: e.target.checked }) });
const sec = (k, l, f = (x) => x) => { const s = el('select', { onchange: (e) => C('ayarla', { [k]: f(e.target.value) }) }, ...l.map(([v, t]) => el('option', { value: v, textContent: t }))); s.value = String(D.ayar[k]); return s; };
const yaz = (k, p) => el('input', { value: D.ayar[k], placeholder: p || '', onchange: async (e) => { await C('ayarla', { [k]: e.target.value.trim() }); if (k === 'sehir') hava(); if (k === 'haberAdresi') haberCek(); } });
function anahtarAlani(bitti) {
  const g = el('input', { type: 'password', placeholder: 'Anahtarı buraya yapıştırın', autocomplete: 'off', ariaLabel: 'Gemini anahtarı' }), h = el('p', { className: 'hatayazi', role: 'status' }), b = el('button', { className: 'dolu', textContent: 'Kaydet ve sına' });
  b.onclick = async () => { if (!g.value.trim()) return; b.disabled = true; h.textContent = 'Sınanıyor…'; try { await C('anahtar', 'gemini', g.value); g.value = ''; h.textContent = 'Anahtar çalışıyor.'; bitti?.(); } catch (e) { h.textContent = e.message; } b.disabled = false; };
  return el('div', {}, el('div', { className: 'yan' }, g, b), h);
}
function kurulum() {
  const adim = (n, t, ...c) => el('div', { className: 'adim' }, el('b', { textContent: n }), el('div', {}, el('p', { textContent: t }), ...c));
  const sahte = (y, a) => el('div', { className: 'sahte' }, el('u', { textContent: y }), a);
  const ad = el('input', { value: D.ayar.kullaniciAdi, placeholder: 'Adınız', ariaLabel: 'Adınız', onchange: (e) => C('ayarla', { kullaniciAdi: e.target.value.trim() }) });
  ac('dar', bas('Üç adımda başlayın'), el('p', { className: 'sonuk', textContent: 'Asistan, Google’ın ücretsiz Gemini anahtarıyla çalışır. Kredi kartı istemez, 18 yaş ve üstü içindir.' }),
    adim(1, 'Google sayfasını açın ve Google hesabınızla girin.', el('button', { className: 'dolu', textContent: 'Google sayfasını aç', style: 'margin-top:8px', onclick: () => C('ac', 'https://aistudio.google.com/apikey') })),
    adim(2, 'Sayfa İngilizcedir. Şu yazan düğmeye basın, sonra çıkan uzun kodu kopyalayın:', sahte('Create API key', '= “Anahtar oluştur”')),
    adim(3, 'Kodu buraya yapıştırın. ' + (MOBIL ? 'Telefonunuzda' : 'Bilgisayarınızda') + ' şifreli saklanır.', el('div', { style: 'margin-top:8px' }, anahtarAlani(() => setTimeout(() => { C('ayarla', { kurulumBitti: true }); kapat(); }, 900)))),
    el('p', { textContent: 'Size nasıl sesleneyim?', style: 'margin-bottom:6px' }), ad);
}
const SESLER = [['Charon', 'Charon, tok erkek'], ['Fenrir', 'Fenrir, sert erkek'], ['Orus', 'Orus, net erkek'], ['Algenib', 'Algenib, boğuk erkek'], ['Puck', 'Puck, canlı erkek'], ['Kore', 'Kore, net kadın'], ['Leda', 'Leda, genç kadın'], ['Aoede', 'Aoede, yumuşak kadın'], ['Zephyr', 'Zephyr, parlak kadın']];
function kisiler() {
  const a = el('input', { placeholder: 'Ad', maxLength: 80, ariaLabel: 'Ad' }), n = el('input', { placeholder: '05xx xxx xx xx', inputMode: 'tel', maxLength: 20, ariaLabel: 'Telefon' }), h = el('p', { className: 'hatayazi', role: 'status' }), q = el('input', { placeholder: 'Kişilerde ara', ariaLabel: 'Kişilerde ara' }), l = el('div'), f = el('input', { type: 'file', accept: '.vcf,text/vcard,text/x-vcard', hidden: true });
  const yenile = async () => { D = await C('durum'); liste(); }, liste = () => { const s = q.value.toLocaleLowerCase('tr'), k = D.kisiler.filter((x) => x.ad.toLocaleLowerCase('tr').includes(s)); l.replaceChildren(...k.slice(0, 200).map((x) => el('div', { className: 'kayit' }, el('span', { textContent: x.ad }), el('small', { textContent: x.no }), el('button', { textContent: 'Sil', ariaLabel: x.ad + ' sil', onclick: async () => { await C('kisi', 'sil', x.id); yenile(); } })))); }; q.oninput = liste;
  f.onchange = async () => { const d = f.files[0]; f.value = ''; if (!d) return; try { h.textContent = `${await C('kisi', 'vcf', await d.text())} kişi aktarıldı.`; yenile(); } catch (e) { h.textContent = e.message; } };
  ac('dar', bas('Kişiler'), el('p', { className: 'sonuk', textContent: MOBIL ? 'Telefon rehberiniz zaten kullanılıyor. Buraya yalnızca rehberde olmayanları ekleyin.' : 'WhatsApp mesajı için kişileri ekleyin. “Annemi 0532… olarak kaydet” de diyebilirsiniz.' }), el('form', { className: 'yan', style: 'margin-top:14px', onsubmit: async (e) => { e.preventDefault(); if (!a.value.trim()) return; try { await C('kisi', 'ekle', a.value, n.value); a.value = n.value = h.textContent = ''; yenile(); } catch (x) { h.textContent = x.message; } } }, a, n, el('button', { className: 'dolu', textContent: 'Ekle' })), h, el('button', { className: 'ince', textContent: 'Telefon rehberinden aktar (.vcf)', style: 'margin-bottom:14px', onclick: () => f.click() }), f, q, l); liste();
}
function sarkiAlani() {
  const h = el('p', { className: 'sonuk', role: 'status', textContent: 'Başka şarkı için YouTube bağlantısını buraya yapıştırın.' });
  return el('div', { style: 'margin:10px 0' }, el('input', { value: D.ayar.sarkiAdres, maxLength: 200, ariaLabel: 'YouTube bağlantısı', onchange: (e) => { const id = sarkiId(e.target.value.trim()); if (!id) { h.className = 'hatayazi'; h.textContent = 'Bu bir YouTube video bağlantısı değil. Şarkı değişmedi.'; return; } C('ayarla', { sarkiAdres: e.target.value = 'https://www.youtube.com/watch?v=' + id }); h.className = 'sonuk'; h.textContent = 'Şarkı kaydedildi.'; } }), h);
}
function komutlarim() {
  const l = D.ayar.ozelKomutlar.map((x) => ({ ...x })), kutu = el('div'), kaydet = () => C('ayarla', { ozelKomutlar: l.map((x) => ({ ...x })) });
  const ciz3 = (odak) => { kutu.replaceChildren(...l.map((x, i) => { const a = (k, o) => el('input', { value: x[k], ...o, onchange: (e) => { x[k] = e.target.value.trim(); kaydet(); } }); return el('div', { className: 'karakter' }, el('label', { className: 'kSoz' }, el('span', { textContent: 'Ben deyince' }), a('soz', { maxLength: 120, placeholder: 'örn. sistem raporu ver' })), el('label', { className: 'kSoz' }, el('span', { textContent: 'Şunu desin' }), a('cevap', { maxLength: 600, placeholder: 'örn. Bütün sistemler çalışıyor efendim' })), el('div', { className: 'yan' }, el('label', { className: 'madde', style: 'flex:1' }, el('input', { type: 'checkbox', checked: x.tarama, onchange: (e) => { x.tarama = e.target.checked; kaydet(); } }), el('span', { textContent: 'Tarama efekti göster' })), el('button', { className: 'ince', textContent: 'Dene', onclick: () => { const y = l[i]; if (!y.soz || !y.cevap) return; kapat(); gonder(y.soz); } }), el('button', { className: 'ince', textContent: 'Sil', onclick: () => { l.splice(i, 1); kaydet(); ciz3(); } }))); }), el('button', { className: 'dolu', textContent: 'Yeni komut', style: 'margin-top:14px', onclick: () => { l.push({ id: crypto.randomUUID().slice(0, 8), soz: '', cevap: '', tarama: false }); ciz3(true); } })); if (odak) kutu.querySelector('.karakter:last-of-type input')?.focus(); };
  ciz3(); return kutu;
}
function pinSatiri() {
  const e = el('input', { type: 'password', inputMode: 'numeric', maxLength: 8, placeholder: 'Şimdiki PIN', ariaLabel: 'Şimdiki PIN', autocomplete: 'off' }), y = el('input', { type: 'password', inputMode: 'numeric', maxLength: 8, placeholder: D.pinVar ? 'Yeni PIN, kaldırmak için boş' : '4-8 rakam', ariaLabel: 'Yeni PIN', autocomplete: 'off' }), h = el('small', { role: 'status', textContent: D.pinVar ? 'PIN açık. Unutursanız aşağıdan sohbeti silince PIN de kalkar' : 'Sohbeti ve geçmişi açmak için sorulur' });
  return el('div', { className: 'satir' }, el('span', {}, 'Sohbet PIN’i', h), el('div', { className: 'yan' }, D.pinVar ? e : null, y, el('button', { className: 'ince', textContent: 'Kaydet', onclick: async () => { if (!D.pinVar && !y.value) return; try { await C('pinKur', e.value, y.value); acikMi = false; gizliYaz(); h.textContent = y.value ? 'PIN kaydedildi' : 'PIN kaldırıldı'; e.value = y.value = ''; } catch (x) { h.textContent = x.message; } } })));
}
function rutinler() {
  const l = D.ayar.rutinler.map((r) => ({ ...r })), kutu = el('div'), kaydet = () => C('ayarla', { rutinler: l.map((r) => ({ ...r })) });
  const ciz2 = () => kutu.replaceChildren(...l.map((r, i) => { const a = (k, o) => el('input', { value: r[k] || '', ...o, onchange: (e) => { r[k] = e.target.value; if (k === 'saat') r.son = ''; kaydet(); } }); return el('div', { className: 'karakter' }, el('div', { className: 'yan' }, a('ad', { maxLength: 30, ariaLabel: 'Rutin adı' }), a('saat', { type: 'time', ariaLabel: 'Her gün saat', style: 'flex:none;width:130px' }), el('button', { className: 'ince', textContent: 'Sil', onclick: () => { l.splice(i, 1); kaydet(); ciz2(); } })), a('komut', { maxLength: 500, ariaLabel: 'Komut', placeholder: 'Ne yapsın?' })); }), el('button', { className: 'ince', textContent: 'Yeni rutin', onclick: () => { l.push({ id: crypto.randomUUID().slice(0, 8), ad: 'Yeni rutin', komut: '', saat: '', son: '' }); kaydet(); ciz2(); } }));
  ciz2(); return kutu;
}
function yedekSatiri() {
  const h = el('p', { className: 'hatayazi', role: 'status' }), f = el('input', { type: 'file', accept: '.json,application/json', hidden: true });
  f.onchange = async () => { const d = f.files[0]; f.value = ''; if (!d) return; try { await C('yedekYukle', await d.text()); D = await C('durum'); h.textContent = 'Yedek yüklendi. Eldekiler silinmedi, eksikler eklendi.'; hava(); } catch (e) { h.textContent = e.message; } };
  return el('div', {}, el('div', { className: 'yan' }, el('button', { className: 'ince', textContent: 'Yedek al', onclick: async () => { try { if (await C('yedekAl')) h.textContent = 'Yedek kaydedildi.'; } catch (e) { h.textContent = e.message; } } }), el('button', { className: 'ince', textContent: 'Yedek yükle', onclick: () => f.click() })), f, h);
}
// Uzun ayar listesini başlıklarına göre sekmelere böler
const SEKME = { 'Genel': ['Gemini anahtarı', 'Siz', 'Hatırlatmalar ve açılış'], 'Görünüm': ['Görünüm', 'Paneller'], 'Konuşma': ['Konuşma', 'Karakterler'], 'WhatsApp': ['WhatsApp'], 'Açılış şarkısı': ['Açılış şarkısı'], 'Komutlarım': ['Komutlarım'], 'Rutinler': ['Rutinler'], 'Gizlilik': ['Gizlilik', 'İzinler', 'Hafıza'], 'Yapay zekâ': ['Yapay zekâ modeli'], 'Sistem': ['Sistem kontrolü', 'Yedek', 'Hakkında'] }; let sekme = 'Genel';
function sekmele(git) {
  const k = $('kutu'), b = k.firstChild, grup = {}; let ad = ''; for (const e of [...k.children].slice(1)) { if (e.tagName === 'H3') ad = e.textContent; (grup[ad] ??= []).push(e); }
  const g = el('div', { className: 'sIc' }), n = el('nav', { className: 'sNav', role: 'tablist' }), sec2 = (s) => { sekme = s; [...n.children].forEach((x) => { x.ariaSelected = x.textContent === s; }); g.replaceChildren(...SEKME[s].flatMap((x) => grup[x] || [])); g.scrollTop = 0; };
  n.append(...Object.keys(SEKME).map((s) => el('button', { textContent: s, role: 'tab', onclick: () => sec2(s) }))); k.className = 'ayar'; k.replaceChildren(b, el('div', { className: 'sKap' }, n, g)); sec2(git || sekme);
}
/* ---------- Sistem kontrolü ---------- */
async function kontrol() {
  const L = [['internet', 'İnternet'], ['anahtar', 'Gemini anahtarı'], ['yazi', 'Yazı modeli'], ['canli', 'Canlı ses'], ['web', 'Web araması'], ['mik', 'Mikrofon'], ['turkce', 'Türkçe okuma sesi'], ['whatsapp', 'WhatsApp'], ['hava', 'Hava'], ['kur', 'Döviz'], ['haber', 'Haberler'], ['radyo', 'Radyo']], ozet = el('p', { className: 'kOrta', role: 'status', textContent: 'Kontrol ediliyor…' }), kap = el('div'), kop = el('button', { className: 'dolu', textContent: 'Sonucu kopyala', hidden: true });
  const yer = {
    async mik() { if (canli) return 'Şu an kullanımda, çalışıyor'; let a; try { a = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { throw new Error(e.name === 'NotFoundError' ? 'Mikrofon takılı değil.' : 'İzin verilmemiş. ' + (MOBIL ? 'Telefon Ayarları > Uygulamalar > NOVA AI > İzinler' : 'Windows Ayarlar > Gizlilik > Mikrofon') + ' bölümünden açın.'); } const c = new AudioContext(), n = c.createAnalyser(), b = new Uint8Array(n.fftSize); let en = 0; c.createMediaStreamSource(a).connect(n); for (let i = 0; i < 20; i++) { await new Promise((r) => setTimeout(r, 80)); n.getByteTimeDomainData(b); for (const v of b) en = Math.max(en, Math.abs(v - 128)); } a.getTracks().forEach((t) => t.stop()); c.close(); if (!en) throw new Error('Mikrofon açık ama hiç ses gelmiyor. Sessize alınmış olabilir.'); return 'Ses geliyor'; },
    async turkce() { if (!turkceSes()) await new Promise((r) => setTimeout(r, 700)); if (turkceSes()) return 'Var'; throw new Error(MOBIL ? 'Telefon ayarlarında “Metin okuma” bölümünden Türkçe sesi indirin.' : 'Windows Ayarlar > Zaman ve dil > Konuşma bölümünden Türkçe ses ekleyin. Canlı konuşma bundan etkilenmez.'); },
  };
  const sat = Object.fromEntries(L.map(([k, a]) => { const s = el('div', { className: 'kon' }, el('i'), el('b', { textContent: a }), el('span', { textContent: 'Bekliyor' })); kap.append(s); return [k, s]; })), rapor = []; ac('dar', bas('Sistem kontrolü'), ozet, kap, kop); let acikP = true, kotu = 0; kapatici = () => { acikP = false; };
  for (const [k, a] of L) { if (!acikP) return; const s = sat[k]; s.dataset.d = 'bak'; s.lastChild.textContent = 'Bakılıyor…'; try { const r = await (yer[k] ? yer[k]() : C('sina', k)); s.dataset.d = 'iyi'; s.lastChild.textContent = r; rapor.push(`TAMAM ${a}: ${r}`); } catch (e) { kotu++; s.dataset.d = 'kotu'; s.lastChild.textContent = e.message; rapor.push(`SORUN ${a}: ${e.message}`); } }
  ozet.textContent = kotu ? `${L.length - kotu} parça çalışıyor, ${kotu} parçaya bakmanız gerek.` : 'Her şey çalışıyor.'; kop.hidden = false; kop.onclick = () => { C('panoYaz', `NOVA AI ${D.surum}, ${MOBIL ? 'telefon' : 'Windows'}\n${rapor.join('\n')}\nSon hatalar:\n${hatalar.slice(-10).join('\n') || 'yok'}`); kop.textContent = 'Kopyalandı'; };
}
function ayarlar() {
  const karakter = ([id, k]) => {
    const kaydet = (d) => { D.ayar.karakterler[id] = { ...D.ayar.karakterler[id], ...d }; C('ayarla', { karakterler: D.ayar.karakterler }); };
    const s = el('select', { ariaLabel: 'Ses', style: 'width:190px', onchange: (e) => kaydet({ ses: e.target.value }) }, ...SESLER.map(([v, t]) => el('option', { value: v, textContent: t }))); s.value = k.ses;
    return el('div', { className: 'karakter' }, el('div', { className: 'yan' }, el('input', { type: 'color', value: k.renk, ariaLabel: 'Renk', onchange: (e) => kaydet({ renk: e.target.value }) }), el('input', { value: k.ad, maxLength: 16, ariaLabel: 'Ad', onchange: (e) => kaydet({ ad: e.target.value.trim() || k.ad }) }), s, el('button', { className: 'ince', textContent: 'Sıfırla', onclick: async () => { await C('karakterSifirla', id); D = await C('durum'); ayarlar(); } })), el('textarea', { value: k.huy, rows: 2, maxLength: 600, ariaLabel: 'Kişilik', onchange: (e) => kaydet({ huy: e.target.value }) }));
  };
  const model = (t) => [['', 'Otomatik (önerilen)'], ...(D.modeller?.[t] || []).map((m) => [m, m])], dk = [[0, 'Kapalı'], [30, '30 dakikada bir'], [60, 'Saatte bir'], [120, '2 saatte bir']];
  const yedek = el('input', { type: 'password', placeholder: D.yedekVar ? 'Kayıtlı. Değiştirmek için yazın' : 'Servisin anahtarı', autocomplete: 'off', onchange: async (e) => { try { await C('anahtar', 'yedek', e.target.value); e.target.value = ''; e.target.placeholder = 'Kaydedildi'; } catch (h) { hata(h.message); } } });
  let emin = false; const sil = el('button', { className: 'ince', textContent: 'Sohbeti sil', onclick: async () => { if (!emin) { emin = true; sil.textContent = 'Eminseniz bir daha basın'; return; } await C('gecmisSil'); D = await C('durum'); sohbetCiz(); sil.textContent = 'Silindi'; } });
  ac('', bas('Ayarlar'),
    el('h3', { textContent: 'Gemini anahtarı' }), el('p', { className: 'sonuk', textContent: D.anahtarVar ? 'Anahtar kayıtlı. Değiştirmek için yenisini yapıştırın.' : 'Henüz anahtar yok.', style: 'margin-bottom:8px' }), anahtarAlani(), el('button', { className: 'ince', textContent: 'Nasıl alacağımı göster', onclick: kurulum }),
    el('h3', { textContent: 'Görünüm' }), satir('Arayüz', '', sec('gorunum', [['kokpit', '3D kokpit'], ['kure', 'Canlı küre'], ['hud', 'Hologram'], ['goz', 'Canlı göz']])), satir('Küre kalitesi', 'Program ağır çalışırsa Hafif seçin', sec('kalite', [['oto', 'Otomatik'], ['yuksek', 'Yüksek'], ['sade', 'Hafif']])), satir('Yazı boyutu', '', sec('yaziBoyu', [[1, 'Normal'], [1.15, 'Büyük'], [1.3, 'Çok büyük']], Number)), satir('Cevap kartlarını göster', 'Hava, döviz, web gibi sonuçlar kürenin altında çıkar', onay('kartlar')), MOBIL ? null : satir('Yan panelleri gizle', '', onay('panelGizli')), el('h3', { textContent: 'Siz' }), satir('Adınız', '', yaz('kullaniciAdi')), satir('Şehir', 'Hava durumu için', yaz('sehir')),
    el('h3', { textContent: 'Konuşma' }), satir('Program açılınca dinlemeye başlasın', 'Mikrofon siz dokunmadan açılır', onay('acilistaDinle')), satir('Yazı kutusu ve Konuş düğmesi görünsün', 'Kapalıyken holograma veya küreye dokunarak konuşursunuz', onay('yaziAlani')), satir('Yalnızca adını söyleyince cevap versin', 'Yanındakilerle konuşurken araya girmez', onay('sadeceAdim')), satir('Yazılı cevapları da seslendir', MOBIL ? 'Telefonun Türkçe sesiyle okunur' : 'Windows’un Türkçe sesiyle okunur', onay('yaziyiSeslendir')), satir('Asistanın ses düzeyi', '', el('input', { type: 'range', min: 0, max: 1.5, step: .05, value: D.ayar.sesSeviyesi, onchange: (e) => { D.ayar.sesSeviyesi = +e.target.value; if (cikis) cikis.gain.value = +e.target.value; C('ayarla', { sesSeviyesi: +e.target.value }); } })),
    el('h3', { textContent: 'Karakterler' }), ...Object.entries(D.ayar.karakterler).map(karakter),
    el('h3', { textContent: 'WhatsApp' }), satir('Mesaj gönderilmeden önce', 'Bu sürede vazgeçebilirsiniz', sec('gonderBekle', [[4, '4 saniye bekle'], [6, '6 saniye bekle'], [12, '12 saniye bekle'], [0, 'Hep ben onaylayayım']], Number)), el('div', { className: 'yan' }, el('button', { className: 'ince', textContent: 'Kişileri düzenle', onclick: kisiler }), MOBIL ? el('button', { className: 'ince', textContent: 'Kendiliğinden göndermeyi aç', onclick: () => gondericiKur() }) : null),
    el('h3', { textContent: 'Gizlilik' }), satir('Sohbet yazıları gizli dursun', 'Göz düğmesiyle geçici olarak açabilirsiniz', el('input', { type: 'checkbox', checked: D.ayar.sohbetGizli, onchange: (e) => { const v = e.target.checked; if (v) { acikMi = false; C('ayarla', { sohbetGizli: true }); } else { e.target.checked = true; pinIste(async () => { await C('ayarla', { sohbetGizli: false }); D = await C('durum'); ayarlar(); }); } } })), satir(MOBIL ? 'Sohbeti telefona kaydet' : 'Sohbeti bilgisayara kaydet', 'Kapalıyken program kapanınca silinir. Kayıtlar şifrelidir', onay('sohbetKaydet')),
    pinSatiri(),
    el('h3', { textContent: 'Paneller' }), ...[['hava', 'Hava'], ['kur', 'Döviz'], ['haber', 'Haberler'], ['sistem', MOBIL ? 'Telefon' : 'Bilgisayar'], ['takvim', 'Takvim'], ['defter', 'Yapılacaklar'], ['kayit', 'Yaklaşanlar']].map(([k, t]) => satir(t, '', el('input', { type: 'checkbox', checked: D.ayar.paneller[k], onchange: (e) => C('ayarla', { paneller: { ...D.ayar.paneller, [k]: e.target.checked } }) }))), satir('Haber adresi (RSS)', 'Kendi haber sitenizin RSS adresini de yazabilirsiniz', yaz('haberAdresi')),
    el('h3', { textContent: 'Açılış şarkısı' }), satir('Program açılınca şarkı çalsın', 'YouTube’dan çalar, internet gerekir', onay('sarkiAcik')), sarkiAlani(), satir('Şarkının sesi', 'Asistan konuşurken kendiliğinden kısılır', sec('sarkiSes', [[20, 'Çok kısık'], [35, 'Kısık'], [50, 'Orta'], [75, 'Yüksek'], [100, 'En yüksek']], Number)), el('div', { className: 'yan' }, el('button', { className: 'dolu', textContent: 'Şimdi çal', onclick: () => { kapat(); sarkiCal(); } }), el('button', { className: 'ince', textContent: 'Şarkıyı kapat', onclick: sarkiSus })),
    el('h3', { textContent: 'Komutlarım' }), el('p', { className: 'sonuk', textContent: 'Soldaki sözü söyleyince veya yazınca asistan sağdaki cevabı aynen verir. “Bundan sonra … deyince … de” diyerek sesle de öğretebilirsiniz.' }), komutlarim(),
    el('h3', { textContent: 'Rutinler' }), el('p', { className: 'sonuk', textContent: 'Tek düğmeyle çalışan hazır komutlar. ' + (MOBIL ? 'Saat yazarsanız her gün o saatte bildirim gelir, dokununca çalışır.' : 'Saat yazarsanız her gün o saatte kendiliğinden çalışır.') }), rutinler(),
    el('h3', { textContent: 'İzinler' }), MOBIL ? null : satir('Ekrana bakabilsin', 'Görüntü yalnızca siz isteyince Google’a gönderilir', onay('ekranIzni')), satir('Kamerayı kullanabilsin', 'Tek kare çekilir, kamera hemen kapanır', onay('kameraIzni')), MOBIL ? null : satir('Dosyalarımı arayıp okuyabilsin', 'Masaüstü, Belgeler, İndirilenler, Resimler, Müzik, Videolar', onay('dosyaIzni')),
    el('h3', { textContent: 'Hatırlatmalar ve açılış' }), satir('Su iç hatırlatması', '', sec('suHatirlat', dk, Number)), satir('Mola hatırlatması', '', sec('molaHatirlat', dk, Number)), MOBIL ? null : satir('Pencereyi kapatınca arka planda kalsın', 'Hatırlatıcılar için gerekir; mikrofon kapanır', onay('arkaPlanda')), MOBIL ? null : satir('Bilgisayar açılınca başlasın', '', onay('acilistaBaslat')), satir('Hikâye modu görünsün', '', onay('hikaye')),
    el('h3', { textContent: 'Yapay zekâ modeli' }), satir('Yazı modeli', '', sec('yaziModeli', model('yazi'))), satir('Canlı ses modeli', '', sec('canliModel', model('canli'))),
    el('p', { className: 'sonuk', textContent: 'Yedek yapay zekâ: Gemini kotası dolunca yazılı sohbet buradan sürer. Groq, OpenRouter ' + (MOBIL ? '' : 'ya da bilgisayarınızdaki Ollama ') + 'olabilir. Kamera ve web araması yedekte çalışmaz.', style: 'margin:12px 0' }),
    satir('Yedek adresi', '', yaz('yedekAdres', 'https://api.groq.com/openai/v1')), satir('Yedek model adı', '', yaz('yedekModel')), satir('Yedek anahtarı', '', yedek),
    el('h3', { textContent: 'Hafıza' }), ...(D.hafiza.length ? D.hafiza.map((h) => el('div', { className: 'hafiza' }, el('span', { textContent: h.bilgi }), el('button', { textContent: 'Unut', onclick: async (e) => { await C('hafizaSil', h.id); e.target.parentNode.remove(); } }))) : [el('p', { className: 'sonuk', textContent: 'Henüz bir şey öğrenmedim. “Kahveyi şekersiz içerim, hatırla” diyebilirsiniz.' })]),
    el('div', { style: 'margin-top:14px' }, sil),
    el('h3', { textContent: 'Sistem kontrolü' }), el('p', { className: 'sonuk', textContent: 'Bir şey çalışmıyorsa önce bunu yapın. Her parçayı dener, sorunluysa ne yapacağınızı yazar.', style: 'margin-bottom:10px' }), el('button', { className: 'dolu', textContent: 'Kontrolü başlat', onclick: kontrol }),
    el('h3', { textContent: 'Yedek' }), el('p', { className: 'sonuk', textContent: 'Ayarlar, hafıza, takvim, listeler, notlar ve kişiler tek dosyada. Bilgisayarla telefon arasında taşıyabilirsiniz. Anahtar, PIN ve sohbet yedeğe girmez.', style: 'margin-bottom:10px' }), yedekSatiri(),
    el('h3', { textContent: 'Hakkında' }), el('p', { textContent: `NOVA AI ${D.surum}. Yapan, tasarlayan ve geliştiren: Samet Şahin.` }), el('p', { className: 'sonuk', textContent: 'Konuşmalarınız doğrudan Google Gemini’ye gider. Geçmiş, hafıza ve takvim yalnızca bu ' + (MOBIL ? 'telefonda' : 'bilgisayarda') + ' durur.' })); sekmele();
}
async function telefonAc() {
  const g = el('div', {}, el('p', { textContent: 'Hazırlanıyor…' })); ac('dar', bas('Telefondan kumanda'), g);
  try {
    const t = await C('telefon', true);
    g.replaceChildren(el('p', { textContent: 'Telefonunuzun kamerasıyla bu kodu okutun. Telefon ile bilgisayar aynı Wi-Fi’da olmalı.' }), el('img', { className: 'qr', src: t.qr, alt: 'Bağlantı QR kodu' }), el('p', { className: 'sonuk', textContent: 'Windows izin sorarsa “Özel ağlar” seçiliyken izin verin. Kodu kimseyle paylaşmayın: okutan herkes bu bilgisayara komut verebilir.' }), el('button', { className: 'ince', textContent: 'Telefon bağlantısını kapat', style: 'margin-top:14px', onclick: async () => { await C('telefon', false); kapat(); } }));
  } catch (e) { g.replaceChildren(el('p', { className: 'hatayazi', textContent: e.message })); }
}
/* ---------- Robot süpürgeler ---------- */
function robotlar() {
  const g = el('div', {}, el('p', { textContent: 'Yükleniyor…' })), ag = el('div'), not = el('p', { className: 'sonuk', role: 'status', style: 'margin-top:12px' }); let acikP = true, z;
  ac('', bas('Robotlarım'), g, not, el('h3', { textContent: 'Ev ağında ara' }), el('p', { className: 'sonuk', textContent: 'Robotların açık mı diye bakar, ayarlarını değiştirmez. Windows sorarsa “Özel ağlar” için izin verin.', style: 'margin-bottom:10px' }), ag);
  kapatici = () => { acikP = false; clearTimeout(z); };
  const ara = el('button', { className: 'ince', textContent: 'Ağda ara', onclick: async () => {
    ara.disabled = true; ara.textContent = 'Aranıyor, 9 saniye…'; let m;
    try { const l = await C('robot', 'ara'); m = l.length ? l.map((x) => { const r = D.ayar.robotlar.find((y) => y.id === x.id); return `${r ? r.ad : 'Tuya cihazı'}: ${x.ip}`; }) : ['Tuya cihazı bulunamadı. Robot açık ve aynı modeme bağlı olmalı.']; } catch (e) { m = [e.message]; }
    if (acikP) { ag.replaceChildren(ara, ...m.map((t) => el('p', { textContent: t, style: 'margin-top:10px' }))); ara.disabled = false; ara.textContent = 'Yeniden ara'; }
  } }); ag.append(ara);
  const tazele = async () => { D = await C('durum'); await ciz3(); };
  const kur = () => {
    const id = el('input', { placeholder: 'Access ID', ariaLabel: 'Access ID', autocomplete: 'off' }), sir = el('input', { type: 'password', placeholder: 'Access Secret', ariaLabel: 'Access Secret', autocomplete: 'off' }), b = el('select', { ariaLabel: 'Veri merkezi' }, ...[['eu', 'Orta Avrupa (Central Europe)'], ['weu', 'Batı Avrupa (Western Europe)'], ['us', 'Amerika (Western America)']].map(([v, t]) => el('option', { value: v, textContent: t }))), k = el('button', { className: 'dolu', textContent: 'Bağla' }); b.value = D.ayar.tuyaBolge;
    const adim = ['Robotu telefonda “Smart Life” uygulamasına ekleyin. Üretici uygulamasından çıkabilir ve haritası silinebilir; önce haritanın ekran görüntüsünü alın.', 'Aşağıdaki düğmeyle Tuya sitesini açın, ücretsiz hesap açın.', 'Solda “Cloud” (Bulut) bölümüne girin, “Create Cloud Project” (Proje oluştur) düğmesine basın. Industry: “Smart Home”, Data Center: “Central Europe Data Center” seçin.', 'Projede “Devices” (Cihazlar), sonra “Link App Account” (Uygulama hesabı bağla) deyin. Çıkan QR kodu Smart Life uygulamasındaki tarayıcıyla okutun.', 'Projenin “Overview” (Genel bakış) sayfasındaki Access ID ve Access Secret yazılarını buraya yapıştırın.'];
    return [el('p', { textContent: 'Tuya altyapılı robotlar (örneğin Şımart Katya T) bir kez bağlanır, sonra sesle yönetilir.' }), el('ol', { className: 'adimlar' }, ...adim.map((t) => el('li', { textContent: t }))), el('button', { className: 'ince', textContent: 'Tuya sitesini aç', onclick: () => C('ac', 'https://iot.tuya.com/') }),
      el('form', { className: 'rForm', onsubmit: async (e) => { e.preventDefault(); k.disabled = true; not.textContent = 'Bağlanıyor…'; try { const r = await C('robot', 'bagla', { id: id.value, sir: sir.value, bolge: b.value }); if (!acikP) return; not.textContent = r.robot ? `${r.robot} robot süpürge bağlandı.` : `Bağlantı kuruldu ama hesapta robot süpürge yok (${r.toplam} cihaz var). Smart Life’a ekleyip “Listeyi yenile” deyin.`; await tazele(); } catch (h) { not.textContent = h.message; k.disabled = false; } } }, id, sir, b, k)];
  };
  const dugme = (r, t, is, s = 'ince') => el('button', { className: s, textContent: t, onclick: async (e) => { const d = e.currentTarget; d.disabled = true; try { not.textContent = await C('robot', 'yap', r.id, is); clearTimeout(z); z = setTimeout(() => acikP && ciz3(), 3500); } catch (h) { not.textContent = h.message; } d.disabled = false; } });
  async function ciz3() {
    let v; try { v = await C('robot', 'liste'); } catch (e) { g.replaceChildren(el('p', { className: 'hatayazi', textContent: e.message })); return; } if (!acikP) return;
    if (!v.bagli) return g.replaceChildren(...kur());
    let emin = false; const ayir = el('button', { className: 'ince', textContent: 'Bağlantıyı kaldır', onclick: async () => { if (!emin) { emin = true; ayir.textContent = 'Eminseniz bir daha basın'; return; } await C('robot', 'ayir'); not.textContent = ''; await tazele(); } });
    g.replaceChildren(...(v.robotlar.length ? v.robotlar.map((r) => el('div', { className: 'robot' }, el('input', { value: r.ad, maxLength: 40, ariaLabel: 'Robotun adı', title: 'Adını değiştirebilirsiniz', onchange: async (e) => { await C('robot', 'adla', r.id, e.target.value); D = await C('durum'); } }), el('p', { className: r.hata ? 'hatayazi' : '', textContent: r.hata || `Şu an ${r.durum}${r.sarj == null ? '' : `, şarj %${r.sarj}`}` }), el('div', { className: 'yan' }, dugme(r, 'Başlat', 'baslat', 'dolu'), dugme(r, 'Durdur', 'durdur'), dugme(r, 'Şarja dön', 'sarja_don'), dugme(r, 'Yerini bul', 'bul')))) : [el('p', { textContent: 'Hesapta robot süpürge yok. Robotu Smart Life uygulamasına ekleyip listeyi yenileyin.' })]),
      el('div', { className: 'yan', style: 'margin-top:16px' }, el('button', { className: 'ince', textContent: 'Listeyi yenile', onclick: async () => { try { const r = await C('robot', 'yenile'); not.textContent = `${r.robot} robot süpürge bulundu.`; await tazele(); } catch (h) { not.textContent = h.message; } } }), ayir));
  }
  ciz3();
}
function gecmis() {
  const l = el('div', { className: 'gecmis' }, ...(D.gecmis.length ? D.gecmis.map((m) => el('div', { className: 'm ' + m.kim }, m.metin, el('small', { textContent: new Date(m.zaman).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) }))) : [el('p', { className: 'sonuk', textContent: 'Henüz konuşma yok.' })]));
  ac('', bas('Geçmiş'), l); $('kutu').scrollTop = 1e9;
}
const YETENEK = MOBIL ? { 'Telefon': ['Annemi ara', 'Feneri aç', 'Sabah 7’ye alarm kur', 'Sesi yüzde 40 yap', 'WhatsApp’ı aç'], 'Mesaj': ['Anneme WhatsApp’tan “yoldayım” gönder', 'Kopyaladığım yazıyı düzelt'], 'Günlük işler': ['Yarın 9’da ilacımı hatırlat', 'Alışveriş listesine süt ve ekmek ekle', 'Not al: toplantı salı günü', '25 dakikalık odak başlat'], 'Bilgi': ['Dolar kaç lira?', 'Son haberleri oku', 'Hafta sonu hava nasıl?', 'Bugünkü maçları araştır', 'Bugünkü namaz vakitleri'], 'Kamera': ['Kameraya bak, bu ne?', 'Kameradaki yazıyı Türkçeye çevir'], 'Eğlence ve yol': ['Barış Manço çal', 'TRT Türkü radyosunu aç', 'İzmir’e yol tarifi aç', 'Uyku moduna geç'] } : { 'Günlük işler': ['Yarın 9’da ilacımı hatırlat', 'Alışveriş listesine süt ve ekmek ekle', 'Not al: toplantı salı günü', '25 dakikalık odak başlat', '10 dakikalık sayaç kur'], 'İnternet ve bilgi': ['Bugünkü maçları araştır', 'En iyi uygun fiyatlı telefonları karşılaştır', 'Zeytin ağacı resimleri göster', 'sahibinden’de kiralık daire ara', 'Bugünkü namaz vakitleri', 'Dolar kaç lira?', 'Son haberleri oku'], 'Bilgisayar': ['Hesap makinesini aç', 'Sesi yüzde 40 yap', 'Parlaklığı yüzde 60 yap', 'Masaüstünü göster', 'Bilgisayarı kilitle', 'Ekran görüntüsü al'], 'Yazı ve dosya': ['Kopyaladığım yazıyı düzelt', 'Bana güçlü bir şifre üret', 'İzin dilekçesi hazırla', 'Son indirdiğim PDF’yi özetle', 'Ekrandaki İngilizceyi çevir'], 'Eğlence ve iletişim': ['Barış Manço çal', 'Sonraki şarkıya geç', 'Anneme WhatsApp’tan “geliyorum” gönder', 'TRT Türkü radyosunu aç', 'Uyku moduna geç', 'İzmir’e yol tarifi aç'], 'Robot süpürge': ['Robot süpürgeyi başlat', 'Süpürgeyi durdur', 'Süpürgeyi şarja gönder', 'Süpürgenin şarjı kaç?'] };
function yetenekler() { // Komut arama: ayar, çip, rutin veya örnek bulur; yoksa yazılanı sorar
  const is = [['Komutlarımı düzenle', () => { sekme = 'Komutlarım'; ayarlar(); }], ['Komut çarkı', carkAc], ...(document.body.classList.contains('kokpit') ? [['Açılışı yeniden oynat', () => kokpit.acilis()], ['Görünümü ortala', () => kokpit.ortala()], ['Panelleri yerine diz', () => kokpit.duzenSifirla()]] : []), [D.ayar.gorunum === 'kokpit' ? 'Düz görünüme geç' : '3D kokpite geç', () => $('gorunumBtn').click()], ['Uyku moduna geç', () => C('uyku', true)], ['Sesli tercüman', tercuman], ['Ayarlar', ayarlar], ['Sistem kontrolü', kontrol], ['Geçmiş konuşmalar', () => pinIste(gecmis)], ['Kişiler', kisiler], ['Listeler ve notlar', () => Panel.ac('defter')], ['Takvim', () => Panel.ac('takvim')], ['Haberler', () => Panel.ac('haber')], ['Döviz çevir', () => Panel.ac('kur')], [MOBIL ? 'Resim göster' : 'Resim göster', () => $('dosya').click()], ...(MOBIL ? [] : [['Robotlarım', robotlar], ['Telefondan kumanda', telefonAc], [D.ayar.panelGizli ? 'Panelleri göster' : 'Panelleri gizle', () => $('yalnizBtn').click()], ['Küçük pencere', () => C('mini', true)]]), ...(D.ayar.hikaye ? [['Hikâye oyna', hikaye]] : [])];
  const h = [...is.map(([a, f]) => ['Program', a, f]), ...Object.entries(D.ayar.karakterler).map(([id, k]) => ['Çip', k.ad, () => { tik(); C('ayarla', { karakter: id }); }]), ...D.ayar.ozelKomutlar.filter((k) => k.soz && k.cevap).map((k) => ['Komutlarım', k.soz, () => gonder(k.soz)]), ...D.ayar.rutinler.map((r) => ['Rutin', r.ad, () => C('rutin', r.id)]), ...Object.entries(YETENEK).flatMap(([b, l]) => l.map((t) => [b, t, () => gonder(t)]))], q = el('input', { placeholder: 'Komut arayın ya da sorunuzu yazın', ariaLabel: 'Komut ara', autocomplete: 'off' }), l = el('div', { className: 'komutlar' }), n = (s) => s.toLocaleLowerCase('tr'), git = (f) => { kapat(); f(); };
  const ciz2 = () => { const s = n(q.value.trim()), u = h.filter((x) => !s || s.split(/\s+/).every((k) => n(x[1] + ' ' + x[0]).includes(k))), gr = {}; u.forEach((x) => (gr[x[0]] ??= []).push(x)); l.replaceChildren(...(s ? [el('button', { className: 'dolu', textContent: `“${q.value.trim().slice(0, 60)}” diye sor`, onclick: () => git(() => gonder(q.value)) })] : []), ...Object.entries(gr).flatMap(([b, k]) => [el('h3', { textContent: b }), el('div', { className: 'ornek sol' }, ...k.map((x) => el('button', { textContent: x[1], onclick: () => git(x[2]) })))])); return u; };
  q.oninput = ciz2; q.onkeydown = (e) => { if (e.key !== 'Enter' || !q.value.trim()) return; e.preventDefault(); const u = ciz2(); git(u.length === 1 ? u[0][2] : () => gonder(q.value)); }; ac('', bas('Komutlar'), q, l); ciz2(); if (!MOBIL) q.focus();
}
function tercuman() {
  const sec = async (d) => { await C('ayarla', { tercuman: d }); kapat(); if (d && !canli) konus(); };
  ac('dar', bas('Sesli tercüman'), el('p', { textContent: 'Karşınızdakinin dilini seçin. Siz Türkçe konuşun, o kendi dilinde konuşsun; ikisini de sesle çevirir.' }), el('div', { className: 'ornek sol', style: 'margin:18px 0' }, ...['İngilizce', 'Almanca', 'Arapça', 'Rusça', 'Fransızca', 'İspanyolca', 'İtalyanca', 'Farsça', 'Azerice', 'Kürtçe'].map((d) => el('button', { textContent: d, ariaPressed: D.ayar.tercuman === d, onclick: () => sec(d) }))), D.ayar.tercuman ? el('button', { className: 'dolu', textContent: 'Tercümanı kapat', onclick: () => sec('') }) : null);
}
function hikaye() { ac('tam'); kapatici = Hikaye.ac($('kutu'), kapat); }
async function kamera() {
  let a; try {
    a = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: MOBIL ? 'environment' : 'user' } }); const v = el('video', { srcObject: a, muted: true, playsInline: true }); await v.play(); await new Promise((r) => setTimeout(r, 900));
    const c = el('canvas', { width: v.videoWidth, height: v.videoHeight }); c.getContext('2d').drawImage(v, 0, 0); window.sahin.kameraSonuc({ veri: c.toDataURL('image/jpeg', .85).split(',')[1] });
  } catch { window.sahin.kameraSonuc({ hata: 'Kamera bulunamadı veya izin verilmedi.' }); } finally { a?.getTracks().forEach((t) => t.stop()); }
}

/* ---------- Bağlantılar ---------- */
const dinle = window.sahin.dinle;
dinle('veri', (v) => { D = v; ciz(); }); dinle('mesaj', (m) => { if (m) { D.gecmis.push(m); m.yeni = true; if (m.kaynak === 'rutin' && m.kim === 'asistan' && !canli) { if (turkceSes()) seslendir(m.metin); else bildirim({ baslik: 'Rutin', metin: m.metin }); } } mesaj(m); }); dinle('ses', cal); dinle('sus', sus); dinle('hata', hata); dinle('kamera', kamera); dinle('bildirim', bildirim); dinle('kisayol', konus);
dinle('bilgi', (t) => bildirim({ baslik: 'Bilgi', metin: t })); dinle('sesBitti', () => { if (!kaynaklar.size && canli) durumYaz('dinliyor'); });
dinle('durum', (d) => { if (d === 'bos' && canli && durumAd !== 'dusunuyor') { canli = false; mikKapat(); mikDugme(); } durumYaz(d); });
dinle('altyazi', (a) => { $('altyazi').className = 'altyazi ' + a.kim; $('altyazi').textContent = a.metin.slice(-170); });
dinle('arac', (a) => { if (a) { $('durum').textContent = (ARAC[a] || 'Hallediyorum') + '…'; goz.dusun = 1; } else durumYaz(durumAd); });
$('gozBtn').onclick = () => { if (gizliMi()) pinIste(() => { acikMi = true; gizliYaz(); }); else if (D.ayar.sohbetGizli) { acikMi = false; gizliYaz(); } else C('ayarla', { sohbetGizli: true }); };
/* Uyku, radyo, web, WhatsApp onayı */
dinle('uyku', (u) => { uykuda = u.acik; kokpit.uyku = uykuda; document.body.classList.toggle('uyku', uykuda); $('uykuBtn').textContent = uykuda ? 'Uyandır' : 'Uyku'; sus(); if (uykuda) { radyoCal(null); sarkiSus(); } durumYaz(canli ? 'dinliyor' : 'bos'); if (MOBIL) Kopru.los(uykuda); if (!canli && !u.sessiz && D.anahtarVar) konus(true); });
function radyoCal(r) {
  radyo?.pause(); if (radyo) radyo.src = ''; radyo = null; $('radyoBar').hidden = !r; if (!r) return;
  const a = radyo = new Audio(r.adres); a.volume = .8; $('radyoAd').textContent = r.ad; const boz = () => { if (radyo === a) { radyoCal(null); bildirim({ baslik: 'Radyo açılamadı', metin: `${r.ad} şu an yayın vermiyor. Başka bir radyo deneyin.` }); } }; a.onerror = boz; a.play().catch(boz);
}
/* Açılış şarkısı: YouTube'un kendi oynatıcısında çalar */
let sarki = null, sarkiT = 0;
const sarkiId = (u) => (/(?:[?&]v=|youtu\.be\/|\/embed\/|\/shorts\/|\/live\/)([\w-]{11})(?![\w-])/.exec(u || '') || [])[1];
function sarkiSus() { clearInterval(sarkiT); if (MOBIL && sarki) Kopru.sarkiKapat(); sarki = null; $('sarkiYer').replaceChildren(); $('sarkiKart').hidden = true; }
function sarkiCal() {
  const id = sarkiId(D.ayar.sarkiAdres); sarkiSus(); if (!id) return; radyoCal(null);
  // Telefonda oynatıcı ayrı, yetkisiz bir pencerede durur; buradaki kutu yalnızca yerini gösterir
  const adres = `https://www.youtube.com/embed/${id}?autoplay=1&playsinline=1&rel=0&hl=tr&enablejsapi=1`, bas0 = Date.now();
  const f = sarki = MOBIL ? el('div', { className: 'sarkiBos' }) : el('iframe', { title: 'Açılış şarkısı', allow: 'autoplay; encrypted-media', referrerPolicy: 'strict-origin-when-cross-origin', src: adres }); let caldi = false, mesgul = false;
  const olmadi = () => { clearInterval(sarkiT); if (MOBIL) Kopru.sarkiKapat(); $('sarkiYer').replaceChildren(el('p', { textContent: 'Şarkı burada açılamadı. İnternetinizi kontrol edin.' }), el('button', { className: 'ince', textContent: 'YouTube’da aç', onclick: () => { C('ac', 'https://www.youtube.com/watch?v=' + id); sarkiSus(); } })); };
  f.durum = (r) => { if (sarki !== f) return; if (r.calar) caldi = true; if (r.bitti) sarkiSus(); else if (r.hata) olmadi(); };
  $('sarkiYer').replaceChildren(f); $('sarkiKart').hidden = false; if (MOBIL) Kopru.sarkiAc(id, D.ayar.sarkiSes);
  sarkiT = setInterval(async () => {
    const v = D.ayar.sarkiSes / 100 * (kaynaklar.size || speechSynthesis.speaking ? .2 : canli ? .4 : 1); // konuşurken kısılır
    if (MOBIL) { const k = f.getBoundingClientRect(), ortulu = !$('perde').hidden || document.body.classList.contains('menu') || Cark.acik(); Kopru.sarkiYer(k.x, k.y, ortulu ? 0 : k.width, k.height, Math.round(v * 100)); return; }
    if (mesgul) return; mesgul = true; const r = await C('sarki', v).catch(() => null); mesgul = false; if (sarki !== f) return; if (r) f.durum(r); if (sarki === f && !caldi && Date.now() - bas0 > 25000) olmadi();
  }, 250);
}
window.sarkiDurum = (s) => sarki?.durum({ calar: s === 1, bitti: s === 0, hata: s === 9 }); // telefondaki oynatıcıdan gelir
const acilisSarkisi = () => { if (D.ayar.sarkiAcik && !uykuda) sarkiCal(); };
dinle('sarki', (v) => (v ? sarkiCal() : sarkiSus())); dinle('acilis', acilisSarkisi); $('sarkiKapat').onclick = sarkiSus;
dinle('radyo', (r) => { sarkiSus(); radyoCal(r); }); $('radyoKapat').onclick = () => radyoCal(null);
dinle('aracSonuc', (a) => { if (a.sonuc?.hata) hataYaz(`${a.ad}: ${a.sonuc.hata}`); Kart.goster(a); }); Kart.kur();
dinle('web', (w) => { Kart.web(w); Panel.veri.web = w; $('webP').hidden = false; $('web').replaceChildren(el('p', { className: 'haberKisa', style: '-webkit-line-clamp:5', textContent: w.cevap.replace(/\*\*|^\s*#+\s*/gm, '') }), el('p', { className: 'sonuk', textContent: w.kaynaklar.length ? `${w.kaynaklar.length} kaynak, görmek için tıklayın` : w.soru })); });
let gonderT = 0; const gonderBit = (v) => { clearInterval(gonderT); $('gonderKart').hidden = true; document.body.classList.remove('kartgonder'); if (v !== null) C('gonderCevap', v); };
dinle('gonder', (g) => { clearInterval(gonderT); kapat(); document.body.classList.remove('panelli'); $('gonderKim').textContent = `WhatsApp, ${g.ad}`; $('gonderMetin').textContent = g.mesaj; $('gonderKart').hidden = false; $('gonderSure').style.width = '100%'; $('gonderSure').parentNode.hidden = !g.sure; document.body.classList.add('kartgonder'); $('gonderHayir').focus(); if (!g.sure) return; const b = Date.now(); gonderT = setInterval(() => { const k = 1 - (Date.now() - b) / 1000 / g.sure; $('gonderSure').style.width = Math.max(0, k * 100) + '%'; if (k <= 0) gonderBit(true); }, 100); });
dinle('gonderBitti', () => gonderBit(null)); $('gonderEvet').onclick = () => gonderBit(true); $('gonderHayir').onclick = () => gonderBit(false);
function yaziAc() { document.body.classList.add('yaziyor'); $('girdi').focus(); }
$('kure').onclick = () => konus(); $('kure').onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); konus(); } };
$('uykuBtn').onclick = () => C('uyku', !uykuda); $('yazBtn').onclick = yaziAc; $('resimMenu').onclick = () => $('dosya').click(); $('sohbetBtn').onclick = () => $('gozBtn').click();
$('dMenu').onclick = (e) => { e.stopPropagation(); document.body.classList.toggle('dmenu'); }; addEventListener('click', () => document.body.classList.remove('dmenu'));
$('girdi').onblur = () => setTimeout(() => { if (!$('girdi').value && !resim && document.activeElement !== $('girdi')) document.body.classList.remove('yaziyor'); }, 250);
addEventListener('keydown', (e) => { // klavyede yazmaya başlayınca kutu kendiliğinden gelir
  if ((e.ctrlKey || e.metaKey) && e.key.toLocaleLowerCase('tr') === 'k') { e.preventDefault(); return yetenekler(); } if (e.key === 'Escape' && Cark.acik()) return Cark.kapat(); if (e.key === 'Escape' && !$('gonderKart').hidden) return gonderBit(false); if (e.key === 'Escape') Kart.sil(); if (e.key === 'Escape') { document.body.classList.remove('yaziyor', 'dmenu'); $('girdi').blur(); }
  if (MOBIL || e.ctrlKey || e.altKey || e.metaKey || e.key.length !== 1 || e.key === ' ' || !$('perde').hidden || !$('gonderKart').hidden || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return; yaziAc();
});
$('carkBtn').onclick = carkAc; $('gorunumBtn').onclick = () => C('ayarla', { gorunum: D.ayar.gorunum === 'kokpit' ? 'kure' : 'kokpit' });
$('yalnizBtn').onclick = () => C('ayarla', { panelGizli: !D.ayar.panelGizli });
$('odakBit').onclick = () => C('odakBitir'); $('miniBtn').onclick = () => C('mini', !document.body.classList.contains('mini')); dinle('mini', (v) => { kapat(); document.body.classList.toggle('mini', v); ciz(); $('miniBtn').textContent = v ? 'Büyüt' : 'Küçült'; });
$('mik').onclick = konus; $('yazi').onsubmit = (e) => { e.preventDefault(); gonder($('girdi').value); };
$('resimBtn').onclick = () => $('dosya').click(); $('dosya').onchange = (e) => { if (e.target.files[0]) resimOku(e.target.files[0]); e.target.value = ''; }; $('ekSil').onclick = () => resimAta(null);
$('ekranBtn').onclick = () => gonder('Ekranıma bak ve ne olduğunu kısaca anlat.'); $('sayacIptal').onclick = () => C('sayacIptal');
$('kayitForm').onsubmit = async (e) => { e.preventDefault(); try { await C('kayitEkle', { baslik: $('kBaslik').value, zaman: $('kZaman').value }); e.target.reset(); } catch (h) { bildirim({ baslik: 'Eklenemedi', metin: h.message }); } };
$('robotBtn').hidden = MOBIL;
document.querySelectorAll('[data-ac]').forEach((b) => { b.onclick = () => ({ ayarlar, telefon: telefonAc, hikaye, gecmis: () => pinIste(gecmis), yetenekler, tercuman, kisiler, kontrol, robotlar })[b.dataset.ac](); });
$('perde').onclick = (e) => { if (e.target === $('perde')) kapat(); }; addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('perde').hidden) kapat(); });
addEventListener('dragover', (e) => e.preventDefault()); addEventListener('drop', (e) => { e.preventDefault(); if (e.dataTransfer.files[0]) resimOku(e.dataTransfer.files[0]); }); addEventListener('paste', (e) => { const f = [...e.clipboardData.files][0]; if (f) resimOku(f); });
function gondericiKur() {
  const adim = (n, t, ...c) => el('div', { className: 'adim' }, el('b', { textContent: n }), el('div', {}, el('p', { textContent: t }), ...c)), dugme = (t, f) => el('button', { className: 'ince', style: 'margin-top:8px', textContent: t, onclick: f });
  if (Kopru.gondericiAcik()) return ac('dar', bas('WhatsApp gönderme açık'), el('p', { textContent: '“Anneme geliyorum gönder” deyin. Kapatmak isterseniz telefonun Erişilebilirlik ayarından kapatabilirsiniz.' }), dugme('Erişilebilirlik ayarını aç', () => Kopru.erisimAyari()));
  ac('dar', bas('WhatsApp’ta kendiliğinden gönder'), el('p', { textContent: 'Android, başka uygulamada tuşa basmak için erişilebilirlik izni ister. Bu izin yalnızca WhatsApp’ta ve yalnızca onayladığınız mesajda kullanılır.' }),
    adim(1, 'Erişilebilirlik ayarını açın. “İndirilen uygulamalar” içinden “NOVA AI WhatsApp gönderici”ye dokunup açın.', dugme('Erişilebilirlik ayarını aç', () => Kopru.erisimAyari())),
    adim(2, '“Kısıtlanmış ayar” uyarısı çıkarsa uygulama bilgisini açın, sağ üstteki üç noktaya dokunup “Kısıtlanmış ayarlara izin ver” deyin. Sonra birinci adımı yineleyin.', dugme('Uygulama bilgisini aç', () => Kopru.uygulamaAyari())),
    el('p', { className: 'sonuk', textContent: 'İzin vermezseniz mesaj yine hazır açılır, Gönder tuşuna siz basarsınız.' }));
}
if (MOBIL) {
  const kls = document.body.classList; $('panelBtn').onclick = () => { kls.remove('menu'); if (kls.contains('kokpit')) { kokpit.sonraki(); return; } $('panelBtn').lastElementChild.textContent = kls.toggle('panelli') ? 'Küre' : 'Paneller'; }; $('komutBtn').onclick = () => yetenekler();
  $('menuBtn').onclick = (e) => { e.stopPropagation(); kls.toggle('menu'); }; addEventListener('click', () => kls.remove('menu'));
  window.geri = () => { if (Cark.acik()) { Cark.kapat(); return true; } if (kls.contains('kokpit') && $('perde').hidden && !kls.contains('menu') && Math.abs(kokpit.yon()) > 6) { kokpit.ortala(); return true; } if (!$('perde').hidden) { kapat(); return true; } if (kls.contains('menu')) { kls.remove('menu'); return true; } if (kls.contains('panelli')) { $('panelBtn').click(); return true; } return false; };
  dinle('surdur', () => { if (!canli) konus(); });
  dinle('kapan', () => { if (canli) konus(); }); $('girdi').placeholder = 'Yazın'; let boy = innerHeight; addEventListener('resize', () => { boy = Math.max(boy, innerHeight); kls.toggle('klavye', innerHeight < boy * .78); });
  if (!CSS.supports('color', 'color-mix(in srgb,red,blue)')) hata('Telefonunuzun “Android System WebView” bileşeni eski. Play Store’dan güncelleyin.');
}
Panel.kur();
(async () => { D = await C('durum'); ciz(); sohbetCiz(); saat(); setInterval(saat, 1000); sistem(); setInterval(sistem, 4000); hava(); setInterval(hava, 18e5); kurCek(); setInterval(kurCek, 36e5); haberCek(); setInterval(haberCek, 9e5); if (!D.gizliBasladi) acilisSarkisi(); if (!D.anahtarVar) kurulum(); else if (D.ayar.acilistaDinle && !document.hidden && !D.gizliBasladi) konus(); })();
