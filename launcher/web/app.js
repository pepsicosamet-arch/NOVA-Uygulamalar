'use strict';
const $ = s => document.querySelector(s);
let anahtar = location.hash.slice(1);
try { anahtar ? sessionStorage.setItem('n', anahtar) : anahtar = sessionStorage.getItem('n') || ''; } catch {}
history.replaceState(null, '', '/');
const RENK = {'foto': '#d42f1c', 'isik': '#f07c00', 'vektor': '#086a72', 'film': '#3a1fb0', 'efekt': '#8b1470', 'tasarim': '#4b7d0b', 'pdf': '#850c2c', 'yazi': '#173a9e', 'tablo': '#0a5c3a', 'sunum': '#c94a06', 'miksaj': '#0a5479', 'animasyon': '#c45a00', 'arayuz': '#a8164e', 'cizim': '#123f86', 'doku': '#551a8b', 'malzeme': '#40312a', 'kesim': '#8e1616', 'atolye': '#232b8c'};
let D = null, vitrinId = '', sonVitrin = '', grup = '', sonHtml = '';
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
const icinde = (u, g) => !g || (g === 'kurulu' ? !!u.kurulu : u.tur === g);
function dugme(u) {
  const i = kac(u.id);
  return suruyor(u) ? `<button data-i="iptal/${i}">İptal</button>`
      : u.kurulu ? `${guncel(u) ? `<button class="dolu" data-i="kur/${i}">Güncelle</button>` : ''}<button class="${guncel(u) ? '' : 'dolu'}" data-i="ac/${i}">Aç</button><button data-sil="${i}">Kaldır</button>`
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
  const s = `<img src="simge/${kac(u.id)}.png" alt=""><h2>${kac(u.ad)}</h2><p>${kac(m)}</p><div class="d">${dugme(u)}</div>`;
  if (s !== sonVitrin) { $('#vitrin').innerHTML = sonVitrin = s; $('#vitrin').style.setProperty('--r', RENK[u.id]); }
}
function ciz() {
  if (!D) return;
  const q = $('#ara').value.trim().toLocaleLowerCase('tr');
  document.querySelectorAll('[data-g]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.g === grup); b.lastChild.textContent = D.uygulamalar.filter(u => icinde(u, b.dataset.g)).length; });
  const g = D.uygulamalar.filter(u => guncel(u) && !suruyor(u)).length;
  $('#hepsi').hidden = !g; $('#hepsi').textContent = `Hepsini güncelle (${g})`;
  vitrin();
  $('#sur').textContent = 'Launcher ' + D.surum;
  const h = D.uygulamalar.filter(u => icinde(u, grup) && (u.ad + ' ' + u.aciklama).toLocaleLowerCase('tr').includes(q)).map(u => {
    const i = kac(u.id), s = suruyor(u), o = u.is && u.is.toplam ? Math.min(100, u.is.alinan / u.is.toplam * 100) : 0;
    const dug = dugme(u);
    const alt = s ? `${u.is.asama[0].toLocaleUpperCase('tr') + u.is.asama.slice(1)}, ${mb(u.is.alinan)} / ${mb(u.is.toplam)}` : guncel(u) ? `Yeni sürüm hazır: ${kac(u.kurulu)} yerine ${kac(u.surum)}` : `${kac(u.aciklama)}${u.kurulu ? `. Sürüm ${kac(u.kurulu)}` : ''}`;
    return `<article class="${guncel(u) ? 'guncel' : ''}"><img src="simge/${i}.png" alt=""><div><h2>${kac(u.ad)}</h2><p>${alt}</p></div><div class="d">${dug}</div>${s ? `<div class="cubuk"><i style="width:${o}%"></i></div>` : ''}${u.is && u.is.hata ? `<div class="hata">${kac(u.is.hata)}</div>` : ''}</article>`;
  }).join('') || '<p>Burada gösterilecek uygulama yok.</p>';
  if (h !== sonHtml) { // odak, yeniden çizimde kaybolmasın
    const o = document.activeElement?.dataset?.i || document.activeElement?.dataset?.sil;
    $('#liste').innerHTML = sonHtml = h;
    if (o) [...document.querySelectorAll('#liste button')].find(b => b.dataset.i === o || b.dataset.sil === o)?.focus();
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
  else if (b.dataset.sil) {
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
