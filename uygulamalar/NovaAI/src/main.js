'use strict';
// NOVA AI — Samet Şahin
const { app, BrowserWindow, ipcMain, shell, safeStorage, protocol, net, session, desktopCapturer, screen, Notification, Tray, Menu, globalShortcut, clipboard, dialog, nativeImage } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');
const { Depo, KARAKTERLER } = require('./store');
const { Beyin } = require('./brain');
const { aracKutusu, havaGetir, sistem } = require('./tools');
const { Telefon } = require('./phone');
const { sina, yedekAl, yedekYukle } = require('./ek3');
const { komutTemiz } = require('./komut');
const { Robotlar, agdaAra } = require('./robot');
const { vcfOku } = require('./ek2');
const { Defter, kurGetir, haberGetir } = require('./ek');

if (process.env.SAHIN_TEST_DATA && !app.isPackaged) app.setPath('userData', process.env.SAHIN_TEST_DATA);
// Program eskiden ŞAHİN AI adındaydı: ilk açılışta ayarlar, anahtarlar ve kayıtlar bir kez yeni klasöre kopyalanır.
(() => {
  const fs = require('fs'), yeni = app.getPath('userData'), eski = path.join(app.getPath('appData'), 'ŞAHİN AI');
  try {
    if (fs.existsSync(path.join(yeni, 'ayarlar.json')) || !fs.existsSync(path.join(eski, 'ayarlar.json'))) return;
    fs.mkdirSync(yeni, { recursive: true });
    const l = fs.readdirSync(eski).filter((a) => a.endsWith('.json') && a !== 'ayarlar.json');
    for (const a of ['Local State', ...l, 'ayarlar.json']) if (fs.existsSync(path.join(eski, a))) fs.copyFileSync(path.join(eski, a), path.join(yeni, a)); // Local State: şifrelerin anahtarı
  } catch (e) { console.error('Eski ayarlar taşınamadı', e); }
})();
app.commandLine.appendSwitch('lang', 'tr'); // tarih kutuları Türkçe
app.setAppUserModelId('com.sametsahin.novaai');
if (!app.requestSingleInstanceLock()) app.quit();
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);

const UI = path.join(__dirname, '..', 'ui'), IKON = path.join(__dirname, '..', 'build', 'icon.png');
let defter, miniOnce = null, haberler = [];
let win, tepsi, depo, beyin, kutu, telefon, cikiyor = false, soyledi = false;
const yolla = (k, v) => { if (win && !win.isDestroyed()) win.webContents.send(k, v); };
const goster = () => { if (win.isMinimized()) win.restore(); win.show(); win.focus(); };
const ac = () => { const gizliydi = !win.isVisible(); goster(); if (gizliydi) yolla('acilis'); }; // simgeden yeniden açılış
const sarkiKare = () => win.webContents.mainFrame.framesInSubtree.find((k) => /^https:\/\/www\.youtube\.com\/embed\//.test(k.url));

function bildir(baslik, metin) {
  yolla('bildirim', { baslik, metin });
  if (Notification.isSupported()) { const n = new Notification({ title: baslik, body: metin, icon: IKON }); n.on('click', goster); n.show(); }
}
async function ekranAl() {
  const d = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()), o = win.getOpacity(), f = Math.min(1, 1920 / (d.size.width * d.scaleFactor));
  win.setOpacity(0); // kendi penceremiz görüntüyü kapatmasın
  try {
    await new Promise((r) => setTimeout(r, 250));
    const k = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: Math.round(d.size.width * d.scaleFactor * f), height: Math.round(d.size.height * d.scaleFactor * f) } });
    const s = k.find((x) => x.display_id === String(d.id)) || k[0];
    if (!s || s.thumbnail.isEmpty()) throw new Error('Ekran görüntüsü alınamadı.');
    return s.thumbnail.toJPEG(82).toString('base64');
  } finally { win.setOpacity(o); }
}
function kameraAl() {
  return new Promise((ok, no) => {
    const t = setTimeout(() => { ipcMain.removeAllListeners('kamera-sonuc'); no(new Error('Kamera cevap vermedi.')); }, 15000);
    ipcMain.once('kamera-sonuc', (_e, r) => { clearTimeout(t); r?.veri ? ok(r.veri) : no(new Error(r?.hata || 'Kamera açılamadı.')); });
    yolla('kamera');
  });
}
const kimlik = () => depo.ayar.karakterler[depo.ayar.karakter];
const durum = () => ({ gizliBasladi: process.argv.includes('--gizli') && !win.isVisible(), ayar: depo.ayar, hafiza: depo.hafiza, takvim: depo.takvim.filter((k) => !k.bitti), gecmis: depo.gecmis.slice(-80), sayaclar: kutu.sayaclar(), odak: kutu.odak(), listeler: defter.listeler, notlar: defter.notlar.slice(0, 200), kisiler: defter.kisiler, uyku: !!beyin.uyku, pinVar: !!depo.gizli.pin, anahtarVar: !!depo.anahtar('gemini'), yedekVar: !!depo.anahtar('yedek'), modeller: beyin.modeller, surum: app.getVersion(), telefon: telefon.adres || null });

