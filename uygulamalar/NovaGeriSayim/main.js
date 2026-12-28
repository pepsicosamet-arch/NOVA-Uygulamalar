const { app, BrowserWindow, ipcMain, shell, screen } = require("electron");
const path = require("path");
const fs = require("fs");
const { execFile, execFileSync } = require("child_process");

/* ---------- Mod tespiti ----------
   Windows ekran koruyucu argümanları: /s (çalıştır), /c (ayarlar), /p <hwnd> (önizleme)
   Kendi argümanımız: --lock (geri sayımlı kilit modu) */
const args = process.argv.slice(1).map(a => a.toLowerCase());
const has = p => args.some(a => a === p || a.startsWith(p + ":") || a.startsWith(p + " "));
let MODE = "normal";
if (has("/p")) MODE = "preview";
else if (has("/s")) MODE = "saver";
else if (has("/c")) MODE = "config";
else if (args.includes("--lock")) MODE = "lock";
else if (process.execPath.toLowerCase().endsWith(".scr")) MODE = "config"; // .scr çift tıklanınca

if (MODE === "preview") { app.quit(); process.exit(0); }

/* ---------- Ayarlar dosyası (birden çok örnek aynı anda okuyabilsin) ---------- */
const SET_FILE = () => path.join(app.getPath("userData"), "ayarlar.json");
ipcMain.on("get-settings", e => { try { e.returnValue = JSON.parse(fs.readFileSync(SET_FILE(), "utf8")); } catch { e.returnValue = null; } });
ipcMain.on("set-settings", (_e, s) => { try { fs.writeFileSync(SET_FILE(), JSON.stringify(s, null, 2)); } catch {} });
ipcMain.on("get-mode", e => { e.returnValue = MODE; });

let win, saverWins = [], exiting = false;

function createNormal() {
  win = new BrowserWindow({
    width: 1100, height: 680, minWidth: 620, minHeight: 420,
    frame: false, backgroundColor: "#000000", title: "NOVA Geri Sayım",
    icon: path.join(__dirname, "icon.png"),
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true }
  });
  win.setMenu(null);
  win.loadFile("index.html", { query: { mode: MODE === "config" ? "config" : "normal" } });
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: "deny" }; });
}

/* Ekran koruyucu / kilit modu: tüm monitörlerde tam ekran */
function createSaver() {
  for (const d of screen.getAllDisplays()) {
    const w = new BrowserWindow({
      x: d.bounds.x, y: d.bounds.y, width: d.bounds.width, height: d.bounds.height,
      frame: false, fullscreen: true, kiosk: true, skipTaskbar: true, backgroundColor: "#000000",
      alwaysOnTop: true, show: false,
      webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true }
    });
    w.setAlwaysOnTop(true, "screen-saver");
    w.setMenu(null);
    w.loadFile("index.html", { query: { mode: MODE } });
    w.once("ready-to-show", () => { w.show(); w.setBounds(d.bounds); });
    saverWins.push(w);
  }
  saverWins[0]?.focus();
  if (MODE === "lock") {
    // Pencere odağı kaybedilirse (Win tuşu, Alt+Tab vb.) hemen kilitle
    app.on("browser-window-blur", () => setTimeout(() => {
      if (!saverWins.some(w => !w.isDestroyed() && w.isFocused())) endSaver();
    }, 250));
  }
}

function lockWorkstation() {
  try { execFileSync("rundll32.exe", ["user32.dll,LockWorkStation"]); } catch {}
}
function endSaver() {
  if (exiting) return; exiting = true;
  if (MODE === "lock") lockWorkstation();
  setTimeout(() => app.quit(), 150);
}
ipcMain.on("saver-exit", endSaver);

