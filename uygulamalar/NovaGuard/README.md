# 🛡 NOVA Guard

**Dizüstü bilgisayar hırsızlık alarmı — Windows 10/11 ve macOS**
Yapımcı, tasarımcı ve geliştirici: **Samet Şahin**

Bilgisayarını kafede, kütüphanede ya da ofiste masada bırakırken korumayı başlat. Biri dokunursa siren çalar,
fotoğrafı çekilir ve istersen telefonuna bildirim gelir. Sireni yalnızca senin PIN'in susturur.

## Özellikler
| | |
|---|---|
| **7 tetikleyici** | Hareket (kamera), yakınlık (yüz algılama), güç kablosu, ekran kapağı, USB, klavye/fare, harici ekran |
| **Yalnızca PIN susturur** | PIN düz metin saklanmaz; tuzlu PBKDF2 özeti bilgisayarda tutulur |
| **Davetsiz misafir fotoğrafı** | Tetiklenince ve alarm anında kameradan fotoğraf: `Resimler/NOVA Guard` |
| **Telefon bildirimi** | ntfy ile fotoğraflı anlık bildirim, hesap gerekmez (isteğe bağlı) |
| **Koruma ekranı** | Tam ekran uyarı tabelası; yaklaşan kişi dokunmadan önce görür |
| **Uyarı aşaması** | Kısa geri sayım; süre bitmeden PIN girilirse siren hiç çalmaz |
| **Akıllı hareket algılama** | Sahne oturana kadar bekler; arkada yürüyen insanlar değil, bilgisayarın kendisinin oynaması algılanır |
| **Ek korumalar** | Alarmda ses sonuna kadar açılır, uyku engellenir, Alt+Tab/Cmd+Tab ve yanlış PIN tetikler |

## Hızlı deneme (kaynak koddan)
Python 3.10+ gerekir.
- **Windows:** `calistir_windows.bat` dosyasına çift tıkla
- **Mac:** Terminal'de `chmod +x calistir_mac.sh && ./calistir_mac.sh`

## Program dosyası oluşturma
- **Windows (.exe):** `derle_windows.bat` → `dist\NOVA Guard\NOVA Guard.exe`
  Kurulum dosyası için [Inno Setup](https://jrsoftware.org/isinfo.php) ile `installer.iss` derle → `NOVA-Guard-Setup.exe`
- **Mac (.app):** `./derle_mac.sh` → `dist/NOVA Guard.app`
- **İkisi birden, otomatik:** Projeyi GitHub'a yükle, `v1.0.0` etiketi ver (ya da Actions → "Derle" → Run).
  GitHub; Windows kurulum dosyasını ve Mac (Apple Silicon + Intel) DMG'lerini kendisi üretir.

> Not: Her işletim sisteminin dosyası kendi sisteminde derlenir (Windows exe'si Windows'ta, Mac uygulaması Mac'te).
> GitHub Actions bu yüzden en kolay yoldur.

## Kurulumdan sonra (3 adım)
1. **PIN belirle** (ilk açılışta sorulur)
2. **Kamera izni ver** (Mac: Sistem Ayarları → Gizlilik ve Güvenlik → Kamera)
3. **Kamera Ayarı** sayfasında bilgisayarı oynat ve yüzünü yaklaştır; iki çubuk da kırmızı çizgiyi geçmeli

Mac'te uygulama Apple tarafından onaylı (notarized) olmadığı için ilk açılışta
*Sistem Ayarları → Gizlilik ve Güvenlik → Yine de Aç* demen gerekir.

## Bilinen sınırlar
- **Mac'te kapak:** macOS kapak kapanınca harici ekran yoksa bilgisayarı uyutur. NOVA Guard kapağın kapandığını
  algılayıp alarmı başlatır, ancak sistem uykuya geçerse siren durabilir.
- **Windows'ta kapak:** Koruma açıkken "kapak kapanınca uyu" ayarı geçici olarak kapatılır, koruma bitince geri yüklenir.
- Ctrl+Alt+Del / zorla kapatma engellenemez. NOVA Guard caydırıcıdır, kesin garanti değildir.

## Proje yapısı
```
main.py                     giriş noktası
novaguard/app.py            tema, tek kopya kilidi
novaguard/main_window.py    kontrol paneli ve ayar sayfaları
novaguard/protection.py     tam ekran koruma / uyarı / alarm ekranı
novaguard/guard.py          alarm akışı (kurma → izleme → uyarı → siren)
novaguard/sensors.py        kamera + sistem tetikleyicileri
novaguard/platform_utils.py Windows/Mac'e özel işler, ntfy
novaguard/sounds.py         siren ve bip sesini üretir
novaguard/config.py         ayarlar ve PIN güvenliği
```
