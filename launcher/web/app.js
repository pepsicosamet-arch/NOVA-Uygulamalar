'use strict';
const $ = s => document.querySelector(s);
let anahtar = location.hash.slice(1);
try { anahtar ? sessionStorage.setItem('n', anahtar) : anahtar = sessionStorage.getItem('n') || ''; } catch {}
history.replaceState(null, '', '/');
const RENK = {"foto": "#b32a1a", "isik": "#b85b06", "vektor": "#075a5c", "film": "#33249b", "efekt": "#7a1763", "tasarim": "#35600f", "pdf": "#861527", "yazi": "#17409c", "tablo": "#0b5436", "sunum": "#9a3e08", "miksaj": "#0a5470", "animasyon": "#7f4a05", "arayuz": "#8a1740", "cizim": "#134a86", "doku": "#4c2183", "malzeme": "#3a3c47", "kesim": "#7f2410", "atolye": "#263089", "indirici": "#8f1220"};
const OZELLIK = {"foto": ["Katmanlar, maskeler ve ayar katmanları", "Fırçalar ve metin araçları"], "isik": ["Fotoğraf arşivini düzenleme", "RAW dosyaları özgün hâline dokunmadan işleme"], "vektor": ["Kalem, şekil ve metin araçları", "SVG, PDF ve EPS çıktısı"], "film": ["Zaman çizelgesinde kurgu", "Renk düzeltme ve ses miksajı"], "efekt": ["Anahtar kare animasyonu", "Katman birleştirme ve metin canlandırma"], "tasarim": ["Çok sayfalı düzen ve metin akışı", "Baskıya hazır PDF"], "pdf": ["Sayfa birleştirme ve bölme", "Form doldurma, imza ve parola"], "yazi": ["Biçimlendirme, tablo ve görsel", "DOCX, ODT ve PDF uyumu"], "tablo": ["Formül ve grafikler", "Koşullu biçimlendirme"], "sunum": ["Slayt hazırlama", "Sunum yapma"], "miksaj": ["Çok kanallı kayıt ve kurgu", "Ses miksajı"], "animasyon": ["Vektör tabanlı 2B animasyon", "Ara kare üretimi"], "arayuz": ["Uygulama ekranı tasarımı", "Prototip ve otomatik yerleşim"], "cizim": ["Ölçülü teknik çizim", "Komut satırıyla çizim"], "doku": ["3B modelin üstüne doğrudan boyama", "Katmanlı doku"], "malzeme": ["Düğüm tabanlı malzeme üretimi"], "kesim": ["Lazer, vinil ve bıçak kesimi için hazırlık"], "atolye": ["Yazılımın nasıl çalıştığını inceleme", "Kendi sürümünü geliştirme"], "indirici": ["YouTube, Instagram, TikTok ve 1000’den fazla site", "4K’ya kadar video ya da MP3", "Oynatma listesini tek seferde indirme"]};
const BASLIK = { '': 'Tüm uygulamalar', kurulu: 'Kurulu uygulamalar', guncel: 'Güncellemeler', g: 'Görsel', v: 'Video ve ses', b: 'Belge', u: 'Teknik' };
let D = null, vitrinId = '', sonVitrin = '', sonHizli = '', detayId = '', hiz = { t: 0, b: 0, v: 0 }, grup = '', sonHtml = '';
const kac = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const mb = b => Math.round(b / 1e6) + ' MB';
async function api(yol, m = 'POST', govde) {
  const r = await fetch('/api/' + yol, { method: m, headers: { 'X-Nova': anahtar }, body: govde && JSON.stringify(govde) });
  if (r.status === 403) throw Error('Bu pencerenin süresi doldu. NOVA Launcher’ı yeniden aç.');
  const j = await r.json();
  if (!r.ok) throw Error(j.hata);
  return j;
}
function soyle(t, h) { $('#bilgi').textContent = t; $('#bilgi').className = h ? 'h' : ''; }
const surumler = v => v.split(/[.-]/).map(x => parseInt(x) || 0);
function yeniMi(a, b) { const x = surumler(a), y = surumler(b); for (let i = 0; i < 4; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; }
const guncel = u => u.kurulu && u.url && yeniMi(u.surum, u.kurulu);
const suruyor = u => u.is && !u.is.bitti;
const icinde = (u, g) => !g || (g === 'kurulu' ? !!u.kurulu : g === 'guncel' ? !!guncel(u) : u.tur === g);
function dugme(u) {
  const i = kac(u.id);
  return suruyor(u) ? `<button data-i="iptal/${i}">İptal</button>`
      : u.kurulu ? `${guncel(u) ? `<button class="dolu" data-i="kur/${i}">Güncelle</button>` : ''}<button class="${guncel(u) ? '' : 'dolu'}" data-i="ac/${i}">Aç</button>`
      : u.url ? `<button class="dolu" data-i="kur/${i}">Kur, ${mb(u.boyut)}</button>` : '<span>Yakında</span>';
}
// Vitrin: süren iş, bekleyen güncelleme ya da günün uygulaması
function vitrin() {
  const l = D.uygulamalar, h = l.filter(u => u.url || u.kurulu);
  const u = l.find(suruyor) || l.find(guncel) || l.find(x => x.id === vitrinId) || h[Math.floor(Date.now() / 864e5) % h.length];
  $('#vitrin').hidden = !u || !!$('#ara').value.trim() || !!grup;
  if (!u) return;
  vitrinId = u.id;
  const m = suruyor(u) ? 'Şu an kuruluyor' : guncel(u) ? 'Yeni sürümü hazır' : u.aciklama;
  const s = `<div><h2>${kac(u.ad)}</h2><p>${kac(m)}</p><div class="d">${dugme(u)}<button data-detay="${kac(u.id)}">Ayrıntılar</button></div></div><img src="simge/${kac(u.id)}.png" alt="">`;
  if (s !== sonVitrin) { $('#vitrin').innerHTML = sonVitrin = s; $('#vitrin').style.setProperty('--r', RENK[u.id]); }
}
function hizli() {
  const k = D.uygulamalar.filter(u => u.kurulu && !suruyor(u));
  $('#hizli').hidden = !k.length || !!grup || !!$('#ara').value.trim();
  const s = k.map(u => `<button data-i="ac/${kac(u.id)}"><img src="simge/${kac(u.id)}.png" alt="">${kac(u.ad.replace('NOVA ', ''))}</button>`).join('');
  if (s !== sonHizli) $('#hizli>div').innerHTML = sonHizli = s;
}
// Alt çubuk: süren bütün indirmelerin toplamı ve hızı
function indirme() {
  const l = D.uygulamalar.filter(suruyor), f = $('#indir');
  f.hidden = !l.length;
  if (!l.length) { hiz = { t: 0, b: 0, v: 0 }; return; }
  const a = l.reduce((n, u) => n + u.is.alinan, 0), t = l.reduce((n, u) => n + u.is.toplam, 0), z = performance.now();
  if (hiz.t && z - hiz.t > 900) hiz = { t: z, b: a, v: Math.max(0, (a - hiz.b) / (z - hiz.t) * 1000) };
  else if (!hiz.t) hiz = { t: z, b: a, v: 0 };
  f.querySelector('img').src = `simge/${l[0].id}.png`;
  f.querySelector('b').textContent = l.length > 1 ? `${l.length} uygulama kuruluyor` : l[0].ad;
  f.querySelector('span').textContent = `${mb(a)} / ${mb(t)}`;
  f.querySelector('i').style.width = (t ? Math.min(100, a / t * 100) : 0) + '%';
  f.querySelector('strong').textContent = hiz.v > 5e4 ? (hiz.v / 1e6).toFixed(1).replace('.', ',') + ' MB/sn' : l[0].is.asama;
}
let sonDetay = '';
function detayCiz() {
  const u = detayId && D.uygulamalar.find(x => x.id === detayId); if (!u) return;
  const s = `<div class="ust"><img src="simge/${kac(u.id)}.png" alt=""><div><h2 id="dad">${kac(u.ad)}</h2><p>${kac(u.aciklama)}</p></div></div><ul>${(OZELLIK[u.id] || []).map(x => `<li>${kac(x)}</li>`).join('')}</ul><dl><div><dt>Son sürüm</dt><dd>${u.url ? kac(u.surum) : 'Yakında'}</dd></div><div><dt>Kurulu sürüm</dt><dd>${kac(u.kurulu) || 'Yok'}</dd></div><div><dt>İndirme</dt><dd>${u.boyut ? mb(u.boyut) : 'Hazırlanıyor'}</dd></div></dl><div class="d">${u.kurulu && !suruyor(u) ? `<button data-sil="${kac(u.id)}">Kaldır</button>` : ''}${dugme(u)}<button data-kapat>Kapat</button></div>`;
  if (s !== sonDetay) $('#detay').innerHTML = sonDetay = s;
}
function ciz() {
  if (!D) return;
  const q = $('#ara').value.trim().toLocaleLowerCase('tr');
  document.querySelectorAll('[data-g]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.g === grup); const n = D.uygulamalar.filter(u => icinde(u, b.dataset.g)).length; b.lastChild.textContent = n; b.lastChild.className = b.dataset.g === 'guncel' && n ? 'var' : ''; });
  const g = D.uygulamalar.filter(u => guncel(u) && !suruyor(u)).length;
  $('#hepsi').hidden = !g; $('#hepsi').textContent = `Hepsini güncelle (${g})`;
  vitrin(); hizli(); indirme(); detayCiz();
  $('#baslik').textContent = BASLIK[grup];
  const kl = D.uygulamalar.filter(u => u.kurulu).length;
  $('#ozet').textContent = `${kl} uygulama kurulu, ${D.uygulamalar.length} uygulama var`;
  $('#sur').textContent = 'Launcher ' + D.surum;
  const h = D.uygulamalar.filter(u => icinde(u, grup) && (u.ad + ' ' + u.aciklama).toLocaleLowerCase('tr').includes(q)).map(u => {
    const i = kac(u.id), s = suruyor(u), o = u.is && u.is.toplam ? Math.min(100, u.is.alinan / u.is.toplam * 100) : 0;
    const dug = dugme(u);
    const alt = s ? `${u.is.asama[0].toLocaleUpperCase('tr') + u.is.asama.slice(1)}, ${mb(u.is.alinan)} / ${mb(u.is.toplam)}` : guncel(u) ? `Yeni sürüm hazır: ${kac(u.kurulu)} yerine ${kac(u.surum)}` : `${kac(u.aciklama)}${u.kurulu ? `. Sürüm ${kac(u.kurulu)}` : ''}`;
    return `<article class="${guncel(u) ? 'guncel' : ''}"><img src="simge/${i}.png" alt=""><div><h2><button class="ad" data-detay="${i}">${kac(u.ad)}</button></h2><p>${alt}</p></div><div class="d">${dug}</div>${s ? `<div class="cubuk"><i style="width:${o}%"></i></div>` : ''}${u.is && u.is.hata ? `<div class="hata">${kac(u.is.hata)}</div>` : ''}</article>`;
  }).join('') || `<p>${grup === 'guncel' ? 'Bütün uygulamaların güncel.' : grup === 'kurulu' ? 'Henüz uygulama kurmadın.' : 'Buna uyan uygulama yok.'}</p>`;
  if (h !== sonHtml) { // odak, yeniden çizimde kaybolmasın
    const o = document.activeElement?.dataset?.i || document.activeElement?.dataset?.detay;
    $('#liste').innerHTML = sonHtml = h;
    if (o) [...document.querySelectorAll('#liste button')].find(b => b.dataset.i === o || b.dataset.detay === o)?.focus();
  }
}
let zaman;
async function yokla() {
  clearTimeout(zaman);
  try { D = await api('durum', 'GET'); ciz(); } catch (e) { soyle(e.message === 'Failed to fetch' ? 'NOVA Launcher kapanmış. Yeniden aç.' : e.message, 1); }
  zaman = setTimeout(yokla, D && D.uygulamalar.some(suruyor) ? 500 : 4000);
}
async function yap(yol) { try { soyle(''); await api(yol); if (yol.startsWith('ac/')) soyle('Açılıyor…'); } catch (e) { soyle(e.message, 1); } yokla(); }
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.g !== undefined) { grup = b.dataset.g; ciz(); }
  else if (b.dataset.i) yap(b.dataset.i);
  else if (b.dataset.detay) { detayId = b.dataset.detay; sonDetay = ''; detayCiz(); $('#detay').showModal(); }
  else if (b.dataset.kapat !== undefined) $('#detay').close();
  else if (b.dataset.sil) {
    $('#detay').close();
    const u = D.uygulamalar.find(x => x.id === b.dataset.sil), d = $('#onay');
    d.firstElementChild.textContent = `${u.ad} kaldırılsın mı? Uygulamanın kendi klasöründeki ayarları da silinir. Başka yerlere kaydettiğin dosyalar kalır.`;
    d.returnValue = ''; d.onclose = () => d.returnValue === 'e' && yap('kaldir/' + u.id); d.showModal();
  }
});
$('#ara').addEventListener('input', ciz);
$('#hepsi').onclick = async () => { for (const u of D.uygulamalar.filter(u => guncel(u) && !suruyor(u))) await yap('kur/' + u.id); };
$('#yenile').onclick = async () => { soyle('Liste yenileniyor…'); try { await api('yenile'); soyle('Liste güncel.'); } catch (e) { soyle('Liste yenilenemedi: ' + e.message, 1); } yokla(); };
$('#klasor').onclick = () => yap('klasor');
$('#kisayol').onclick = async () => { try { await api('kisayol'); soyle('NOVA Launcher masaüstüne ve Başlat menüsüne eklendi.'); } catch (e) { soyle(e.message, 1); } };
yokla();

// WhatsApp mesajı
const md = $('#mesaj'), mt = $('#metin');
$('#wa').onclick = () => { $('#mhata').textContent = ''; md.showModal(); mt.focus(); };
$('#mkapat').onclick = () => md.close();
document.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
  const giris = [...document.querySelectorAll('[data-k]')].map(x => x.dataset.k).find(k => mt.value.startsWith(k));
  mt.value = (b.dataset.k + (giris ? mt.value.slice(giris.length) : mt.value)).slice(0, 1000); mt.focus();
});
$('#mgonder').onclick = async () => {
  try { await api('whatsapp', 'POST', { mesaj: mt.value }); md.close(); mt.value = ''; soyle('WhatsApp açılıyor. Mesajı orada gönder.'); }
  catch (e) { $('#mhata').textContent = e.message; }
};
mt.addEventListener('input', () => { $('#mhata').textContent = ''; });
document.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => { $('#mhata').textContent = ''; }));

$('#detay').addEventListener('close', () => { detayId = ''; });
document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d && d.id !== 'mesaj') { const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); } }));
document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('#ara').focus(); $('#ara').select(); } });
