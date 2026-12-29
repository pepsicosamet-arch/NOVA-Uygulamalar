const fs = require('fs'), fsp = fs.promises, path = require('path'), os = require('os'), crypto = require('crypto'), { shell } = require('electron');
module.exports = o => {
  const yerel = process.env.LOCALAPPDATA || path.join(os.homedir(), '.cache'), GUN = 864e5; let dur = false, bulunan = new Set();
  const tarayici = (ad, kok) => ({ ad, kok });
  // Yalnızca bu listedeki yerler temizlenir. İçlerindeki dosyalar silinince Windows ve programlar yenisini oluşturur.
  const YER = {
    gecici: { ad: 'Geçici dosyalar', ne: 'Programların bırakıp unuttuğu dosyalar. Son 2 günün dosyalarına dokunulmaz.', yol: () => [os.tmpdir()], yas: 2 * GUN },
    cokme: { ad: 'Hata raporları', ne: 'Programlar çöktüğünde biriken kayıtlar.', yol: () => [path.join(yerel, 'CrashDumps'), path.join(yerel, 'Microsoft', 'Windows', 'WER')], yas: 0 },
    tarayici: { ad: 'Tarayıcı önbelleği', ne: 'Chrome, Edge ve Brave’in sakladığı site resimleri. Şifrelerin ve oturumların durur. Önce tarayıcıyı kapat.', yas: 0, yol: () => [['Google', 'Chrome'], ['Microsoft', 'Edge'], ['BraveSoftware', 'Brave-Browser']].flatMap(p => { const k = path.join(yerel, ...p, 'User Data'); try { return fs.readdirSync(k).filter(d => d === 'Default' || /^Profile \d+$/.test(d)).flatMap(d => [path.join(k, d, 'Cache'), path.join(k, d, 'Code Cache')]); } catch { return []; } }) },
  };
  const nefes = () => new Promise(r => setImmediate(r));
  // Bağlantıları (kısayol klasörleri) izlemeden dolaşır
  async function* gez(kok, atla) {
    const y = [kok]; let n = 0;
    while (y.length && !dur) { const k = y.pop(); let l; try { l = await fsp.readdir(k, { withFileTypes: true }); } catch { continue; }
      for (const e of l) { const p = path.join(k, e.name); if (e.isSymbolicLink()) continue; if (e.isDirectory()) { if (!atla || !atla(e.name, p)) y.push(p); } else if (e.isFile()) { let s; try { s = await fsp.lstat(p); } catch { continue; } if (!s.isSymbolicLink()) yield { p, s }; } if (++n % 400 === 0) await nefes(); } }
  }
  const eski = (y, s) => Date.now() - Math.max(s.mtimeMs, s.birthtimeMs || 0) >= y.yas;
  async function cope(id, sil) {
    const y = YER[id]; if (!y) throw Error('Bilinmeyen alan'); let b = 0, n = 0, kalan = 0;
    for (const k of y.yol()) for await (const { p, s } of gez(k)) if (eski(y, s)) { if (sil) try { await fsp.unlink(p); } catch { kalan++; continue; } b += s.size; n++; }
    return { b, n, kalan };
  }
  const ATLA = new Set(['$recycle.bin', 'system volume information', 'windows', 'program files', 'program files (x86)', 'programdata', 'appdata', 'node_modules', '.git']);
  const atla = ad => ATLA.has(ad.toLowerCase());
  const bulutta = s => s.blocks === 0 && s.size > 8192; // OneDrive’da duran, bilgisayara inmemiş dosya: okumak indirirdi
  const ozet = (p, bas) => new Promise((ok, h) => { const c = crypto.createHash('sha256'); fs.createReadStream(p, bas ? { end: 65535 } : {}).on('data', d => c.update(d)).on('end', () => ok(c.digest('hex'))).on('error', h); });
  async function kume(l, f) { const m = new Map(); for (const x of l) { if (dur) break; let a; try { a = await f(x); } catch { continue; } if (!m.has(a)) m.set(a, []); m.get(a).push(x); } return [...m.values()].filter(g => g.length > 1); }
  return {
    yerler: () => Object.entries(YER).map(([id, y]) => ({ id, ad: y.ad, ne: y.ne })),
    olc: id => { dur = false; return cope(id, false); }, temizle: id => { dur = false; return cope(id, true); }, durdur: () => { dur = true; },
    ayni: async kok => {
      dur = false; bulunan = new Set(); const b = new Map(), gorulen = new Set(); let n = 0;
      for await (const { p, s } of gez(kok, atla)) { if (++n % 500 === 0) o.gonder('ilerle', `${n.toLocaleString('tr-TR')} dosyaya bakıldı`); if (s.size < 4096 || bulutta(s)) continue; const i = s.dev + ':' + s.ino; if (s.ino && gorulen.has(i)) continue; gorulen.add(i); if (!b.has(s.size)) b.set(s.size, []); b.get(s.size).push({ p, b: s.size, t: s.mtimeMs }); }
      const aday = [...b.values()].filter(g => g.length > 1), r = []; let i = 0;
      for (const g of aday) { if (dur) break; if (++i % 10 === 0) o.gonder('ilerle', `Karşılaştırılıyor: ${i} / ${aday.length}`); for (const h of await kume(g, x => ozet(x.p, true))) for (const t of g[0].b <= 65536 ? [h] : await kume(h, x => ozet(x.p))) r.push(t.sort((x, y) => x.t - y.t)); }
      r.sort((x, y) => y[0].b * (y.length - 1) - x[0].b * (x.length - 1)); const son = r.slice(0, 500); son.flat().forEach(x => bulunan.add(x.p)); return { grup: son, n, yarim: dur };
    },
    buyuk: async kok => { dur = false; bulunan = new Set(); let l = [], n = 0; for await (const { p, s } of gez(kok, atla)) { if (++n % 500 === 0) o.gonder('ilerle', `${n.toLocaleString('tr-TR')} dosyaya bakıldı`); if (s.size > 2e7) l.push({ p, b: s.size, t: s.mtimeMs }); if (l.length > 2000) l = l.sort((x, y) => y.b - x.b).slice(0, 200); } l = l.sort((x, y) => y.b - x.b).slice(0, 200); l.forEach(x => bulunan.add(x.p)); return { liste: l, n, yarim: dur }; },
    // Yalnızca az önce listelenen dosyalar, geri alınabilsin diye Geri Dönüşüm Kutusu’na gider
    kutuya: async l => { const giden = [], kalan = []; for (const p of l) { if (!bulunan.has(p)) { kalan.push(p); continue; } try { await shell.trashItem(p); giden.push(p); bulunan.delete(p); } catch { kalan.push(p); } } return { giden, kalan }; },
    disk: async () => { const s = await fsp.statfs(os.homedir()); return { bos: s.bavail * s.bsize, tum: s.blocks * s.bsize }; }, ev: () => os.homedir(),
  };
};
