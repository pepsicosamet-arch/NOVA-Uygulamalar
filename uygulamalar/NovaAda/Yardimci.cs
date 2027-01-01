// NOVA Ada'nın Windows yardımcısı. © 2027 Samet Şahin.
// stdin'den satır satır komut alır, stdout'a satır satır JSON yazar. stdin kapanınca her şeyi eski hâline getirip çıkar.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Imaging;
using System.Globalization;
using System.IO;
using System.Management;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using Windows.Devices.Radios;
using Windows.Media.Control;
using Windows.Storage.Streams;

static class Yardimci {
  [StructLayout(LayoutKind.Sequential)] struct RECT { public int l, t, r, b; }
  [StructLayout(LayoutKind.Sequential)] struct MONITORINFO { public int boy; public RECT ekran, is_; public uint bayrak; }
  [StructLayout(LayoutKind.Sequential)] struct GUC { public byte hat, pil, yuzde, r; public int kalan, tam; }
  [StructLayout(LayoutKind.Sequential)] struct BOYUT { public int x, y; }
  [StructLayout(LayoutKind.Sequential)] struct DIB { public int tur, en, boy, satir; public short duzlem, bit; public IntPtr veri; public int bsBoy, biEn, biBoy; public short p, c; public int s, sb, x, y, ku, ko; public int m1, m2, m3; public IntPtr bolum; public int ofset; }
  delegate bool Sayici(IntPtr h, IntPtr p);
  [DllImport("user32.dll")] static extern bool EnumWindows(Sayici f, IntPtr p);
  [DllImport("user32.dll")] static extern bool EnumChildWindows(IntPtr h, Sayici f, IntPtr p);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] static extern bool IsZoomed(IntPtr h);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr h, int i);
  [DllImport("user32.dll")] static extern IntPtr GetWindow(IntPtr h, int i);
  [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] static extern bool BringWindowToTop(IntPtr h);
  [DllImport("user32.dll")] static extern bool ShowWindowAsync(IntPtr h, int n);
  [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h, int n);
  [DllImport("user32.dll")] static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] static extern IntPtr MonitorFromWindow(IntPtr h, uint f);
  [DllImport("user32.dll")] static extern bool GetMonitorInfo(IntPtr m, ref MONITORINFO i);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr FindWindowEx(IntPtr u, IntPtr o, string s, string a);
  [DllImport("user32.dll")] static extern void keybd_event(byte k, byte s, uint f, IntPtr e);
  [DllImport("user32.dll")] static extern bool LockWorkStation();
  [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
  [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr h, int a, out int d, int n);
  [DllImport("kernel32.dll")] static extern bool GetSystemPowerStatus(out GUC g);
  [DllImport("kernel32.dll")] static extern IntPtr OpenProcess(uint a, bool m, uint pid);
  [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);
  [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern bool QueryFullProcessImageName(IntPtr h, int f, StringBuilder s, ref int n);
  [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern int GetApplicationUserModelId(IntPtr h, ref int n, StringBuilder s);
  [DllImport("gdi32.dll")] static extern int GetObject(IntPtr h, int n, out DIB d);
  [DllImport("gdi32.dll")] static extern bool DeleteObject(IntPtr h);
  [DllImport("shell32.dll", CharSet = CharSet.Unicode, PreserveSig = false)] static extern void SHCreateItemFromParsingName(string y, IntPtr b, ref Guid g, [MarshalAs(UnmanagedType.Interface)] out ISimge s);

  [ComImport, Guid("bcc18b79-ba16-442f-80c4-8a59c30c463b"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface ISimge { [PreserveSig] int GetImage(BOYUT b, int f, out IntPtr h); }
  [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class SesSayici { }
  [ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface ISesSayici { int Bos(); [PreserveSig] int GetDefaultAudioEndpoint(int yon, int rol, out ISesAygit a); }
  [ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface ISesAygit { [PreserveSig] int Activate(ref Guid g, int c, IntPtr p, [MarshalAs(UnmanagedType.IUnknown)] out object o); }
  [ComImport, Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface ISes {
    int B1(); int B2(); int B3(); int B4();
    [PreserveSig] int SetMasterVolumeLevelScalar(float v, ref Guid g);
    int B5();
    [PreserveSig] int GetMasterVolumeLevelScalar(out float v);
    int B6(); int B7(); int B8(); int B9();
    [PreserveSig] int SetMute([MarshalAs(UnmanagedType.Bool)] bool s, ref Guid g);
    [PreserveSig] int GetMute([MarshalAs(UnmanagedType.Bool)] out bool s);
  }

  static readonly JavaScriptSerializer J = new JavaScriptSerializer { MaxJsonLength = 20000000 };
  static StreamWriter cikis; static readonly object kilit = new object();
  static readonly Dictionary<string, string> son = new Dictionary<string, string>();
  static volatile bool cubukGizli, oyunModu, bitti; static uint sahip;
  static Process oyun; static ProcessPriorityClass eskiOncelik;
  static readonly Dictionary<string, string> adlar = new Dictionary<string, string>();
  static Dictionary<string, object> S(params object[] a) { var d = new Dictionary<string, object>(); for (int i = 0; i < a.Length; i += 2) d[(string)a[i]] = a[i + 1]; return d; }
  static void Yaz(string tur, object o, bool hep) {
    string m = J.Serialize(S("t", tur, "d", o));
    lock (kilit) { string e; if (!hep && son.TryGetValue(tur, out e) && e == m) return; son[tur] = m; try { cikis.WriteLine(m); cikis.Flush(); } catch { } }
  }
  static void Uyar(string n, Exception e) { Yaz("uyari", n + ": " + e.GetType().Name + " " + e.Message, false); }

  // ---- pencereler
  static string Sinif(IntPtr h) { var s = new StringBuilder(128); GetClassName(h, s, 128); return s.ToString(); }
  static string Yol(uint pid, out string paket) {
    paket = ""; IntPtr p = OpenProcess(0x1000, false, pid); if (p == IntPtr.Zero) return "";
    try {
      var s = new StringBuilder(1024); int n = 1024; string y = QueryFullProcessImageName(p, 0, s, ref n) ? s.ToString() : "";
      var k = new StringBuilder(256); int m = 256; if (GetApplicationUserModelId(p, ref m, k) == 0) paket = k.ToString();
      return y;
    } finally { CloseHandle(p); }
  }
  static string Ad(string yol) {
    string a; if (adlar.TryGetValue(yol, out a)) return a;
    try { a = FileVersionInfo.GetVersionInfo(yol).FileDescription; } catch { }
    if (string.IsNullOrWhiteSpace(a)) a = Path.GetFileNameWithoutExtension(yol);
    return adlar[yol] = a.Trim();
  }
  static List<object> Pencereler() {
    var l = new List<object>();
    EnumWindows((h, _) => {
      if (!IsWindowVisible(h)) return true;
      int ek = GetWindowLong(h, -20), gizli; if ((ek & 0x80) != 0) return true;
      if (GetWindow(h, 4) != IntPtr.Zero && (ek & 0x40000) == 0) return true;
      if (DwmGetWindowAttribute(h, 14, out gizli, 4) == 0 && gizli != 0) return true;
      var b = new StringBuilder(512); if (GetWindowText(h, b, 512) == 0) return true;
      string s = Sinif(h); if (s == "Progman" || s == "WorkerW") return true;
      uint pid; GetWindowThreadProcessId(h, out pid);
      if (s == "ApplicationFrameWindow") { // mağaza uygulaması: asıl program alt penceredir
        uint ic = 0; EnumChildWindows(h, (c, __) => { uint q; GetWindowThreadProcessId(c, out q); if (q != pid) { ic = q; return false; } return true; }, IntPtr.Zero);
        if (ic == 0) return true; pid = ic;
      }
      string paket, y = Yol(pid, out paket); if (y == "") return true;
      l.Add(S("h", h.ToInt64(), "b", b.ToString(), "y", y, "p", paket, "a", paket != "" ? b.ToString() : Ad(y), "k", IsIconic(h), "s", pid == sahip));
      return true;
    }, IntPtr.Zero);
    return l;
  }
  static bool TamEkran(IntPtr h, out uint pid) {
    pid = 0; if (h == IntPtr.Zero || IsZoomed(h)) return false; string s = Sinif(h); if (s == "Progman" || s == "WorkerW" || s == "Shell_TrayWnd" || s.StartsWith("Windows.UI.Core") || s == "XamlExplorerHostIslandWindow") return false;
    GetWindowThreadProcessId(h, out pid); if (pid == sahip) return false;
    var m = new MONITORINFO { boy = Marshal.SizeOf(typeof(MONITORINFO)) }; RECT r;
    return GetMonitorInfo(MonitorFromWindow(h, 2), ref m) && (m.bayrak & 1) != 0 && GetWindowRect(h, out r) && r.l <= m.ekran.l && r.t <= m.ekran.t && r.r >= m.ekran.r && r.b >= m.ekran.b;
  }
  static void OneAl(IntPtr h) {
    if (IsIconic(h)) ShowWindowAsync(h, 9);
    keybd_event(0x12, 0, 0, IntPtr.Zero); keybd_event(0x12, 0, 2, IntPtr.Zero); // Windows öne almaya ancak son girişi yapan programdan izin verir
    SetForegroundWindow(h); BringWindowToTop(h);
  }
  static void Cubuk(bool gizle) {
    foreach (string s in new[] { "Shell_TrayWnd", "Shell_SecondaryTrayWnd" })
      for (IntPtr h = FindWindowEx(IntPtr.Zero, IntPtr.Zero, s, null); h != IntPtr.Zero; h = FindWindowEx(IntPtr.Zero, h, s, null))
        if (IsWindowVisible(h) == gizle) ShowWindow(h, gizle ? 0 : 8);
  }
  static void OyunBirak() { if (oyun == null) return; try { if (!oyun.HasExited) oyun.PriorityClass = eskiOncelik; } catch { } oyun = null; }
  static void OyunBak(bool tam, uint pid) {
    if (!oyunModu || !tam) { OyunBirak(); return; }
    if (oyun != null && oyun.Id == (int)pid) return;
    OyunBirak();
    try { var p = Process.GetProcessById((int)pid); eskiOncelik = p.PriorityClass; if (eskiOncelik == ProcessPriorityClass.Normal) { p.PriorityClass = ProcessPriorityClass.AboveNormal; oyun = p; } } catch { }
  }

  // ---- ses, parlaklık, simge
  static ISes Ses() {
    ISesAygit a; if (((ISesSayici)new SesSayici()).GetDefaultAudioEndpoint(0, 1, out a) != 0 || a == null) return null;
    Guid g = typeof(ISes).GUID; object o; return a.Activate(ref g, 23, IntPtr.Zero, out o) == 0 ? (ISes)o : null;
  }
  static int Parlak() {
    try { using (var a = new ManagementObjectSearcher("root\\wmi", "SELECT CurrentBrightness FROM WmiMonitorBrightness WHERE Active=TRUE")) foreach (ManagementObject o in a.Get()) return Convert.ToInt32(o["CurrentBrightness"]); } catch { }
    return -1;
  }
  static void ParlakYap(int y) {
    try { using (var a = new ManagementObjectSearcher("root\\wmi", "SELECT * FROM WmiMonitorBrightnessMethods WHERE Active=TRUE")) foreach (ManagementObject o in a.Get()) o.InvokeMethod("WmiSetBrightness", new object[] { (uint)1, (byte)y }); } catch (Exception e) { Uyar("parlaklik", e); }
  }
  static string Simge(string paket) { // mağaza uygulamasının kendi simgesi
    Guid g = typeof(ISimge).GUID; ISimge s; SHCreateItemFromParsingName("shell:AppsFolder\\" + paket, IntPtr.Zero, ref g, out s);
    IntPtr h; if (s.GetImage(new BOYUT { x = 96, y = 96 }, 4, out h) != 0) return "";
    try {
      DIB d; if (GetObject(h, Marshal.SizeOf(typeof(DIB)), out d) == 0 || d.veri == IntPtr.Zero || d.bit != 32) return "";
      using (var k = new Bitmap(d.en, d.boy, d.satir, PixelFormat.Format32bppPArgb, d.veri)) using (var b = new Bitmap(k)) using (var m = new MemoryStream()) {
        if (d.biBoy > 0) b.RotateFlip(RotateFlipType.RotateNoneFlipY);
        b.Save(m, ImageFormat.Png); return "data:image/png;base64," + Convert.ToBase64String(m.ToArray());
      }
    } finally { DeleteObject(h); }
  }

  // ---- döngüler
  static void DurumDongu() {
    int n = 0, parlak = -1;
    while (!bitti) {
      try {
        IntPtr on = GetForegroundWindow(); uint pid; bool tam = TamEkran(on, out pid);
        Yaz("pencere", S("l", Pencereler(), "on", on.ToInt64()), false); Yaz("tam", tam, false); OyunBak(tam, pid); if (cubukGizli) Cubuk(true);
      } catch (Exception e) { Uyar("pencere", e); }
      try {
        float v = 0; bool s = false; ISes a = Ses(); if (a != null) { a.GetMasterVolumeLevelScalar(out v); a.GetMute(out s); }
        if (n++ % 8 == 0) parlak = Parlak();
        GUC g; bool pil = GetSystemPowerStatus(out g) && (g.pil & 128) == 0 && g.yuzde <= 100;
        Yaz("durum", S("ses", a == null ? -1 : (int)Math.Round(v * 100), "sessiz", s, "parlak", parlak, "pil", pil ? g.yuzde : -1, "sarj", g.hat == 1), false);
      } catch (Exception e) { Uyar("durum", e); }
      Thread.Sleep(600);
    }
  }
  static GlobalSystemMediaTransportControlsSessionManager medya;
  static async Task MuzikDongu() {
    string kapakAd = null, kapak = "";
    while (!bitti) {
      try {
        if (medya == null) medya = await GlobalSystemMediaTransportControlsSessionManager.RequestAsync();
        var o = medya.GetCurrentSession();
        if (o == null) Yaz("muzik", null, false);
        else {
          var b = await o.TryGetMediaPropertiesAsync(); var z = o.GetTimelineProperties(); var d = o.GetPlaybackInfo();
          bool cal = d.PlaybackStatus == GlobalSystemMediaTransportControlsSessionPlaybackStatus.Playing; string ad = b.Title + "|" + b.Artist;
          if (ad != kapakAd || kapak == "") {
            kapak = ""; kapakAd = ad;
            try { if (b.Thumbnail != null) using (var k = await b.Thumbnail.OpenReadAsync()) using (var g = k.AsStreamForRead()) using (var m = new MemoryStream()) { await g.CopyToAsync(m); if (m.Length > 0 && m.Length < 3000000) kapak = "data:" + (k.ContentType.StartsWith("image/") ? k.ContentType.Split(';')[0] : "image/png") + ";base64," + Convert.ToBase64String(m.ToArray()); } } catch { }
          }
          double yer = z.Position.TotalSeconds; if (cal && z.LastUpdatedTime.Year > 2000) yer += (DateTimeOffset.Now - z.LastUpdatedTime).TotalSeconds;
          Yaz("muzik", S("ad", b.Title, "kim", b.Artist, "cal", cal, "sure", (int)z.EndTime.TotalSeconds, "yer", cal ? (int)(yer / 5) * 5 : (int)yer, "kapak", kapak), false);
        }
      } catch (Exception e) { medya = null; Uyar("muzik", e); }
      await Task.Delay(1000);
    }
  }
  static async Task<string> Radyo(RadioKind t, bool? ac) {
    string d = "yok";
    foreach (var r in await Radio.GetRadiosAsync()) if (r.Kind == t) { if (ac.HasValue) await r.SetStateAsync(ac.Value ? RadioState.On : RadioState.Off); d = r.State == RadioState.On ? "acik" : "kapali"; }
    return d;
  }
  static async Task RadyoYaz() { Yaz("radyo", S("wifi", await Radyo(RadioKind.WiFi, null), "bt", await Radyo(RadioKind.Bluetooth, null)), false); }
  static async Task RadyoDongu() {
    try { await Radio.RequestAccessAsync(); } catch (Exception e) { Uyar("radyo", e); }
    while (!bitti) { try { await RadyoYaz(); } catch (Exception e) { Uyar("radyo", e); } await Task.Delay(4000); }
  }
  static async Task Komut(string k, string a) {
    Guid bos = Guid.Empty; IntPtr h;
    switch (k) {
      case "one": h = new IntPtr(long.Parse(a)); OneAl(h); break;
      case "kucult": ShowWindowAsync(new IntPtr(long.Parse(a)), 6); break;
      case "kapat": PostMessage(new IntPtr(long.Parse(a)), 0x10, IntPtr.Zero, IntPtr.Zero); break;
      case "baslat": keybd_event(0x5B, 0, 0, IntPtr.Zero); keybd_event(0x5B, 0, 2, IntPtr.Zero); break;
      case "kilitle": LockWorkStation(); break;
      case "ses": { var s = Ses(); if (s != null) { s.SetMasterVolumeLevelScalar(Math.Max(0, Math.Min(100, int.Parse(a))) / 100f, ref bos); s.SetMute(false, ref bos); } break; }
      case "sessiz": { var s = Ses(); if (s != null) s.SetMute(a == "1", ref bos); break; }
      case "parlak": ParlakYap(Math.Max(5, Math.Min(100, int.Parse(a)))); break;
      case "cubuk": cubukGizli = a == "1"; Cubuk(cubukGizli); break;
      case "oyun": oyunModu = a == "1"; break;
      case "wifi": await Radyo(RadioKind.WiFi, a == "1"); await RadyoYaz(); break;
      case "bt": await Radyo(RadioKind.Bluetooth, a == "1"); await RadyoYaz(); break;
      case "simge": Yaz("simge", S("p", a, "r", Simge(a)), true); break;
      case "muzik": {
        var o = medya == null ? null : medya.GetCurrentSession(); if (o == null) break;
        if (a == "cal") await o.TryTogglePlayPauseAsync(); else if (a == "ileri") await o.TrySkipNextAsync(); else if (a == "geri") await o.TrySkipPreviousAsync(); break;
      }
    }
  }
  [MTAThread] static void Main(string[] a) {
    CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture; SetProcessDPIAware(); if (a.Length > 0) uint.TryParse(a[0], out sahip);
    cikis = new StreamWriter(Console.OpenStandardOutput(), new UTF8Encoding(false)); var giris = new StreamReader(Console.OpenStandardInput(), new UTF8Encoding(false));
    new Thread(DurumDongu) { IsBackground = true }.Start(); Task.Run((Func<Task>)MuzikDongu); Task.Run((Func<Task>)RadyoDongu);
    string s;
    while ((s = giris.ReadLine()) != null) {
      int i = s.IndexOf(' '); string k = i < 0 ? s : s.Substring(0, i), v = i < 0 ? "" : s.Substring(i + 1);
      Task.Run(async () => { Exception h = null; try { await Komut(k, v); } catch (Exception e) { h = e; } if (h != null) Uyar(k, h); });
    }
    bitti = true; if (cubukGizli) { cubukGizli = false; Thread.Sleep(50); Cubuk(false); } OyunBirak();
  }
}
