// NOVA masaüstü programlarının ortak ana süreci. Program ayarları package.json içindeki "nova" alanından gelir.
const { app, BrowserWindow, ipcMain, dialog, shell, session } = require('electron');
const fs = require('fs'), fsp = fs.promises, path = require('path');
const kok = path.join(__dirname, '..'), P = require(path.join(kok, 'package.json')), A = P.nova || {};
app.setName(P.productName); app.commandLine.appendSwitch('lang', 'tr');
if (process.platform === 'win32') app.setAppUserModelId('com.sametsahin.' + P.name.replace(/-/g, ''));
let pencere = null, cikiliyor = false;
const veriYolu = ad => { if (!/^[a-z0-9-]{1,60}$/.test(ad)) throw Error('Geçersiz kayıt adı'); return path.join(app.getPath('userData'), 'veri', ad + '.json'); };

// Kayıt: önce geçici dosyaya yazılır, sonra yer değiştirir; elektrik kesilse de eski dosya bozulmaz.
const sira = new Map();
function yaz(ad, deger) {
  const y = veriYolu(ad), m = JSON.stringify(deger);
  const is = (sira.get(ad) || Promise.resolve()).catch(() => {}).then(async () => {
    await fsp.mkdir(path.dirname(y), { recursive: true });
    const f = await fsp.open(y + '.yeni', 'w'); try { await f.writeFile(m); await f.sync(); } finally { await f.close(); }
    await fsp.copyFile(y, y + '.eski').catch(() => {});
    for (let i = 0; ; i++) try { await fsp.rename(y + '.yeni', y); break; } catch (e) { if (i > 5) throw Error('Kayıt yapılamadı: ' + e.message); await new Promise(r => setTimeout(r, 80)); }
  });
  sira.set(ad, is); return is;
}
async function oku(ad) {
  const y = veriYolu(ad); let var_ = false;
  for (const d of [y, y + '.eski']) try { const m = await fsp.readFile(d, 'utf8'); var_ = true; return JSON.parse(m); } catch (e) { if (e.code !== 'ENOENT') var_ = true; }
  if (var_) throw Error('Kayıtlı bilgiler okunamadı: ' + y); return null;
}
async function liste(on) { try { return (await fsp.readdir(path.join(app.getPath('userData'), 'veri'))).filter(d => d.startsWith(on) && d.endsWith('.json')).map(d => d.slice(0, -5)).sort(); } catch { return []; } }
async function gunlukYedek() { // son 14 günün kaydı saklanır
  const v = path.join(app.getPath('userData'), 'veri'), k = path.join(app.getPath('userData'), 'yedek'), g = new Date().toLocaleDateString('sv');
  if (!fs.existsSync(v) || fs.existsSync(path.join(k, g))) return;
  await fsp.cp(v, path.join(k, g), { recursive: true });
  for (const e of (await fsp.readdir(k)).filter(x => /^\d{4}-\d\d-\d\d$/.test(x)).sort().slice(0, -14)) await fsp.rm(path.join(k, e), { recursive: true, force: true });
}
const filtre = f => f ? [{ name: f[0], extensions: f.slice(1) }] : undefined;
const kanallar = {
  bilgi: () => ({ ad: P.productName, surum: P.version, belge: app.getPath('documents') }),
  oku, yaz, liste,
  sec: async ({ klasor, coklu, tur, baslik } = {}) => {
    const r = await dialog.showOpenDialog(pencere, { title: baslik, properties: [klasor ? 'openDirectory' : 'openFile', ...(coklu ? ['multiSelections'] : [])], filters: klasor ? undefined : filtre(tur) });
    return r.canceled ? [] : r.filePaths;
  },
  kaydet: async ({ ad, tur, metin, b64 }) => {
    const r = await dialog.showSaveDialog(pencere, { defaultPath: path.join(app.getPath('documents'), ad), filters: filtre(tur) });
    if (r.canceled || !r.filePath) return null;
    await fsp.writeFile(r.filePath, b64 != null ? Buffer.from(b64, 'base64') : metin); return r.filePath;
  },
  metinOku: async (tur) => { const r = await dialog.showOpenDialog(pencere, { properties: ['openFile'], filters: filtre(tur) }); return r.canceled ? null : { ad: path.basename(r.filePaths[0]), metin: await fsp.readFile(r.filePaths[0], 'utf8') }; },
  goster: y => shell.showItemInFolder(path.normalize(y)),
  ac: u => { if (!/^https:\/\//.test(u)) throw Error('Bu adres açılamaz'); return shell.openExternal(u); },
  yazdir: ({ html, genislik, pdf }) => yazdir(html, genislik, pdf),
};
async function yazdir(html, genislik, pdf) { // ayrı, betik çalıştırmayan pencerede yazdırır
  const p = new BrowserWindow({ show: false, webPreferences: { javascript: false, sandbox: true } });
  const g = path.join(app.getPath('temp'), `nova-yazdir-${Date.now()}.html`);
  try {
    await fsp.writeFile(g, html); await p.loadFile(g);
    if (pdf) {
      const r = await dialog.showSaveDialog(pencere, { defaultPath: path.join(app.getPath('documents'), pdf), filters: filtre(['PDF', 'pdf']) });
      if (r.canceled) return null; await fsp.writeFile(r.filePath, await p.webContents.printToPDF({ printBackground: true, pageSize: 'A4' })); return r.filePath;
    }
    return await new Promise((ok, hata) => p.webContents.print({ printBackground: true, ...(genislik ? { margins: { marginType: 'none' }, pageSize: { width: genislik * 1000, height: 297000 } } : {}) }, (o, n) => o || /cancel/i.test(n) ? ok(o) : hata(Error('Yazdırılamadı. Yazıcının açık ve bağlı olduğuna bak.'))));
  } finally { p.destroy(); fsp.rm(g, { force: true }).catch(() => {}); }
}
const gonder = (ad, ...a) => pencere && !pencere.isDestroyed() && pencere.webContents.send('olay', ad, a);
const ortam = { app, kok, P, oku, yaz, gonder, pencere: () => pencere, goster: () => pencereAc(), cik: () => { cikiliyor = true; app.quit(); } };

function pencereAc(gizli) {
  if (pencere) { if (pencere.isMinimized()) pencere.restore(); pencere.show(); pencere.focus(); return; }
  pencere = new BrowserWindow({
    width: A.en || 1180, height: A.boy || 780, minWidth: A.enAz || 860, minHeight: A.boyAz || 560, show: false, backgroundColor: A.zemin || '#141218', title: P.productName,
    icon: path.join(kok, 'icon.png'), autoHideMenuBar: true, titleBarStyle: 'hidden', titleBarOverlay: { color: A.zemin || '#141218', symbolColor: '#fff8f3', height: 47 },
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, backgroundThrottling: !A.arkaplan },
  });
  pencere.setMenu(null);
  pencere.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  pencere.webContents.on('will-navigate', e => e.preventDefault());
  pencere.once('ready-to-show', () => { if (!gizli) pencere.show(); });
  pencere.on('close', e => { if (!cikiliyor && ortam.kapanirken && ortam.kapanirken() === false) { e.preventDefault(); pencere.hide(); } });
  pencere.on('closed', () => { pencere = null; });
  pencere.loadFile(path.join(kok, 'index.html'));
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => pencereAc());
  app.on('before-quit', () => { cikiliyor = true; });
  app.on('window-all-closed', () => app.quit());
  app.whenReady().then(async () => {
    const izin = new Set(A.izin || []), bizim = u => String(u || '').startsWith('file://');
    session.defaultSession.setPermissionRequestHandler((w, i, ok, d) => ok(izin.has(i) && bizim(d.requestingUrl)));
    session.defaultSession.setPermissionCheckHandler((w, i, o) => izin.has(i) && bizim(o));
    if (A.yedek) await gunlukYedek().catch(e => console.error(e));
    if (fs.existsSync(path.join(kok, 'arka.js'))) Object.assign(kanallar, await require(path.join(kok, 'arka.js'))(ortam));
    ipcMain.handle('cagir', async (e, ad, a) => {
      if (!bizim(e.senderFrame?.url)) return { hata: 'İzin yok' };
      try { if (!Object.hasOwn(kanallar, ad)) throw Error('Bilinmeyen istek: ' + ad); return { deger: await kanallar[ad](...a) }; } catch (h) { return { hata: h.message || String(h) }; }
    });
    pencereAc(process.argv.includes('--gizli'));
  });
}
