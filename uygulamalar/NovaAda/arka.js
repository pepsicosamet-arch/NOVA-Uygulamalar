// NOVA Ada ana süreci: çentik ve dock pencereleri, Windows yardımcısı, hatırlatmalar.
const fs = require('fs'), fsp = fs.promises, os = require('os'), path = require('path'), { spawn } = require('child_process');
const { app, BrowserWindow, Tray, Menu, nativeImage, screen, shell, desktopCapturer, globalShortcut, safeStorage, clipboard } = require('electron');
const WIN = process.platform === 'win32';
const VARSAYILAN = { yuzey: 'siyah', renk: '#f2643d', mevsim: 'yok', ada: true, acilis: 'uzerine', ince: false, dock: true, boy: 42, dockGizle: false, baslat: true, onizleme: true, otomatik: false, cubuk: false, oyun: true, sabit: null };
const SECENEK = { yuzey: ['siyah', 'saydam', 'renkli', 'acik'], mevsim: ['yok', 'kar', 'cicek', 'yaprak', 'atesbocegi'], acilis: ['uzerine', 'tikla'], boy: [36, 42, 52] };
const SITE = { instagram: 'https://www.instagram.com/xsametsahinx/', tiktok: 'https://www.tiktok.com/@xsametsahinx', youtube: 'https://www.youtube.com/@xsametsahinx', x: 'https://x.com/xsametsahinx', github: 'https://github.com/pepsicosamet-arch', eposta: 'mailto:samet.sahin.iletisim@gmail.com', whatsapp: 'https://wa.me/905539205215', nova: 'https://novaindirici.com.tr/', anahtar: 'https://aistudio.google.com/apikey' };
const MODEL = ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-flash-latest'];