/* ---------- Pencere kontrolleri ---------- */
ipcMain.on("min", () => win?.minimize());
ipcMain.on("close", () => win?.close());
ipcMain.on("full", () => win?.setFullScreen(!win.isFullScreen()));
ipcMain.on("open", (_e, url) => { if (/^https?:\/\//.test(url)) shell.openExternal(url); });
ipcMain.handle("top", () => { win.setAlwaysOnTop(!win.isAlwaysOnTop()); return win.isAlwaysOnTop(); });

/* ---------- Kilit ekranı kurulumu (Windows, yönetici izni gerekmez) ---------- */
const run = (cmd, a) => new Promise(res => execFile(cmd, a, { windowsHide: true }, (err, out) => res({ err, out: String(out || "") })));
const reg = (name, type, data) => run("reg", ["add", "HKCU\\Control Panel\\Desktop", "/v", name, "/t", type, "/d", String(data), "/f"]);

async function shortPath(p) {
  const r = await run("cmd", ["/d", "/c", `for %I in ("${p}") do @echo %~sI`]);
  const s = r.out.trim().split(/\r?\n/).pop();
  return s && fs.existsSync(s) ? s : p;
}

ipcMain.handle("install-saver", async (_e, opts = {}) => {
  if (process.platform !== "win32") return { ok: false, msg: "Bu özellik yalnızca Windows'ta çalışır." };
  const exe = process.execPath;
  const dir = path.dirname(exe);
  const scr = path.join(dir, path.basename(exe).replace(/\.(exe|scr)$/i, "") + ".scr");
  try {
    if (!exe.toLowerCase().endsWith(".scr")) {
      if (fs.existsSync(scr)) fs.unlinkSync(scr);
      try { fs.linkSync(exe, scr); } catch { fs.copyFileSync(exe, scr); }
    }
  } catch (e) { return { ok: false, msg: "Ekran koruyucu dosyası oluşturulamadı: " + e.message }; }

  const minutes = Math.max(1, Math.min(60, +opts.minutes || 1));
  await reg("SCRNSAVE.EXE", "REG_SZ", await shortPath(scr));
  await reg("ScreenSaveActive", "REG_SZ", 1);
  await reg("ScreenSaveTimeOut", "REG_SZ", minutes * 60);
  await reg("ScreenSaverIsSecure", "REG_SZ", 1); // ekran koruyucudan çıkınca parola sor

  // Kilit ekranında monitör 1 dk sonra kapanmasın (Console lock display off timeout)
  const lockSec = Math.max(60, (+opts.screenOffMin || 30) * 60);
  await run("powercfg", ["-attributes", "SUB_VIDEO", "8ec4b3a5-6868-48c2-be75-4f3044be88a7", "-ATTRIB_HIDE"]);
  await run("powercfg", ["/setacvalueindex", "SCHEME_CURRENT", "SUB_VIDEO", "VIDEOCONLOCK", String(lockSec)]);
  await run("powercfg", ["/setdcvalueindex", "SCHEME_CURRENT", "SUB_VIDEO", "VIDEOCONLOCK", String(lockSec)]);
  await run("powercfg", ["/setactive", "SCHEME_CURRENT"]);

  // Masaüstüne "NOVA Kilitle" kısayolu (Ctrl+Alt+K)
  const desk = app.getPath("desktop");
  const lnk = path.join(desk, "NOVA Kilitle.lnk");
  const ps = `$s=(New-Object -ComObject WScript.Shell).CreateShortcut('${lnk.replace(/'/g, "''")}');` +
    `$s.TargetPath='${exe.replace(/'/g, "''")}';$s.Arguments='--lock';$s.WorkingDirectory='${dir.replace(/'/g, "''")}';` +
    `$s.Hotkey='CTRL+ALT+K';$s.Description='Geri sayımla kilitle';$s.Save()`;
  await run("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", ps]);

  return { ok: true, msg: `Kuruldu. Bilgisayar ${minutes} dk boşta kalınca veya kilitliyken geri sayım açılacak. Masaüstüne "NOVA Kilitle" kısayolu eklendi (Ctrl+Alt+K).` };
});

/* Launcher güncellemesi klasörü yeniler ve .scr dosyası gider; ekran koruyucu bu klasöre kuruluysa geri koy */
async function repairSaver() {
  const exe = process.execPath, scr = exe.replace(/\.exe$/i, ".scr");
  if (process.platform !== "win32" || scr === exe || fs.existsSync(scr)) return;
  const r = await run("reg", ["query", "HKCU\\Control Panel\\Desktop", "/v", "SCRNSAVE.EXE"]);
  const old = (r.out.match(/REG_SZ\s+(.+)/) || [])[1]?.trim();
  if (!old || !/^NOVA-G.*\.scr$/i.test(path.basename(old)) || fs.existsSync(old)) return;
  try { fs.linkSync(exe, scr); } catch { try { fs.copyFileSync(exe, scr); } catch { return; } }
  await reg("SCRNSAVE.EXE", "REG_SZ", await shortPath(scr));
}

ipcMain.handle("uninstall-saver", async () => {
  if (process.platform !== "win32") return { ok: false, msg: "Yalnızca Windows." };
  await run("reg", ["delete", "HKCU\\Control Panel\\Desktop", "/v", "SCRNSAVE.EXE", "/f"]);
  await reg("ScreenSaveActive", "REG_SZ", 0);
  try { fs.unlinkSync(path.join(app.getPath("desktop"), "NOVA Kilitle.lnk")); } catch {}
  return { ok: true, msg: "Ekran koruyucu kaldırıldı." };
});

ipcMain.handle("lock-now", () => {
  execFile(process.execPath, ["--lock"], { detached: true, stdio: "ignore" }).unref();
  setTimeout(() => win?.minimize(), 200);
  return true;
});
ipcMain.handle("test-saver", () => {
  execFile(process.execPath, ["/s"], { detached: true, stdio: "ignore" }).unref();
  return true;
});

app.whenReady().then(() => (MODE === "saver" || MODE === "lock") ? createSaver() : (createNormal(), repairSaver()));
app.on("window-all-closed", () => app.quit());