let gonderBekleyen = null, webSon = null;
function gonderOnay(k) { // kart ekranda geri sayar; pencere cevap vermezse gönderilmez
  gonderBekleyen?.(false); goster(); yolla('gonder', { ad: k.ad, no: k.no, mesaj: k.mesaj, sure: depo.ayar.gonderBekle });
  return new Promise((ok) => { const t = setTimeout(() => bitir(false), 90000), bitir = (v) => { clearTimeout(t); gonderBekleyen = null; yolla('gonderBitti'); ok(v); }; gonderBekleyen = bitir; });
}
async function onay(baslik, metin) {
  goster(); const r = await dialog.showMessageBox(win, { type: 'question', title: 'NOVA AI', message: baslik, detail: metin, buttons: ['Vazgeç', 'Evet'], defaultId: 0, cancelId: 0, noLink: true }); return r.response === 1;
}
function mini(ac) {
  if (ac === !!miniOnce) return;
  if (ac) { miniOnce = { b: win.getNormalBounds(), m: win.isMaximized() }; if (miniOnce.m) win.unmaximize(); win.setMinimumSize(230, 250); const e = screen.getDisplayMatching(win.getBounds()).workArea; win.setBounds({ width: 260, height: 300, x: e.x + e.width - 276, y: e.y + e.height - 316 }); win.setAlwaysOnTop(true); }
  else { const o = miniOnce; miniOnce = null; win.setAlwaysOnTop(false); win.setMinimumSize(980, 640); win.setBounds(o.b); if (o.m) win.maximize(); }
  yolla('mini', !!miniOnce);
}
function ayarUygula(d) {
  const o = () => JSON.stringify([depo.ayar.karakter, depo.ayar.karakterler, depo.ayar.sadeceAdim, depo.ayar.canliModel, depo.ayar.tercuman, depo.ayar.ozelKomutlar]), eski = o(); if (d.ozelKomutlar) d.ozelKomutlar = komutTemiz(d.ozelKomutlar);
  depo.ayarla(d);
  if ('acilistaBaslat' in d && app.isPackaged) app.setLoginItemSettings({ openAtLogin: !!d.acilistaBaslat, args: ['--gizli'] });
  if ('sohbetKaydet' in d) depo.sohbetYaz();
  if (eski !== o()) beyin.canliYenile();
  yolla('veri', durum());
}
async function rutinCalistir(r) { try { await beyin.yaz(r.komut, null, 'rutin'); } catch (e) { yolla('hata', `${r.ad}: ${e.message}`); } }

function pencere() {
  const a = screen.getPrimaryDisplay().workAreaSize;
  win = new BrowserWindow({
    width: Math.min(1360, a.width), height: Math.min(860, a.height), minWidth: 980, minHeight: 640, show: false, backgroundColor: '#070d18', icon: IKON, title: 'NOVA AI',
    titleBarStyle: 'hidden', titleBarOverlay: { color: '#070d18', symbolColor: '#b9cbe0', height: 44 },
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false },
  });
  win.loadURL('app://sahin/index.html');
  win.once('ready-to-show', () => { if (!process.argv.includes('--gizli')) win.show(); });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.on('close', (e) => {
    if (cikiyor || !depo.ayar.arkaPlanda) { cikiyor = true; app.quit(); return; }
    e.preventDefault(); beyin.uyan(true); beyin.canliDurdur(); yolla('radyo', null); win.hide(); // gizliyken mikrofon açık kalmaz
    if (!soyledi) { soyledi = true; new Notification({ title: kimlik().ad + ' arka planda', body: 'Hatırlatıcılar çalışmaya devam eder. Tamamen kapatmak için saat yanındaki simgeye sağ tıklayın.', icon: IKON }).show(); }
  });
}