module.exports = async o => {
  const A = { ...VARSAYILAN }; let takvim = [], raf = [], notlar = [], ilk = false;
  const kayit = async (ad, y) => { try { return await o.oku(ad) ?? y; } catch (e) { console.warn(e.message); return y; } };
  const e0 = await kayit('ayar', null); ilk = !e0; for (const k in VARSAYILAN) if (e0 && k in e0) A[k] = e0[k];
  takvim = await kayit('takvim', []); raf = await kayit('raf', []); notlar = await kayit('notlar', []);
  const P = { ada: null, dock: null }, alan = { ada: null, dock: null }, icinde = { ada: false, dock: false };
  const yolla = (k, ad, ...a) => { const p = P[k]; if (p && !p.isDestroyed()) p.webContents.send('olay', ad, a); };
  const herkese = (ad, ...a) => { yolla('ada', ad, ...a); yolla('dock', ad, ...a); o.gonder(ad, ...a); };
  const belir = (simge, metin, ses) => yolla('ada', 'belir', simge, metin, !!ses);

  // ---- Windows yardımcısı
  const S = { pencere: { l: [], on: 0 }, durum: { ses: -1, sessiz: false, parlak: -1, pil: -1, sarj: false }, radyo: { wifi: 'yok', bt: 'yok' }, muzik: null, tam: false };
  let yar = null, kapaniyor = false, hataSayi = 0; const paketSimge = new Map();
  function yardimci() {
    const sahte = !app.isPackaged && process.env.NOVA_ADA_SAHTE, exe = path.join(app.isPackaged ? process.resourcesPath : o.kok, 'araclar', 'nova-ada-yardimci.exe');
    if (!sahte && !(WIN && fs.existsSync(exe))) return;
    const bas = Date.now(); let kalan = '';
    yar = spawn(sahte ? process.env.NOVA_ADA_NODE : exe, sahte ? [sahte] : [String(process.pid)], { cwd: os.tmpdir(), windowsHide: true, detached: WIN, /* program zorla kapatılsa da yardımcı yaşar, görev çubuğunu geri getirip çıkar */ stdio: ['pipe', 'pipe', 'ignore'] });
    yar.stdin.on('error', () => {}); yar.on('error', e => console.warn(e.message)); yar.stdout.setEncoding('utf8');
    yar.stdout.on('data', d => { const s = (kalan + d).split('\n'); kalan = s.pop(); for (const x of s) if (x.trim()) try { isle(JSON.parse(x)); } catch (e) { console.warn('yardımcı:', e.message); } });
    yar.on('exit', () => { yar = null; if (kapaniyor) return; hataSayi = Date.now() - bas > 60000 ? 0 : hataSayi + 1; if (hataSayi < 5) setTimeout(yardimci, 1500 * (hataSayi + 1)); });
    komut('oyun', A.oyun ? 1 : 0); if (A.cubuk && A.dock) komut('cubuk', 1);
  }
  const komut = (k, a = '') => { if (yar && yar.stdin.writable) yar.stdin.write(`${k} ${String(a).replace(/[\r\n]/g, ' ')}\n`); };
  const uyarilar = [];
  function isle({ t, d }) {
    if (t === 'uyari') { uyarilar.push(d); if (uyarilar.length > 30) uyarilar.shift(); return console.log('yardımcı uyarısı:', d); }
    if (t === 'simge') { const b = paketSimge.get(d.p); if (b) b(d.r); return; }
    const once = S[t]; S[t] = d;
    if (t === 'pencere') dockYaz();
    else if (t === 'tam') gorun();
    else {
      yolla('ada', t, d);
      if (t === 'durum' && once.pil >= 0) { if (d.sarj && !once.sarj) belir('sarj', `Şarj oluyor, %${d.pil}`); else if (!d.sarj && d.pil <= 20 && once.pil > 20) belir('pil', `Pil azaldı, %${d.pil}`, 1); }
      if (t === 'muzik' && d && d.cal && d.ad && once?.ad !== d.ad) belir('muzik', d.kim ? `${d.ad}, ${d.kim}` : d.ad);
    }
  }

  // ---- pencereler
  const BOY = { ada: [680, 440], dock: [0, 270] };
  function konum() {
    const e = screen.getPrimaryDisplay(), b = e.bounds, w = e.workArea;
    P.ada?.setBounds({ x: Math.round(b.x + (b.width - BOY.ada[0]) / 2), y: b.y, width: BOY.ada[0], height: BOY.ada[1] });
    const alt = A.cubuk ? b.y + b.height : w.y + w.height; P.dock?.setBounds({ x: b.x, y: alt - BOY.dock[1], width: b.width, height: BOY.dock[1] });
  }
  async function katman(k) {
    const p = P[k] = new BrowserWindow({ width: 680, height: 300, show: false, frame: false, transparent: true, resizable: false, movable: false, minimizable: false, maximizable: false, fullscreenable: false, skipTaskbar: true, hasShadow: false, focusable: k === 'ada', alwaysOnTop: true, title: k === 'ada' ? 'NOVA Ada çentik' : 'NOVA Ada dock',
      webPreferences: { preload: path.join(o.kok, 'ortak', 'preload.js'), contextIsolation: true, sandbox: true, backgroundThrottling: false } });
    p.setAlwaysOnTop(true, 'screen-saver'); p.setIgnoreMouseEvents(true); p.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); p.webContents.on('will-navigate', e => e.preventDefault());
    p.on('closed', () => { if (P[k] === p) { P[k] = null; alan[k] = null; icinde[k] = false; } });
    if (k === 'ada') p.on('blur', () => yolla('ada', 'odakgitti')); konum(); await p.loadFile(path.join(o.kok, k + '.html'));
  }
  function gorun() { for (const k of ['ada', 'dock']) { const p = P[k]; if (!p || p.isDestroyed()) continue; if (S.tam) p.hide(); else if (!p.isVisible()) { p.showInactive(); p.setAlwaysOnTop(true, 'screen-saver'); } } }
  async function kur() { for (const k of ['ada', 'dock']) { if (A[k] && !P[k]) await katman(k); else if (!A[k] && P[k]) P[k].destroy(); } konum(); gorun(); dockYaz(true); }
  // Pencereler saydam ve ekrandan büyük: fare yalnızca görünen parçanın üstündeyken tıklamaları alırlar.
  const fare = setInterval(() => {
    const f = screen.getCursorScreenPoint();
    for (const k of ['ada', 'dock']) {
      const p = P[k], a = alan[k]; if (!p || p.isDestroyed() || !p.isVisible() || !a) continue; const b = p.getBounds(), x = f.x - b.x, y = f.y - b.y, i = a.some(r => x >= r[0] && y >= r[1] && x < r[0] + r[2] && y < r[1] + r[3]);
      if (i !== icinde[k]) { icinde[k] = i; p.setIgnoreMouseEvents(!i); yolla(k, 'fare', i); }
    }
  }, 50);
  for (const e of ['display-metrics-changed', 'display-added', 'display-removed']) screen.on(e, () => setTimeout(konum, 300));

  // ---- dock listesi
  const simgeler = new Map(); let sonDock = '';
  function simge(id, yol, paket) {
    if (simgeler.has(id)) return simgeler.get(id); simgeler.set(id, '');
    (async () => {
      let r = '';
      if (paket && yar) r = await new Promise(ok => { const z = setTimeout(() => ok(''), 4000); paketSimge.set(paket, x => { clearTimeout(z); paketSimge.delete(paket); ok(x); }); komut('simge', paket); });
      if (!r && yol) { try { const g = await nativeImage.createThumbnailFromPath(yol, { width: 96, height: 96 }); if (!g.isEmpty()) r = g.toDataURL(); } catch {} }
      if (!r && yol) { try { const g = await app.getFileIcon(yol, { size: 'large' }); if (!g.isEmpty()) r = g.toDataURL(); } catch {} }
      if (r) { simgeler.set(id, r); dockYaz(); }
    })(); return '';
  }
  const kimlikle = (yol, paket) => paket || String(yol).toLowerCase();
  function dockYaz(zorla) {
    if (!P.dock) return; const m = new Map();
    for (const s of A.sabit || []) m.set(kimlikle(s.yol, s.paket), { id: kimlikle(s.yol, s.paket), ad: s.ad, yol: s.yol, paket: s.paket || '', sabit: true, p: [] });
    for (const w of S.pencere.l) { if (w.s && w.b !== 'NOVA Ada') continue; const id = kimlikle(w.y, w.p); if (!m.has(id)) m.set(id, { id, ad: w.a, yol: w.y, paket: w.p, sabit: false, p: [] }); m.get(id).p.push({ h: w.h, b: w.b, k: w.k, on: w.h === S.pencere.on }); }
    const l = [...m.values()].map(x => ({ ...x, simge: simge(x.id, x.yol, x.paket) })), j = JSON.stringify(l); if (!zorla && j === sonDock) return; sonDock = j; yolla('dock', 'liste', l);
  }
  const bul = id => { const s = (A.sabit || []).find(x => kimlikle(x.yol, x.paket) === id), w = S.pencere.l.find(x => kimlikle(x.y, x.p) === id); if (s) return s; if (w) return { ad: w.a, yol: w.y, paket: w.p }; throw Error('Program bulunamadı'); };
  async function baslat(s) {
    if (s.paket) { spawn('explorer.exe', ['shell:AppsFolder\\' + s.paket], { detached: true, stdio: 'ignore' }).on('error', () => {}).unref(); return; }
    const h = await shell.openPath(s.kisayol && fs.existsSync(s.kisayol) ? s.kisayol : s.yol); if (h) throw Error(`${s.ad} açılamadı. Kaldırılmış olabilir.`);
  }
  function kisayolOku(y) { const ad = path.basename(y, path.extname(y)); if (!WIN || path.extname(y).toLowerCase() !== '.lnk') return { ad, yol: y }; let h = ''; try { h = shell.readShortcutLink(y).target; } catch {} if (!h && /explorer|gezgin/i.test(ad)) return { ad: 'Dosya Gezgini', yol: path.join(process.env.SystemRoot || 'C:\\Windows', 'explorer.exe') }; return h && /\.exe$/i.test(h) && fs.existsSync(h) ? { ad, yol: h, kisayol: y } : null; }
  async function gorevCubugundan() { // görev çubuğuna sabitlenmiş programlar
    const l = [], k = path.join(app.getPath('appData'), 'Microsoft', 'Internet Explorer', 'Quick Launch', 'User Pinned', 'TaskBar');
    try { for (const d of await fsp.readdir(k)) if (/\.lnk$/i.test(d)) { const s = kisayolOku(path.join(k, d)); if (s && !l.some(x => x.yol.toLowerCase() === s.yol.toLowerCase())) l.push(s); } } catch {}
    if (WIN && !l.length) l.push({ ad: 'Dosya Gezgini', yol: path.join(process.env.SystemRoot || 'C:\\Windows', 'explorer.exe') }); return l;
  }
  if (!A.sabit) A.sabit = await gorevCubugundan();

  // ---- ayarlar
  const acilisYap = () => { if (WIN && app.isPackaged) app.setLoginItemSettings({ openAtLogin: A.otomatik, path: process.execPath, args: ['--gizli'] }); };
  async function ayarYaz(y) {
    const e = { ...A };
    for (const k in y) { if (!(k in VARSAYILAN) || k === 'sabit') continue; const v = y[k]; if (SECENEK[k] ? !SECENEK[k].includes(v) : k === 'renk' ? !/^#[0-9a-f]{6}$/i.test(v) : typeof v !== 'boolean') throw Error('Geçersiz ayar: ' + k); A[k] = v; }
    await o.yaz('ayar', A); if (e.otomatik !== A.otomatik) acilisYap(); if (e.oyun !== A.oyun) komut('oyun', A.oyun ? 1 : 0);
    if (!A.dock) A.cubuk = false; if (e.cubuk !== A.cubuk) komut('cubuk', A.cubuk ? 1 : 0); // dock yokken görev çubuğu hep görünür
    await kur(); herkese('ayar', A); menu(); return A;
  }
  const sabitYaz = async () => { await o.yaz('ayar', A); dockYaz(true); herkese('ayar', A); };

  // ---- hatırlatma
  const hatirlat = async () => { const t = Date.now(); let d = false; for (const e of takvim) if (!e.bitti && e.saat && t >= e.t) { e.bitti = true; d = true; if (t - e.t < 36e5) belir('takvim', `${e.saat}  ${e.ad}`, 1); } if (d) await o.yaz('takvim', takvim); };
  const hz = setInterval(() => hatirlat().catch(e => console.warn(e.message)), 10000);

  // ---- yapay zekâ
  const anahtarYolu = path.join(app.getPath('userData'), 'gemini.bin');
  const anahtar = () => { try { return safeStorage.decryptString(fs.readFileSync(anahtarYolu)); } catch { return ''; } };
  async function sorYz(gecmis, ekran) {
    const a = anahtar(); if (!a) throw Error('Önce ayarlardan Gemini anahtarını ekle');
    const ic = gecmis.slice(-20).map(m => ({ role: m.ben ? 'user' : 'model', parts: [{ text: String(m.metin).slice(0, 12000) }] }));
    if (ekran) { const e = screen.getPrimaryDisplay(), g = (await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: Math.min(1600, e.size.width), height: 1000 } })); const k = g.find(x => x.display_id === String(e.id)) || g[0]; if (!k || k.thumbnail.isEmpty()) throw Error('Ekran görüntüsü alınamadı'); ic[ic.length - 1].parts.push({ inlineData: { mimeType: 'image/jpeg', data: k.thumbnail.toJPEG(80).toString('base64') } }); }
    let h = 'Yapay zekâ yanıt vermedi';
    for (const m of MODEL) {
      let r; try { r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': a }, signal: AbortSignal.timeout(60000), body: JSON.stringify({ systemInstruction: { parts: [{ text: 'Sen NOVA Ada içindeki yardımcısın. Kullanıcının dilinde, kısa ve açık yanıt ver. Biçimlendirme işareti kullanma.' }] }, contents: ic }) }); } catch { throw Error('İnternete ulaşılamadı'); }
      const j = await r.json().catch(() => ({})); if (r.ok) { const t = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('').trim(); if (t) return t; h = 'Bu soruya yanıt gelmedi. Başka türlü sor.'; continue; }
      if (r.status === 400 && /key/i.test(j.error?.message) || r.status === 401 || r.status === 403) throw Error('Gemini anahtarı geçersiz. Ayarlardan yenile.');
      h = r.status === 429 ? 'Gemini kullanım sınırı doldu. Biraz sonra yeniden dene.' : 'Gemini şu an yanıt vermiyor. Biraz sonra yeniden dene.'; if (r.status !== 404 && r.status !== 429 && r.status < 500) break;
    } throw Error(h);
  }

  // ---- tepsi
  let tepsi = null;
  const menu = () => tepsi?.setContextMenu(Menu.buildFromTemplate([{ label: 'NOVA Ada ayarları', click: o.goster }, { type: 'separator' }, { label: 'Çentik', type: 'checkbox', checked: A.ada, click: () => ayarYaz({ ada: !A.ada }) }, { label: 'Dock', type: 'checkbox', checked: A.dock, click: () => ayarYaz({ dock: !A.dock }) }, { type: 'separator' }, { label: 'Çık', click: o.cik }]));
  try { tepsi = new Tray(nativeImage.createFromPath(path.join(o.kok, 'icon.png')).resize({ width: 32, height: 32 })); tepsi.setToolTip('NOVA Ada'); tepsi.on('click', o.goster); menu(); } catch (e) { console.warn(e.message); }
  let soylendi = false; o.kapanirken = () => { if (!soylendi) { soylendi = true; belir('nova', 'NOVA Ada çalışmaya devam ediyor'); } return false; };
  app.on('before-quit', () => { kapaniyor = true; clearInterval(fare); clearInterval(hz); yar?.stdin.end(); for (const k of ['ada', 'dock']) P[k]?.destroy(); });
  app.on('will-quit', () => globalShortcut.unregisterAll());
  globalShortcut.register('Control+Alt+N', () => { P.ada?.focus(); yolla('ada', 'ackapa'); });
  yardimci(); setTimeout(() => kur().catch(e => console.error(e)), 50);

  const sayi = x => { x = Number(x); if (!Number.isSafeInteger(x)) throw Error('Geçersiz değer'); return x; };
  return {
    ayar: () => ({ ...A, ilk, windows: WIN, yardimci: !!yar }), ayarYaz, hepsi: () => ({ ...S, pencere: undefined }), tani: () => ({ uyarilar, pencere: S.pencere, tam: S.tam }),
    alan: (k, l) => { if (k in alan) alan[k] = l; }, ayarAc: () => o.goster(), cik: () => o.cik(),
    site: k => { if (!Object.hasOwn(SITE, k)) throw Error('Bilinmeyen adres'); return shell.openExternal(SITE[k]); },
    // dock
    dockListe: () => { dockYaz(true); }, tikla: async id => {
      const p = S.pencere.l.filter(w => kimlikle(w.y, w.p) === id && !(w.s && w.b !== 'NOVA Ada')); if (!p.length) return baslat(bul(id));
      const i = p.findIndex(w => w.h === S.pencere.on); if (p.length === 1) return komut(i === 0 && !p[0].k ? 'kucult' : 'one', p[0].h); komut('one', [...p].sort((a, b) => a.h - b.h)[(([...p].sort((a, b) => a.h - b.h).findIndex(w => w.h === S.pencere.on)) + 1) % p.length].h);
    },
    yeni: id => baslat(bul(id)), one: h => komut('one', sayi(h)), pencereKapat: h => komut('kapat', sayi(h)), kapatHepsi: id => { for (const w of S.pencere.l) if (kimlikle(w.y, w.p) === id) komut('kapat', w.h); }, baslatMenu: () => komut('baslat'),
    sabitle: async id => { if (!A.sabit.some(s => kimlikle(s.yol, s.paket) === id)) A.sabit.push({ ...bul(id) }); await sabitYaz(); }, birak: async id => { A.sabit = A.sabit.filter(s => kimlikle(s.yol, s.paket) !== id); await sabitYaz(); },
    sirala: async (id, once) => { const i = A.sabit.findIndex(s => kimlikle(s.yol, s.paket) === id); if (i < 0) return; const [s] = A.sabit.splice(i, 1), j = A.sabit.findIndex(x => kimlikle(x.yol, x.paket) === once); A.sabit.splice(j < 0 ? A.sabit.length : j, 0, s); await sabitYaz(); },
    ekle: async yollar => { let n = 0; for (const y of yollar) { const s = kisayolOku(y); if (s && /\.exe$/i.test(s.yol) && !A.sabit.some(x => x.yol.toLowerCase() === s.yol.toLowerCase())) { A.sabit.push(s); n++; } } if (!n) throw Error('Eklenecek yeni bir program bulunamadı'); await sabitYaz(); return n; }, yenidenAl: async () => { A.sabit = await gorevCubugundan(); await sabitYaz(); return A.sabit.length; },
    onizle: async l => { const k = await desktopCapturer.getSources({ types: ['window'], thumbnailSize: { width: 320, height: 200 } }), r = {}; for (const h of l) { const s = k.find(x => x.id.startsWith(`window:${h}:`)); if (s && !s.thumbnail.isEmpty()) r[h] = s.thumbnail.toDataURL(); } return r; },
    // kumanda
    ses: y => komut('ses', sayi(y)), sessiz: v => komut('sessiz', v ? 1 : 0), parlak: y => komut('parlak', sayi(y)), wifi: v => komut('wifi', v ? 1 : 0), bt: v => komut('bt', v ? 1 : 0), muzik: a => { if (['cal', 'ileri', 'geri'].includes(a)) komut('muzik', a); }, kilitle: () => komut('kilitle'), ekranAl: () => WIN && shell.openExternal('ms-screenclip:'),
    // raf: dosyalar yerinde kalır, yalnızca yolları tutulur
    rafListe: async () => { const l = []; for (const y of raf) { const v = fs.existsSync(y); let r = ''; if (v) try { r = (/\.(png|jpe?g|webp|bmp|gif)$/i.test(y) && WIN ? await nativeImage.createThumbnailFromPath(y, { width: 96, height: 96 }) : await app.getFileIcon(y, { size: 'large' })).toDataURL(); } catch {} if (v) l.push({ yol: y, ad: path.basename(y), simge: r }); } return l; },
    rafEkle: async l => { for (const y of l) if (typeof y === 'string' && path.isAbsolute(y) && fs.existsSync(y) && !raf.includes(y)) raf.unshift(y); raf = raf.slice(0, 40); await o.yaz('raf', raf); }, rafSil: async y => { raf = y ? raf.filter(x => x !== y) : []; await o.yaz('raf', raf); }, rafAc: async y => { if (!raf.includes(y)) throw Error('Dosya rafta yok'); const h = await shell.openPath(y); if (h) throw Error('Dosya açılamadı'); },
    rafTasi: async y => { if (!raf.includes(y) || !fs.existsSync(y)) return; let i = await app.getFileIcon(y).catch(() => null); if (!i || i.isEmpty()) i = nativeImage.createFromPath(path.join(o.kok, 'icon.png')).resize({ width: 48 }); P.ada?.webContents.startDrag({ file: y, icon: i }); },
    kopyala: m => clipboard.writeText(String(m)),
    notlar: () => notlar, notYaz: async l => { notlar = l; await o.yaz('notlar', l); }, takvim: () => takvim, takvimYaz: async l => { takvim = l.map(e => ({ id: String(e.id), gun: String(e.gun), saat: String(e.saat || ''), ad: String(e.ad).slice(0, 200), t: new Date(`${e.gun}T${e.saat || '00:00'}`).getTime(), bitti: !!e.bitti })); await o.yaz('takvim', takvim); },
    yzVar: () => !!anahtar(), yzAnahtar: async a => { a = String(a || '').trim(); if (!a) { await fsp.rm(anahtarYolu, { force: true }); herkese('yz', false); return; } if (!safeStorage.isEncryptionAvailable()) throw Error('Bu bilgisayarda anahtar güvenle saklanamıyor'); await fsp.writeFile(anahtarYolu, safeStorage.encryptString(a)); herkese('yz', true); }, yzSor: sorYz,
  };
};
