const fs = require('fs'), fsp = fs.promises, path = require('path'), { app, Tray, Menu, nativeImage, Notification } = require('electron');
module.exports = async o => {
  let D = await o.oku('isler') || { isler: [], acilis: true }, suren = null, dur = false, tepsi; const DAMGA = /^\d{4}-\d\d-\d\d \d\d\.\d\d(\.\d\d)?$/, kucuk = p => process.platform === 'win32' ? p.toLowerCase() : p;
  const kaydet = () => o.yaz('isler', D), is = id => { const i = D.isler.find(x => x.id === id); if (!i) throw Error('Bu yedek işi bulunamadı'); return i; };
  const temizAd = s => s.replace(/[<>:"/\\|?*\x00-\x1f]/g, ' ').replace(/[. ]+$/, '').trim() || 'Yedek', yer = i => path.join(i.hedef, 'NOVA Yedek', temizAd(i.ad));
  const icinde = (a, b) => { const r = path.relative(kucuk(a), kucuk(b)); return r === '' || (!r.startsWith('..') && !path.isAbsolute(r)); };
  const surumler = async i => { try { return (await fsp.readdir(yer(i), { withFileTypes: true })).filter(e => e.isDirectory() && DAMGA.test(e.name)).map(e => e.name).sort(); } catch { return []; } };
  const damga = () => { const t = new Date(), p = n => String(n).padStart(2, '0'); return `${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())} ${p(t.getHours())}.${p(t.getMinutes())}.${p(t.getSeconds())}`; };
  // Değişmeyen dosya önceki yedeğe bağlanır (yer kaplamaz); disk desteklemiyorsa kopyalanır.
  async function kopyala(kay, hed, onc, r) {
    if (dur) throw Error('Yedekleme durduruldu'); await fsp.mkdir(hed, { recursive: true }); let l; try { l = await fsp.readdir(kay, { withFileTypes: true }); } catch (e) { r.hata.push(kay); return; }
    for (const e of l) { const a = path.join(kay, e.name), b = path.join(hed, e.name), c = onc && path.join(onc, e.name); if (dur) throw Error('Yedekleme durduruldu'); if (e.isSymbolicLink()) continue; if (e.isDirectory()) { await kopyala(a, b, c, r); continue; } if (!e.isFile()) continue;
      try { const s = await fsp.stat(a); let ok = false;
        if (c && !r.bagsiz) { const y = await fsp.stat(c).catch(() => null); if (y && y.size === s.size && Math.abs(y.mtimeMs - s.mtimeMs) < 2001) try { await fsp.link(c, b); ok = true; } catch (h) { if (['EPERM', 'ENOTSUP', 'EXDEV', 'EISDIR', 'EINVAL', 'ENOSYS', 'UNKNOWN'].includes(h.code)) r.bagsiz = true; } }
        if (!ok) { await fsp.copyFile(a, b); await fsp.utimes(b, s.atime, s.mtime); r.yeni++; r.b += s.size; } r.n++;
      } catch (h) { if (h.code === 'ENOSPC') throw Error('Yedek diskinde yer kalmadı'); r.hata.push(a); }
      if (Date.now() - r.z > 200) { r.z = Date.now(); o.gonder('ilerle', { id: r.id, n: r.n, ad: e.name }); } }
  }
  async function calistir(id) {
    if (suren) throw Error('Başka bir yedekleme sürüyor'); const i = is(id); suren = id; dur = false; o.gonder('degisti'); const r = { id, n: 0, yeni: 0, b: 0, hata: [], z: 0, bagsiz: false }; let g;
    try {
      if (!fs.existsSync(i.hedef)) throw Error('Yedek diski takılı değil veya klasör yok: ' + i.hedef);
      const var_ = i.kaynak.filter(k => fs.existsSync(k)), yok = i.kaynak.filter(k => !fs.existsSync(k)); if (!var_.length) throw Error('Yedeklenecek klasörler bulunamadı');
      const y = yer(i), onc = (await surumler(i)).at(-1), d = damga(); await fsp.mkdir(y, { recursive: true }); for (const e of await fsp.readdir(y)) if (e.endsWith('.yarim')) await fsp.rm(path.join(y, e), { recursive: true, force: true });
      g = path.join(y, d + '.yarim'); const ad = new Set();
      for (const k of var_) { let a = path.basename(k) || temizAd(k); while (ad.has(kucuk(a))) a += ' (2)'; ad.add(kucuk(a)); await kopyala(k, path.join(g, a), onc && path.join(y, onc, a), r); }
      await fsp.rename(g, path.join(y, d)); g = null; for (const e of (await surumler(i)).slice(0, -Math.max(1, i.tut))) await fsp.rm(path.join(y, e), { recursive: true, force: true });
      i.son = { t: Date.now(), n: r.n, yeni: r.yeni, b: r.b, eksik: [...yok, ...r.hata].slice(0, 50), eksikN: yok.length + r.hata.length };
    } catch (e) { i.son = { ...(i.son || {}), hata: e.message, hataT: Date.now() }; if (g) await fsp.rm(g, { recursive: true, force: true }).catch(() => {}); if (!dur && Notification.isSupported()) new Notification({ title: 'Yedek alınamadı: ' + i.ad, body: e.message }).show(); throw e; }
    finally { suren = null; i.denendi = Date.now(); await kaydet(); o.gonder('degisti'); menu(); }
    return i.son;
  }
  function sira() { // saati gelen veya bilgisayar kapalıyken kaçan yedek
    if (suren) return; const n = new Date(); for (const i of D.isler) { if (!i.acik) continue; const [s, d] = i.saat.split(':').map(Number), h = new Date(n); h.setHours(s, d, 0, 0); if (n < h) h.setDate(h.getDate() - 1); const tamam = i.son && i.son.t >= h.getTime() || i.kuruldu > h.getTime(), bekle = i.denendi && Date.now() - i.denendi < 30 * 60000; if (!tamam && !bekle) { calistir(i.id).catch(e => console.warn(e.message)); return; } }
  }
  const acilis = () => { if (process.platform === 'win32' && app.isPackaged) app.setLoginItemSettings({ openAtLogin: !!D.acilis && D.isler.some(i => i.acik), path: process.execPath, args: ['--gizli'] }); };
  function menu() { if (tepsi) { tepsi.setToolTip(suren ? 'NOVA Yedek: yedekleniyor' : 'NOVA Yedek'); tepsi.setContextMenu(Menu.buildFromTemplate([{ label: 'NOVA Yedek’i aç', click: o.goster }, { label: 'Hepsini şimdi yedekle', click: async () => { for (const i of D.isler) await calistir(i.id).catch(() => {}); } }, { type: 'separator' }, { label: 'Kapat (yedekleme durur)', click: o.cik }])); } }
  try { tepsi = new Tray(nativeImage.createFromPath(path.join(o.kok, 'icon.png')).resize({ width: 32, height: 32 })); tepsi.on('click', o.goster); menu(); } catch (e) { console.warn(e.message); }
  o.kapanirken = () => tepsi && D.isler.some(i => i.acik) ? (o.gonder('gizlendi'), false) : true; setInterval(sira, 60000); setTimeout(sira, 15000); acilis();
  return {
    durum: async () => ({ isler: await Promise.all(D.isler.map(async i => ({ ...i, surum: (await surumler(i)).reverse(), takili: fs.existsSync(i.hedef) }))), suren, acilis: D.acilis }),
    kur: async y => {
      if (!y.kaynak?.length) throw Error('En az bir klasör seç'); if (!y.hedef) throw Error('Yedeğin duracağı yeri seç'); if (!/^\d\d:\d\d$/.test(y.saat)) throw Error('Saati seç');
      for (const k of y.kaynak) if (icinde(k, path.join(y.hedef, 'NOVA Yedek')) || icinde(path.join(y.hedef, 'NOVA Yedek'), k)) throw Error('Yedek, yedeklenen klasörün içinde duramaz. Başka bir disk veya klasör seç.');
      const e = D.isler.find(x => x.id === y.id); if (D.isler.some(x => x !== e && kucuk(yer(x)) === kucuk(yer(y)))) throw Error('Bu adla bir yedek zaten var'); const v = { ad: temizAd(y.ad), kaynak: y.kaynak, hedef: y.hedef, saat: y.saat, tut: Math.min(60, Math.max(1, Number(y.tut) || 7)), acik: y.acik !== false };
      if (e) Object.assign(e, v); else D.isler.push({ id: Date.now().toString(36), kuruldu: Date.now(), ...v }); await kaydet(); acilis(); menu();
    },
    sil: async id => { if (suren === id) throw Error('Önce yedeklemeyi durdur'); D.isler = D.isler.filter(i => i.id !== id); await kaydet(); acilis(); }, calistir, durdur: () => { dur = true; }, acilisAyar: async v => { D.acilis = !!v; await kaydet(); acilis(); },
    klasor: id => o.app && require('electron').shell.openPath(yer(is(id))),
    geriAl: async (id, s, hedef) => { const i = is(id); if (!DAMGA.test(s)) throw Error('Geçersiz tarih'); const k = path.join(yer(i), s), h = path.join(hedef, `${temizAd(i.ad)} ${s}`); if (fs.existsSync(h)) throw Error('Bu klasörde aynı yedek zaten var: ' + h); await fsp.cp(k, h, { recursive: true, preserveTimestamps: true }); return h; },
  };
};