app.on('second-instance', () => win && ac());
app.on('before-quit', () => { cikiyor = true; });
app.on('window-all-closed', () => app.quit());
app.on('will-quit', () => { globalShortcut.unregisterAll(); telefon?.kapat(); kutu?.kapat(); });

app.whenReady().then(() => {
  protocol.handle('app', (q) => {
    const y = path.normalize(path.join(UI, decodeURIComponent(new URL(q.url).pathname)));
    if (!y.startsWith(UI + path.sep)) return new Response('', { status: 404 });
    return net.fetch(pathToFileURL(y).href);
  });
  const bizim = (u) => String(u || '').startsWith('app://sahin');
  session.defaultSession.setPermissionRequestHandler((_w, izin, cb, d) => cb(izin === 'media' && bizim(d.requestingUrl)));
  session.defaultSession.setPermissionCheckHandler((_w, izin, k) => izin === 'media' && bizim(k));

  // YouTube, gömülü oynatıcıyı açan programın kimliğini Referer başlığında ister
  session.defaultSession.webRequest.onBeforeSendHeaders({ urls: ['https://www.youtube.com/embed/*'] }, (d, cb) => cb({ requestHeaders: { ...d.requestHeaders, Referer: 'https://com.sametsahin.novaai/' } }));

  depo = new Depo(app.getPath('userData'), safeStorage);
  const robot = new Robotlar(depo);
  defter = new Defter(depo); beyin = new Beyin(depo);
  kutu = aracKutusu({ robot, depo, app, shell, sor: (p, t) => beyin.sor(p, t), ekran: ekranAl, kamera: kameraAl, bildir, degisti: () => yolla('veri', durum()), defter, onay, gonderOnay, one: goster, web: (s) => { webSon = s; yolla('web', s); }, radyo: (r) => yolla('radyo', r), sarki: (v) => yolla('sarki', v), uyu: () => setTimeout(() => beyin.uyu(), beyin.istek ? 4000 : 300), pano: clipboard, uygula: (d) => setTimeout(() => ayarUygula(d), beyin.istek ? 2500 : 0) });
  beyin.calistir = (a, g) => kutu.calistir(a, g);
  for (const o of ['durum', 'mesaj', 'altyazi', 'ses', 'sesBitti', 'sus', 'arac', 'hata', 'bilgi', 'uyku', 'aracSonuc']) beyin.on(o, (v) => yolla(o, v));
  telefon = new Telefon((t) => beyin.yaz(t, null, 'telefon'), kimlik);
  if (depo.anahtar('gemini')) beyin.modelListesi().then(() => yolla('veri', durum())).catch(() => {});

  const al = (ad, f) => ipcMain.handle(ad, async (e, ...a) => {
    if (!bizim(e.senderFrame?.url)) return { hata: 'İzin yok' };
    try { return { sonuc: await f(...a) }; } catch (h) { return { hata: h.message }; }
  });
  al('durum', durum);
  al('ayarla', ayarUygula);
  const robotIs = { liste: () => robot.liste(), bagla: (a) => robot.bagla(a || {}), yenile: () => robot.yenile(), adla: (id, ad) => robot.adla(id, ad), ayir: () => robot.ayir(), ara: () => agdaAra(), yap: (id, islem) => { const r = depo.ayar.robotlar.find((x) => x.id === id); if (!r) throw new Error('Robot bulunamadı.'); return robot.yap(r, islem); } };
  al('robot', async (is, a, b) => { if (!Object.hasOwn(robotIs, is)) throw new Error('Bilinmeyen işlem'); try { return await robotIs[is](a, b); } catch (e) { throw new Error(require('./ek3').turkce(e)); } });
  al('sarki', (ses) => sarkiKare()?.executeJavaScript(`(() => { const v = document.querySelector('video'); if (v) v.volume = ${Math.min(1, Math.max(0, Number(ses) || 0))}; return { calar: !!v && !v.paused && v.currentTime > 0, bitti: !!v && v.ended, hata: !!document.querySelector('.ytp-error') }; })()`) ?? null);
  al('sina', async (ad) => { if (ad === 'whatsapp') { if (await kutu.whatsappVar()) return 'WhatsApp programı kurulu'; throw new Error('Kurulu değil. Microsoft Store’dan WhatsApp’ı kurup giriş yapın.'); } return sina(ad, { depo, beyin, hava: havaGetir }); });
  al('yedekAl', async () => { const r = await dialog.showSaveDialog(win, { title: 'Yedeği kaydet', defaultPath: path.join(app.getPath('documents'), `NOVA-AI-yedek-${new Date().toLocaleDateString('sv-SE')}.json`), filters: [{ name: 'NOVA AI yedeği', extensions: ['json'] }] }); if (r.canceled) return false; require('fs').writeFileSync(r.filePath, yedekAl(depo, defter)); return true; });
  al('yedekYukle', (m) => { yedekYukle(String(m).slice(0, 2e7), depo, defter); beyin.canliYenile(); yolla('veri', durum()); return true; });
  al('panoYaz', (m) => clipboard.writeText(String(m).slice(0, 20000)));
  al('uyku', (ac) => (ac ? beyin.uyu() : beyin.uyan()));
  al('gonderCevap', (v) => gonderBekleyen?.(v === true));
  al('webAc', (i) => { const u = webSon?.kaynaklar?.[i]?.adres; if (/^https?:\/\//i.test(u || '')) return shell.openExternal(u); });
  al('kisi', (is, a, b) => { let n = 0; if (is === 'ekle') { if (String(b).replace(/\D/g, '').length < 7) throw new Error('Numara eksik.'); defter.kisiEkle([{ ad: String(a).trim().slice(0, 80), no: String(b).replace(/[^\d+]/g, '') }]); } else if (is === 'sil') defter.kisiSil(a); else if (is === 'vcf') { const l = vcfOku(a); n = l.length; if (!n) throw new Error('Bu dosyada kişi bulunamadı.'); defter.kisiEkle(l); } yolla('veri', durum()); return n; });
  al('kur', () => kurGetir());
  al('haber', async () => (haberler = await haberGetir(depo.ayar.haberAdresi)));
  al('haberAc', (i) => { const u = haberler[i]?.adres; if (/^https?:\/\//i.test(u || '')) return shell.openExternal(u); });
  al('defter', (is, a, b) => { ({ ekle: () => defter.ekle(a, [b]), isaretle: () => defter.madde(a), sil: () => defter.madde(a, 'sil'), not: () => String(a || '').trim() && defter.notEkle(a), notSil: () => defter.notSil(a), listeSil: () => { defter.listeler = defter.listeler.filter((l) => l.ad !== a); defter.kaydet(); } })[is]?.(); yolla('veri', durum()); });
  al('rutin', (id) => { const r = depo.ayar.rutinler.find((x) => x.id === id); if (r) return rutinCalistir(r); });
  al('odakBitir', () => kutu.calistir('odak_bitir'));
  al('mini', mini);
  let pinYanlis = 0, pinBekle = 0;
  const pinBak = (p) => { if (Date.now() < pinBekle) throw new Error('Çok deneme oldu, bir dakika bekleyin.'); const t = depo.pinDogru(p); if (t) pinYanlis = 0; else if (++pinYanlis >= 5) { pinYanlis = 0; pinBekle = Date.now() + 6e4; } if (!t) throw new Error('PIN yanlış.'); };
  al('pinSina', pinBak);
  al('pinKur', (eski, yeni) => { pinBak(eski); depo.pinKur(yeni); yolla('veri', durum()); });
  al('karakterSifirla', (id) => { if (KARAKTERLER[id]) { depo.ayarla({ karakterler: { ...depo.ayar.karakterler, [id]: { ...KARAKTERLER[id] } } }); beyin.canliYenile(); yolla('veri', durum()); } });
  al('anahtar', async (hangi, deger) => {
    deger = String(deger || '').trim();
    if (hangi === 'gemini' && deger) await beyin.modelListesi(deger); // kaydetmeden önce gerçekten çalıştığını sına
    depo.anahtarYaz(hangi === 'gemini' ? 'gemini' : 'yedek', deger); yolla('veri', durum());
  });
  al('yaz', (m, r) => {
    m = String(m || '').slice(0, 20000); if (beyin.uyku) { beyin.uyan(); if (/^\s*uyan/i.test(m)) return {}; }
    if (!r && beyin.istek && beyin.canliMetin(m)) return { canli: true };
    return beyin.yaz(m, r?.data ? { mimeType: r.mimeType, data: r.data } : null).then((c) => ({ cevap: c }));
  });
  al('canli', (ac) => (ac ? beyin.canliBaslat() : beyin.canliDurdur()));
  al('hava', () => havaGetir(depo.ayar.sehir));
  al('sistem', sistem);
  al('hafizaSil', (id) => { depo.hafizaSil(id); yolla('veri', durum()); });
  al('kayitSil', (id) => { depo.kayitSil(id); yolla('veri', durum()); });
  al('kayitEkle', (k) => kutu.calistir('hatirlatici_ekle', k).then((r) => { if (r.hata) throw new Error(r.hata); }));
  al('sayacIptal', () => kutu.calistir('sayac_iptal'));
  al('gecmisSil', () => { depo.gecmisSil(); beyin.baglam = []; depo.pinKur(''); yolla('veri', durum()); });
  al('telefon', async (ac) => { if (!ac) { telefon.kapat(); return null; } const u = await telefon.ac(); return { adres: u, qr: await require('qrcode').toDataURL(u, { margin: 1, width: 520, color: { dark: '#07101cff', light: '#ffffffff' } }) }; });
  al('ac', (u) => { if (['https://aistudio.google.com/apikey', 'https://console.groq.com/keys', 'https://iot.tuya.com/'].includes(u) || /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/.test(u)) return shell.openExternal(u); });
  ipcMain.on('pcm', (_e, b) => beyin.sesGonder(b));

  pencere();
  tepsi = new Tray(nativeImage.createFromPath(IKON).resize({ width: 32, height: 32 })); tepsi.setToolTip('NOVA AI'); tepsi.on('click', ac);
  tepsi.setContextMenu(Menu.buildFromTemplate([{ label: 'Aç', click: ac }, { label: 'Konuşmaya başla', click: () => { goster(); yolla('kisayol'); } }, { type: 'separator' }, { label: 'Tamamen kapat', click: () => { cikiyor = true; app.quit(); } }]));
  globalShortcut.register('Control+Shift+Space', () => { if (!win.isVisible()) goster(); yolla('kisayol'); });

  let su = Date.now(), mola = Date.now();
  setInterval(() => {
    const s = Date.now(); let d = false;
    for (const k of depo.zamaniGelen(s)) { d = true; bildir(k.tur === 'etkinlik' ? 'Etkinlik zamanı' : 'Hatırlatma', k.baslik); }
    if (d) yolla('veri', durum());
    const n = new Date(s), bugun = n.toLocaleDateString('sv-SE'), dk = n.getHours() * 60 + n.getMinutes();
    for (const r of depo.ayar.rutinler) { // saati gelen rutini günde bir kez çalıştır
      const m = /^(\d\d):(\d\d)$/.exec(r.saat || ''), f = m ? dk - (m[1] * 60 + +m[2]) : -1;
      if (f >= 0 && f < 5 && r.son !== bugun) { r.son = bugun; depo.ayarla({ rutinler: depo.ayar.rutinler }); bildir(r.ad, 'Rutin çalışıyor'); rutinCalistir(r); }
    }
    if (!depo.ayar.suHatirlat) su = s; else if (s - su > depo.ayar.suHatirlat * 6e4) { su = s; bildir('Su molası', 'Bir bardak su içmenin zamanı.'); }
    if (!depo.ayar.molaHatirlat) mola = s; else if (s - mola > depo.ayar.molaHatirlat * 6e4) { mola = s; bildir('Dinlenme molası', 'Kalkıp biraz hareket edin, gözlerinizi dinlendirin.'); }
  }, 2000);
});
