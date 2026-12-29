// Bütün NOVA programlarının ortak arayüz yardımcıları
const $ = (s, k = document) => k.querySelector(s), $$ = (s, k = document) => [...k.querySelectorAll(s)];
const kac = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const kimlik = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const cagir = async (ad, ...a) => { const r = await nova.cagir(ad, ...a); if (r.hata) throw Error(r.hata); return r.deger; };
let bildirZ;
function bildir(t, hata) { const b = $('#bildir'); b.textContent = t; b.className = hata ? 'var hata' : 'var'; clearTimeout(bildirZ); bildirZ = setTimeout(() => { b.className = ''; }, hata ? 7000 : 3200); }
const dene = f => async (...a) => { try { return await f(...a); } catch (e) { console.warn(e); bildir(e.message, 1); } };
addEventListener('unhandledrejection', e => bildir(e.reason?.message || 'Bir şey ters gitti', 1));
// data-i="islem/deger" taşıyan düğmeleri işlere bağlar
function islemler(I) { document.addEventListener('click', e => { const d = e.target.closest('[data-i]'); if (!d || d.disabled) return; const [i, ...v] = d.dataset.i.split('/'); if (I[i]) dene(I[i])(v.join('/'), d, e); }); }
function pencere(ic, sinif = '') {
  const d = document.createElement('dialog'); d.className = sinif; d.innerHTML = ic; document.body.append(d); d.addEventListener('close', () => d.remove()); d.showModal(); return d;
}
const sor = (baslik, metin, dugme = 'Tamam', tehlike) => new Promise(r => {
  const d = pencere(`<form method="dialog"><h2>${kac(baslik)}</h2><p>${kac(metin)}</p><footer><button value="">Vazgeç</button><button class="ana${tehlike ? ' tehlike' : ''}" value="1">${kac(dugme)}</button></footer></form>`);
  d.addEventListener('close', () => r(d.returnValue === '1'));
});
// alanlar: [{k, ad, tip, secenek: [[deger, ad]], zorunlu, ipucu, yari}]
const form = (baslik, alanlar, v = {}, dugme = 'Kaydet', sil) => new Promise(r => {
  const alan = a => { const o = `id="f-${a.k}" name="${a.k}"${a.zorunlu ? ' required' : ''}${a.ipucu ? ` placeholder="${kac(a.ipucu)}"` : ''}`, d = v[a.k] ?? a.ilk ?? '';
    const g = a.tip === 'secim' ? `<select ${o}>${a.secenek.map(([x, y]) => `<option value="${kac(x)}"${String(x) === String(d) ? ' selected' : ''}>${kac(y)}</option>`).join('')}</select>`
      : a.tip === 'uzun' ? `<textarea ${o} rows="${a.satir || 3}">${kac(d)}</textarea>` : `<input ${o} type="${a.tip === 'para' ? 'text' : a.tip || 'text'}"${a.tip === 'para' ? ' inputmode="decimal"' : ''}${a.tip === 'number' ? ` step="${a.adim || 1}" min="${a.enAz ?? 0}"` : ''} value="${kac(a.tip === 'para' && d !== '' ? paraYaz(d) : d)}" autocomplete="off">`;
    return `<label${a.yari ? ' class="yari"' : ''}>${kac(a.ad)}${g}</label>`; };
  const d = pencere(`<form><h2>${kac(baslik)}</h2><div class="alanlar">${alanlar.map(alan).join('')}</div><footer>${sil ? '<button type="button" class="sil sade">Sil</button>' : ''}<button type="button" class="vaz">Vazgeç</button><button class="ana">${kac(dugme)}</button></footer></form>`);
  let sonuc = null; $('.vaz', d).onclick = () => d.close(); if (sil) $('.sil', d).onclick = () => { sonuc = 'sil'; d.close(); };
  $('form', d).onsubmit = e => {
    e.preventDefault(); const o = {};
    for (const a of alanlar) { const g = $('#f-' + a.k, d), x = g.value.trim(); g.setCustomValidity('');
      if (a.tip === 'para') { o[a.k] = x === '' ? 0 : kurus(x); if (Number.isNaN(o[a.k])) { g.setCustomValidity('Tutarı 1250,50 gibi yaz'); g.oninput = () => g.setCustomValidity(''); g.reportValidity(); return; } }
      else if (a.tip === 'number') o[a.k] = x === '' ? 0 : Number(x);
      else o[a.k] = x;
      if (a.zorunlu && x === '') { g.setCustomValidity('Burayı doldur'); g.oninput = () => g.setCustomValidity(''); g.reportValidity(); return; } }
    sonuc = o; d.close();
  };
  d.addEventListener('close', () => r(sonuc)); $('input,select,textarea', d)?.focus();
});
// Para kuruş olarak tutulur
function kurus(s) { s = String(s).replace(/[\s₺]|TL/gi, ''); if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); return /^-?\d+(\.\d*)?$/.test(s) ? Math.round(Number(s) * 100) : NaN; }
const paraYaz = k => (k / 100).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), para = k => paraYaz(k) + ' ₺';
const boyut = b => b >= 1e9 ? (b / 1e9).toLocaleString('tr-TR', { maximumFractionDigits: 1 }) + ' GB' : b >= 1e6 ? Math.round(b / 1e6).toLocaleString('tr-TR') + ' MB' : b >= 1e3 ? Math.round(b / 1e3) + ' KB' : b + ' B';
const gunYaz = t => new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }), saatYaz = t => new Date(t).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
const gunAnahtar = t => new Date(t).toLocaleDateString('sv');
const ara = (m, a) => { const d = s => String(s ?? '').toLocaleLowerCase('tr'); return d(a).split(/\s+/).every(p => d(m).includes(p)); };
const gecikme = (f, ms) => { let z; return (...a) => { clearTimeout(z); z = setTimeout(() => f(...a), ms); }; };
// Resmi küçültüp veri adresine çevirir
const resimAl = (dosya, enCok, tur = 'image/jpeg') => new Promise((ok, hata) => { const u = URL.createObjectURL(dosya), i = new Image(); i.onerror = () => { URL.revokeObjectURL(u); hata(Error('Bu resim açılamadı')); };
  i.onload = () => { const k = Math.min(1, enCok / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(i.naturalWidth * k)); c.height = Math.max(1, Math.round(i.naturalHeight * k)); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL(tur, .86)); }; i.src = u; });
const dosyaSec = kabul => new Promise(r => { const g = document.createElement('input'); g.type = 'file'; g.accept = kabul; g.onchange = () => r(g.files[0] || null); g.oncancel = () => r(null); g.click(); });
document.addEventListener('DOMContentLoaded', () => {
  document.body.insertAdjacentHTML('beforeend', '<div id="bildir" role="status" aria-live="polite"></div>');
  const m = $('#ust .marka'); if (m) m.onclick = dene(async () => { const b = await cagir('bilgi'); pencere(`<form method="dialog" class="hakkinda"><img src="icon.png" width="72" height="72" alt=""><h2>${kac(b.ad)}</h2><p>Sürüm ${kac(b.surum)}<br>Geliştiren: Samet Şahin</p><footer><button class="ana">Kapat</button></footer></form>`); });
});
