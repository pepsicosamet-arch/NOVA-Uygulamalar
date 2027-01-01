'use strict';
const $ = (s, k = document) => k.querySelector(s), $$ = (s, k = document) => [...k.querySelectorAll(s)];
let anahtar = location.hash.slice(1);
try { anahtar ? sessionStorage.setItem('n', anahtar) : anahtar = sessionStorage.getItem('n') || ''; } catch {}
history.replaceState(null, '', '/');
// Her uygulamanın kendi rengi: açık ton, koyu ton
const RENK = { ada: ['#7a5cff', '#35208f'], foto: ['#f2643d', '#b32a1a'], isik: ['#f3a01f', '#a34f04'], vektor: ['#12a594', '#075a5c'], film: ['#6a5ae8', '#33249b'], efekt: ['#d6409f', '#7a1763'], tasarim: ['#6fa52a', '#35600f'], pdf: ['#dc3b4d', '#861527'], yazi: ['#3a76ea', '#17409c'], tablo: ['#1f9d61', '#0b5436'], sunum: ['#e8782a', '#9a3e08'], miksaj: ['#1a9fc0', '#0a5470'], animasyon: ['#cf8a10', '#7f4a05'], arayuz: ['#e0486c', '#8a1740'], cizim: ['#3587d6', '#134a86'], doku: ['#9355cf', '#4c2183'], malzeme: ['#7c7f8c', '#3a3c47'], kesim: ['#d9512c', '#7f2410'], atolye: ['#5063d8', '#263089'], indirici: ['#c43a2c', '#4d0b16'], canli: ['#e8346f', '#5b1a8f'], asistan: ['#2c8fb0', '#0b1c3c'], yapayzeka: ['#c98a1e', '#07304a'], guard: ['#4f7df0', '#12305c'], novaai: ['#1fa3cf', '#07243a'], gerisayim: ['#4a4d57', '#131418'], mail: ['#3d7af0', '#173782'], kasa: ['#23a566', '#0b5531'], randevu: ['#e8703f', '#8c3410'], menu: ['#e0567a', '#8c1a42'], kapak: ['#ff5d8f', '#a01a4d'], prompter: ['#d98a14', '#7d4300'], temizlik: ['#1fa98c', '#0b5a4d'], yedek: ['#4a7df0', '#1d3fa3'], sifre: ['#7d68f0', '#43309f'], altyazi: ['#c9990f', '#6f4600'], ekran: ['#f04747', '#93131f'] };
const UCRET = { canli: '7 gün ücretsiz deneme, sonra lisans', kasa: '7 gün ücretsiz deneme, sonra lisans', randevu: '7 gün ücretsiz deneme, sonra lisans', menu: '7 gün ücretsiz deneme, sonra lisans' };
const PNG = ['gerisayim', 'novaai', 'guard', 'canli', 'asistan', 'yapayzeka']; // kendi renkli logosunu kullananlar
const OZELLIK = { ada: ['Müzik, ses, Wi-Fi, takvim, notlar ve dosya rafı çentikte', 'Dock programlarını ve açık pencereleri gösterir'], foto: ['Katmanlar, maskeler ve ayar katmanları', 'Fırçalar ve metin araçları'], isik: ['Fotoğraf arşivini düzenleme', 'RAW dosyaları özgün hâline dokunmadan işleme'], vektor: ['Kalem, şekil ve metin araçları', 'SVG, PDF ve EPS çıktısı'], film: ['Zaman çizelgesinde kurgu', 'Renk düzeltme ve ses miksajı'], efekt: ['Anahtar kare animasyonu', 'Katman birleştirme ve metin canlandırma'], tasarim: ['Çok sayfalı düzen ve metin akışı', 'Baskıya hazır PDF'], pdf: ['Sayfa birleştirme ve bölme', 'Form doldurma, imza ve parola'], yazi: ['Biçimlendirme, tablo ve görsel', 'DOCX, ODT ve PDF uyumu'], tablo: ['Formül ve grafikler', 'Koşullu biçimlendirme'], sunum: ['Slayt hazırlama', 'Sunum yapma'], miksaj: ['Çok kanallı kayıt ve kurgu', 'Ses miksajı'], animasyon: ['Vektör tabanlı 2B animasyon', 'Ara kare üretimi'], arayuz: ['Uygulama ekranı tasarımı', 'Prototip ve otomatik yerleşim'], cizim: ['Ölçülü teknik çizim', 'Komut satırıyla çizim'], doku: ['3B modelin üstüne doğrudan boyama', 'Katmanlı doku'], malzeme: ['Düğüm tabanlı malzeme üretimi'], kesim: ['Lazer, vinil ve bıçak kesimi için hazırlık'], atolye: ['Yazılımın nasıl çalıştığını inceleme', 'Kendi sürümünü geliştirme'], indirici: ['YouTube, Instagram, TikTok ve 1000’den fazla site', '4K’ya kadar video ya da MP3'], guard: ['Dokunulunca, kablo çekilince ya da kapak kapanınca siren çalar', 'Fotoğraf çeker, sireni yalnızca senin PIN’in susturur'], canli: ['Çok kameralı yayın: YouTube, Twitch, Kick, Facebook, TikTok', '3D haber stüdyoları, geçişler ve anlık tekrar'], kapak: ['Hazır şablonlar, dört ekran boyu', 'Fotoğraf, logo ve Türkçe yazı tipleri'], altyazi: ['Konuşmayı bilgisayarında yazıya döker', 'Altyazıyı videonun üstüne yazar'], ekran: ['Ekranını, sesini ve kameranı birlikte kaydeder', 'Her yerde açılan MP4 video verir'], prompter: ['Metin senin hızında akar', 'Ekran kaydında görünmez'], temizlik: ['Gereksiz dosyaları ve kopyaları bulur', 'Kopyalar Geri Dönüşüm Kutusu’na gider'], yedek: ['Klasörlerini her gün başka diske kopyalar', 'Eski hâllerine dönebilirsin'], sifre: ['Şifrelerin yalnızca senin bilgisayarında durur', 'Chrome ve Edge şifrelerini toplu alır'], kasa: ['Barkodla satış, stok ve kâr raporu', 'Veresiye defteri ve WhatsApp hatırlatması'], randevu: ['Çakışan randevuyu engeller', 'WhatsApp mesajını hazır yazar'], menu: ['Müşteri karekodu okutur, menü telefonunda açılır', 'Masa kartlarını baskıya hazırlar'], mail: ['Gmail, Yandex ve kendi alan adın bir arada', 'Gönderdiğini 6 saniye içinde geri alırsın'], gerisayim: ['Tarihini ve başlığını yaz, tam ekran saysın', 'Ekran koruyucu ve kilit ekranı olarak da çalışır'], novaai: ['Beş karakter, “uyan” deyince uyanır, WhatsApp mesajı yazar', 'Kendi Gemini anahtarınla çalışır'], asistan: ['Sesle komut, haber, takvim ve hatırlatıcı', 'Kendi Gemini ya da ChatGPT anahtarınla çalışır'], yapayzeka: ['İsteğini doğru uzmana kendisi yönlendirir', 'Kendi yapay zekâ anahtarınla çalışır'] };
const TUR = { g: 'Görsel', v: 'Video ve ses', b: 'Belge', u: 'Teknik', a: 'Araçlar', i: 'İşletme', y: 'Yapay zekâ' };
const HESAP = [['instagram', 'Instagram', '@xsametsahinx'], ['tiktok', 'TikTok', '@xsametsahinx'], ['youtube', 'YouTube', '@xsametsahinx'], ['x', 'X', '@xsametsahinx'], ['github', 'GitHub', 'pepsicosamet-arch'], ['eposta', 'E-posta', 'samet.sahin.iletisim@gmail.com']];
const PROJE = [['asistan', 'NOVA', 'Türkçe konuşan, sesli masaüstü asistanı', 'Windows'], ['novaai', 'NOVA AI', 'Holografik arayüzlü, beş karakterli sesli yapay zekâ', 'Windows'], ['novasite', 'NOVA İndirici', 'Video ve ses indirme', 'Windows, Mac, Android'], ['guard', 'NOVA Guard', 'Dizüstü bilgisayar hırsızlık alarmı', 'Windows'], ['gerisayim', 'NOVA Geri Sayım', 'Geri sayım, ekran koruyucu ve kilit ekranı', 'Windows'], ['ada', 'NOVA Ada', 'Ekranın üstünde çentik, altında dock', 'Windows'], ['kapak', 'NOVA Kapak', 'YouTube ve sosyal medya kapağı', 'Windows'], ['altyazi', 'NOVA Altyazı', 'Videodan otomatik altyazı', 'Windows'], ['ekran', 'NOVA Ekran', 'Ekran, kamera ve ses kaydı', 'Windows'], ['prompter', 'NOVA Prompter', 'Kamera karşısında metin okuma', 'Windows'], ['temizlik', 'NOVA Temizlik', 'Çöp ve kopya dosya temizliği', 'Windows'], ['yedek', 'NOVA Yedek', 'Her gün otomatik yedek', 'Windows'], ['sifre', 'NOVA Şifre', 'Kilitli şifre kasası', 'Windows'], ['kasa', 'NOVA Kasa', 'Satış, stok ve veresiye defteri', 'Windows'], ['randevu', 'NOVA Randevu', 'Berber, kuaför ve klinik takvimi', 'Windows'], ['menu', 'NOVA Menü', 'Karekodlu kafe ve lokanta menüsü', 'Windows'], ['mail', 'NOVA Mail', 'Bütün e-posta hesapların tek programda', 'Windows'], ['studyo', 'NOVA Stüdyo', 'Yapay zekâ ile görsel ve video üretimi', 'Windows'], ['canli', 'NOVA Canlı', 'Çok kameralı canlı yayın ve prodüksiyon', 'Windows'], ['tv', 'NOVA TV', 'Televizyonlar için reklamsız ana ekran', 'Android TV'], ['yapayzeka', 'NOVA Yapay Zeka', '18 uzman ajandan oluşan yapay zekâ uygulaması', 'Windows'], ['sosyal', 'NOVA Sosyal', 'Telefona kurulan sosyal medya uygulaması', 'Android, iPhone'], ['voxiva', 'VOXIVA', 'Mesajlaşma, sesli ve görüntülü arama', 'voxiva.com.tr'], ['vuplix', 'VUPLIX', 'Sosyal ağ, kısa video ve canlı yayın', 'vuplix.com'], ['spilkent', 'Spil Kent Haber', 'Manisa odaklı haber sitesi', 'spilkenthaber.com']];
let D = null, sayfa = 'kesfet', secili = '', hiz = { t: 0, b: 0, v: 0 }, zaman, bilgiZ;
try { secili = localStorage.getItem('secili') || ''; } catch {}
const son = new Map(); // öğe → son çizilen HTML
const kac = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const mb = b => Math.max(1, Math.round(b / 1e6)) + ' MB', kisa = u => u.id === 'novaai' ? u.ad : u.ad.replace('NOVA ', '');
async function api(yol, m = 'POST', govde) {
  const r = await fetch('/api/' + yol, { method: m, headers: { 'X-Nova': anahtar }, body: govde && JSON.stringify(govde) });
  if (r.status === 403) throw Error('Bu pencerenin süresi doldu. NOVA Launcher’ı yeniden aç.');
  const j = await r.json(); if (!r.ok) throw Error(j.hata[0].toLocaleUpperCase('tr') + j.hata.slice(1)); return j;
}
function soyle(t, kal) { $('#bilgi').textContent = t; clearTimeout(bilgiZ); if (t && !kal) bilgiZ = setTimeout(() => $('#bilgi').textContent = '', 5000); }
const parca = v => v.split(/[.-]/).map(x => parseInt(x) || 0);
function yeniMi(a, b) { const x = parca(a), y = parca(b); for (let i = 0; i < 4; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; }
const guncel = u => u.kurulu && u.url && yeniMi(u.surum, u.kurulu), suruyor = u => u.is && !u.is.bitti;
const oran = u => u.is && u.is.toplam ? Math.min(100, u.is.alinan / u.is.toplam * 100) : 0;
const asama = u => u.is.asama === 'indiriliyor' ? `İndiriliyor, ${mb(u.is.alinan)} / ${mb(u.is.toplam)}` : u.is.asama[0].toLocaleUpperCase('tr') + u.is.asama.slice(1);
// Yalnızca değişen yeri çizer; odağı korur
function yaz(e, h) {
  if (son.get(e) === h) return; const o = document.activeElement, k = e.contains(o) && (o.dataset.i || o.dataset.u);
  e.innerHTML = h; son.set(e, h); if (k) $$('button', e).find(b => b.dataset.i === k || b.dataset.u === k)?.focus({ preventScroll: true });
}
function dugme(u, buyuk) {
  const i = kac(u.id), a = kac(kisa(u)), et = t => buyuk ? '' : ` aria-label="${a}: ${t}"`;
  if (suruyor(u)) return `<button data-i="iptal/${i}"${et('iptal et')}>İptal</button>`;
  if (guncel(u)) return `<button class="ana" data-i="kur/${i}"${et('güncelle')}>Güncelle</button>${buyuk ? `<button data-i="ac/${i}">Aç</button>` : ''}`;
  if (u.kurulu) return `<button class="ana" data-i="ac/${i}"${et('aç')}>Aç</button>`;
  return u.url ? `<button${buyuk ? ' class="ana"' : ''} data-i="kur/${i}"${et('kur')}>Kur</button>` : '<span>Yakında</span>';
}
function satir(u, ayrinti) {
  const p = u.is && u.is.hata ? `<p class="hata">${kac(u.is.hata)}</p>` : `<p>${suruyor(u) ? asama(u) : ayrinti ? ayrinti(u) : kac(u.aciklama)}</p>`;
  return `<div class="sat"><img src="simge/${kac(u.id)}.png" alt=""><div><button class="ad" data-u="${kac(u.id)}">${kac(kisa(u))}</button>${p}</div><div class="is">${dugme(u)}</div></div>`;
}
function sahne() {
  const l = D.uygulamalar, u = l.find(x => x.id === secili) || l.find(guncel) || l[0];
  if (!u) return; const yeni = $('#sahne').dataset.u !== u.id; secili = u.id;
  if (yeni) {
    const [a, b] = RENK[u.id] || ['#f2643d', '#b32a1a'], k = document.documentElement.style;
    k.setProperty('--a', a); k.setProperty('--b', b);
    $('#sahne').dataset.u = u.id; $('#sahne').className = PNG.includes(u.id) ? 'kutu' : u.id;
    const g = $('#isaret'); g.src = PNG.includes(u.id) ? `isaret/${u.id}.png` : RENK[u.id] ? `isaret/${u.id}.svg` : `simge/${u.id}.png`; g.classList.remove('gel'); void g.offsetWidth; g.classList.add('gel');
  }
  const alt = u.is && u.is.hata ? `<small class="hata">${kac(u.is.hata)}</small>` : `<small>${u.kurulu ? `Kurulu sürüm ${kac(u.kurulu)}${guncel(u) ? `, yenisi ${kac(u.surum)}` : ', güncel'}` : u.url ? `Sürüm ${kac(u.surum)}, ${mb(u.boyut)}, ${UCRET[u.id] || 'ücretsiz'}` : 'Hazırlanıyor'}</small>`;
  yaz($('#sol'), `<h1>${kac(kisa(u))}</h1><p class="ne">${kac(u.aciklama)}</p><ul>${(OZELLIK[u.id] || []).map(x => `<li>${kac(x)}</li>`).join('')}</ul><div class="is">${suruyor(u) ? `<div class="sur"><p>${asama(u)}</p><div class="cubuk"><i style="width:${oran(u)}%"></i></div></div>` : ''}${dugme(u, 1)}${u.kurulu && !suruyor(u) ? `<button class="sade" data-sil="${kac(u.id)}">Kaldır</button>` : ''}</div>${alt}`);
  yaz($('#raf'), l.map(x => `<button data-u="${kac(x.id)}" aria-pressed="${x === u}" title="${kac(x.ad)}" aria-label="${kac(x.ad)}${guncel(x) ? ', güncelleme var' : x.kurulu ? ', kurulu' : ''}"><img src="simge/${kac(x.id)}.png" alt=""><i class="${guncel(x) ? 'g' : x.kurulu ? 'k' : ''}"></i></button>`).join(''));
}
function kesfet() {
  sahne();
  yaz($('#turler'), Object.entries(TUR).map(([k, ad]) => `<div><h2>${ad}</h2>${D.uygulamalar.filter(u => u.tur === k).map(u => satir(u)).join('')}</div>`).join(''));
}
function kitaplik() {
  const l = D.uygulamalar.filter(u => u.kurulu || suruyor(u));
  yaz($('#kitaplik'), l.length ? `<div class="sayfa"><div class="bas"><div><h2>Kitaplığım</h2><p>${l.length} uygulama, toplam ${D.uygulamalar.length} uygulamadan</p></div><button id="klasor2">Kurulum klasörünü aç</button></div><div class="satirlar">${l.map(u => satir(u, x => guncel(x) ? `Yeni sürüm hazır: ${kac(x.surum)}` : `Sürüm ${kac(x.kurulu)}`)).join('')}</div></div>` : '<div class="sayfa"><div class="bos"><h2>Kitaplığın boş</h2><p>Keşfet’ten bir uygulama seçip Kur’a bas. Kurduğun her şey burada durur, tek tıkla açılır.</p><button class="ana" data-s="kesfet">Uygulamalara bak</button></div></div>');
}
function guncelle() {
  const l = D.uygulamalar.filter(u => guncel(u) || (u.kurulu && suruyor(u))), b = l.filter(u => !suruyor(u));
  yaz($('#guncel'), l.length ? `<div class="sayfa"><div class="bas"><div><h2>Güncellemeler</h2><p>${l.length} uygulamanın yeni sürümü var. Ayarların ve belgelerin korunur.</p></div>${b.length > 1 ? `<button class="ana" id="hepsi">Hepsini güncelle</button>` : ''}</div><div class="satirlar">${l.map(u => satir(u, x => `${kac(x.kurulu)} yerine ${kac(x.surum)}, ${mb(x.boyut)}`)).join('')}</div></div>` : `<div class="sayfa"><div class="bos"><h2>Her şey güncel</h2><p>${D.uyari ? 'Liste en son alınamadı: ' + kac(D.uyari) + '.' : 'Yeni sürüm çıkınca burada görünür. Launcher 10 dakikada bir kendisi bakar.'}</p><button id="yenile2">Şimdi denetle</button></div></div>`);
}
function hakkinda() {
  const bag = ([k, ad, alt, sag]) => `<button class="bag" data-site="${k}"><b>${ad}</b><span>${alt}</span>${sag ? `<em>${sag}</em>` : ''}</button>`;
  yaz($('#hakkinda'), `<div class="sayfa"><div class="ben"><img src="resim/samet.jpg" alt="Samet Şahin"><div><h1>Samet Şahin</h1><p class="rol">NOVA Launcher’ı geliştiren kişi</p><p class="soz">NOVA ailesini tasarlıyor ve geliştiriyorum. Yeni uygulamaları, güncellemeleri ve işin perde arkasını sosyal medyada paylaşıyorum.</p><div class="is"><button class="ana" id="wa2">WhatsApp’tan yaz</button><button data-site="instagram">Instagram’da takip et</button></div></div></div>
<h2>Projelerim</h2><div class="iki">${PROJE.map(bag).join('')}</div><h2>Hesaplarım</h2><div class="iki">${HESAP.map(bag).join('')}</div></div>`);
}
function indirme() {
  const l = D.uygulamalar.filter(suruyor), f = $('#indir'); f.hidden = !l.length;
  if (!l.length) { hiz = { t: 0, b: 0, v: 0 }; return; }
  const a = l.reduce((n, u) => n + u.is.alinan, 0), t = l.reduce((n, u) => n + u.is.toplam, 0), z = performance.now();
  if (!hiz.t || a < hiz.b) hiz = { t: z, b: a, v: 0 }; else if (z - hiz.t > 900) hiz = { t: z, b: a, v: (a - hiz.b) / (z - hiz.t) * 1000 };
  $('img', f).src = `simge/${l[0].id}.png`; $('b', f).textContent = l.length > 1 ? `${l.length} uygulama kuruluyor` : `${l[0].ad} kuruluyor`;
  $('i', f).style.width = (t ? Math.min(100, a / t * 100) : 0) + '%';
  $('span', f).textContent = `${mb(a)} / ${mb(t)}` + (hiz.v > 5e4 ? `, saniyede ${(hiz.v / 1e6).toFixed(1).replace('.', ',')} MB` : '');
}
function ciz() {
  if (!D) return; const q = $('#ara').value.trim().toLocaleLowerCase('tr'), ks = D.uygulamalar.filter(u => u.kurulu).length, gs = D.uygulamalar.filter(u => guncel(u) && !suruyor(u)).length;
  $$('main>section').forEach(s => s.hidden = q ? s.id !== 'ararsin' : s.id !== sayfa);
  $$('nav button').forEach(b => !q && b.dataset.s === sayfa ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  $('nav [data-s=kitaplik] b').textContent = ks || ''; const g = $('nav [data-s=guncel] b'); g.textContent = gs || ''; g.className = gs ? 'var' : '';
  $('#yeni').hidden = !D.yeniLauncher; if (D.yeniLauncher) $('#yeni p').textContent = `NOVA Launcher ${D.yeniLauncher} hazır. Birkaç saniyede güncellenip yeniden açılır.`;
  $('#sur').textContent = 'Launcher ' + D.surum; indirme();
  if (q) {
    const l = D.uygulamalar.filter(u => [u.ad, u.aciklama, TUR[u.tur], ...(OZELLIK[u.id] || [])].join(' ').toLocaleLowerCase('tr').includes(q));
    $('#ararsin h2').textContent = l.length ? `${l.length} sonuç` : 'Sonuç yok'; yaz($('#ararsin .satirlar'), l.map(u => satir(u)).join('') || '<p>Başka bir sözcük dene: logo, video, PDF…</p>');
  } else ({ kesfet, kitaplik, guncel: guncelle, hakkinda })[sayfa]();
  if (sayfa !== 'kesfet' || q) sahne();
}
async function yokla() {
  clearTimeout(zaman);
  try { D = await api('durum', 'GET'); ciz(); } catch (e) { soyle(e instanceof TypeError ? 'NOVA Launcher kapanmış. Yeniden aç.' : e.message, 1); }
  zaman = setTimeout(yokla, D && D.uygulamalar.some(suruyor) ? 500 : 4000);
}
const yap = async (yol, t) => { try { await api(yol); if (t) soyle(t); } catch (e) { soyle(e.message); } return yokla(); };
function git(s) { sayfa = s; $('#ara').value = ''; ciz(); scrollTo(0, 0); }
function sec(id) { secili = id; try { localStorage.setItem('secili', id); } catch {} if (sayfa !== 'kesfet' || $('#ara').value) { sayfa = 'kesfet'; $('#ara').value = ''; } ciz(); $(`#raf [data-u="${id}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
const yenile = async () => { soyle('Liste yenileniyor…', 1); try { await api('yenile'); soyle('Liste güncel.'); } catch (e) { soyle('Liste yenilenemedi: ' + e.message); } yokla(); };
const wa = () => { $('#mhata').textContent = ''; $('#mesaj').showModal(); $('#metin').focus(); }, klasor = () => yap('klasor');
const TIK = {
  yenile, yenile2: yenile, klasor, klasor2: klasor, wa, wa2: wa, mkapat: () => $('#mesaj').close(),
  kisayol: () => yap('kisayol', 'NOVA Launcher masaüstüne ve Başlat menüsüne eklendi.'),
  hepsi: async () => { for (const u of D.uygulamalar.filter(u => guncel(u) && !suruyor(u))) await yap('kur/' + u.id); },
  launcherg: async () => { const b = $('#launcherg'); b.disabled = true; soyle('Yeni Launcher indiriliyor…', 1); try { await api('launcher'); clearTimeout(zaman); soyle('Yeni Launcher açılıyor. Bu pencereyi kapatabilirsin.', 1); setTimeout(() => close(), 1200); } catch (e) { soyle(e.message); b.disabled = false; } },
  mgonder: async () => { try { await api('whatsapp', 'POST', { mesaj: $('#metin').value }); $('#mesaj').close(); $('#metin').value = ''; soyle('WhatsApp açılıyor. Mesajı orada gönder.'); } catch (e) { $('#mhata').textContent = e.message; } }
};
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (b.closest('#menu')) $('#menu').hidePopover();
  if (TIK[b.id]) TIK[b.id](); else if (d.s) git(d.s); else if (d.u) { const ust = !b.closest('#raf'); sec(d.u); if (ust) scrollTo({ top: 0 }); }
  else if (d.i) yap(d.i, d.i.startsWith('ac/') ? 'Açılıyor…' : ''); else if (d.site) yap('site/' + d.site, 'Tarayıcında açılıyor…');
  else if (d.sil) { const u = D.uygulamalar.find(x => x.id === d.sil), o = $('#onay'); $('h2', o).textContent = `${u.ad} kaldırılsın mı?`; o.returnValue = ''; o.onclose = () => o.returnValue === 'e' && yap('kaldir/' + u.id, `${u.ad} kaldırıldı.`); o.showModal(); }
  else if (d.k) { const m = $('#metin'), g = $$('[data-k]').map(x => x.dataset.k).find(k => m.value.startsWith(k)); m.value = (d.k + (g ? m.value.slice(g.length) : m.value)).slice(0, 1000); m.focus(); $('#mhata').textContent = ''; }
});
$('#ara').addEventListener('input', ciz); $('#metin').addEventListener('input', () => $('#mhata').textContent = '');
$('#raf').addEventListener('keydown', e => {
  const y = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!y || !D) return; e.preventDefault();
  const l = D.uygulamalar, u = l[(l.findIndex(x => x.id === secili) + y + l.length) % l.length]; sec(u.id); $(`#raf [data-u="${u.id}"]`)?.focus();
});
$('#raf').addEventListener('wheel', e => { const r = $('#raf'); if (r.scrollWidth > r.clientWidth + 2 && e.deltaY) { r.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('#ara').focus(); $('#ara').select(); } else if (e.key === 'Escape' && e.target.id === 'ara') { $('#ara').value = ''; ciz(); } });
yokla();
