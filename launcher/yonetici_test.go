package main

import (
	"archive/zip"
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"testing"
	"time"
)

func arsiv(t *testing.T, m map[string]string) []byte {
	var b bytes.Buffer
	z := zip.NewWriter(&b)
	for k, v := range m {
		w, err := z.Create(k)
		if err != nil {
			t.Fatal(err)
		}
		_, _ = w.Write([]byte(v))
	}
	_ = z.Close()
	return b.Bytes()
}

func bekle(t *testing.T, y *yonetici, id string) string {
	for range 200 {
		y.mu.Lock()
		j := y.isler[id]
		var h string
		b := j == nil || j.Bitti
		if j != nil {
			h = j.Hata
		}
		y.mu.Unlock()
		if b {
			return h
		}
		time.Sleep(10 * time.Millisecond)
	}
	t.Fatal("bitmedi")
	return ""
}

func TestKurGuncelleKaldir(t *testing.T) {
	var veri []byte
	s := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) { _, _ = w.Write(veri) }))
	defer s.Close()
	y := yeniYonetici(t.TempDir())
	y.izin = func(*url.URL) bool { return true }
	koy := func(surum string, z []byte) {
		veri = z
		h := sha256.Sum256(z)
		y.kat.Uygulamalar = []Uygulama{{ID: "a", Ad: "NOVA A", Exe: "a.exe", Surum: surum, URL: s.URL, SHA256: hex.EncodeToString(h[:])}}
		if err := y.kur("a"); err != nil {
			t.Fatal(err)
		}
	}
	koy("1", arsiv(t, map[string]string{"a-1/a.exe": "bir", "a-1/README.md": "x"}))
	if h := bekle(t, y, "a"); h != "" || y.kurulu("a") != "1" {
		t.Fatal(h, y.kurulu("a"))
	}
	ayar := filepath.Join(y.yer("a"), "AData", "ayar.txt")
	_ = os.MkdirAll(filepath.Dir(ayar), 0o755)
	_ = os.WriteFile(ayar, []byte("benim"), 0o644)
	koy("2", arsiv(t, map[string]string{"a.exe": "iki"})) // sarmalayan klasör yok
	if h := bekle(t, y, "a"); h != "" || y.kurulu("a") != "2" {
		t.Fatal(h)
	}
	if b, _ := os.ReadFile(ayar); string(b) != "benim" {
		t.Fatal("ayarlar güncellemede kayboldu")
	}
	// Bozuk dosya eski kurulumu bozmaz.
	y.kat.Uygulamalar[0].SHA256 = strings.Repeat("0", 64)
	_ = y.kur("a")
	if h := bekle(t, y, "a"); !strings.Contains(h, "doğrulanamadı") || y.kurulu("a") != "2" {
		t.Fatal(h)
	}
	if err := y.kaldir("a"); err != nil || y.kurulu("a") != "" {
		t.Fatal(err)
	}
	koy("3", arsiv(t, map[string]string{"a.exe": "x", "../kacak.txt": "x"}))
	if h := bekle(t, y, "a"); h == "" {
		t.Fatal("klasör dışına çıkan arşiv kabul edildi")
	}
}

func TestKatalogVeAdres(t *testing.T) {
	y := yeniYonetici(t.TempDir())
	if len(y.kat.Uygulamalar) != 19 || !gecerli(y.kat) {
		t.Fatal("gömülü katalog hatalı")
	}
	for a, w := range map[string]bool{"https://github.com/x": true, "https://objects.githubusercontent.com/x": true, "http://github.com/x": false, "https://github.com.kotu.example/x": false} {
		u, _ := url.Parse(a)
		if githubMu(u) != w {
			t.Fatal(a)
		}
	}
}

func TestWhatsapp(t *testing.T) {
	a, err := whatsappAdresi(" Merhaba & selam, 1+1? ğü\n#2 ")
	if err != nil {
		t.Fatal(err)
	}
	u, err := url.Parse(a)
	if err != nil || u.Host != "wa.me" || u.Path != "/905539205215" || u.Query().Get("text") != "Merhaba & selam, 1+1? ğü\n#2" {
		t.Fatal(a)
	}
	if _, err := whatsappAdresi("  "); err == nil {
		t.Fatal("boş mesaj kabul edildi")
	}
	if _, err := whatsappAdresi(strings.Repeat("ğ", 1001)); err == nil {
		t.Fatal("uzun mesaj kabul edildi")
	}
}

func TestKopanIndirmeSurer(t *testing.T) {
	z := arsiv(t, map[string]string{"a.exe": strings.Repeat("nova", 5000)})
	n := 0
	s := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if n++; n == 1 { // yarısında kopar
			w.Header().Set("Content-Length", strconv.Itoa(len(z)))
			_, _ = w.Write(z[:len(z)/2])
			return
		}
		http.ServeContent(w, r, "a.zip", time.Time{}, bytes.NewReader(z))
	}))
	defer s.Close()
	y := yeniYonetici(t.TempDir())
	y.izin = func(*url.URL) bool { return true }
	h := sha256.Sum256(z)
	y.kat.Uygulamalar = []Uygulama{{ID: "a", Ad: "A", Exe: "a.exe", Surum: "1", URL: s.URL, SHA256: hex.EncodeToString(h[:])}}
	_ = y.kur("a")
	time.Sleep(1300 * time.Millisecond)
	if e := bekle(t, y, "a"); e != "" || y.kurulu("a") != "1" || n != 2 {
		t.Fatal(e, n)
	}
}

func TestLauncherKendiniGunceller(t *testing.T) {
	yeni := []byte("yeni launcher")
	oz := sha256.Sum256(yeni)
	s := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { _, _ = w.Write(yeni) }))
	defer s.Close()
	y := yeniYonetici(t.TempDir())
	y.izin = func(*url.URL) bool { return true }
	ben := filepath.Join(t.TempDir(), "NOVA-Launcher.exe")
	oku := func() string { b, _ := os.ReadFile(ben); return string(b) }
	_ = os.WriteFile(ben, []byte("eski"), 0o755)
	if y.dosyaDegistir(ben, s.URL, strings.Repeat("0", 64), func() error { return nil }) == nil || oku() != "eski" {
		t.Fatal("yanlış özetli dosya kabul edildi")
	}
	if y.dosyaDegistir(ben, s.URL, hex.EncodeToString(oz[:]), func() error { return os.ErrPermission }) == nil || oku() != "eski" {
		t.Fatal("açılmayan sürümden geri dönülmedi")
	}
	if err := y.dosyaDegistir(ben, s.URL, hex.EncodeToString(oz[:]), func() error { return nil }); err != nil || oku() != string(yeni) {
		t.Fatal("güncellenmedi", err)
	}
	y.kat.LauncherURL, y.kat.LauncherSHA = s.URL, hex.EncodeToString(oz[:])
	for v, b := range map[string]string{"99.0.0": "99.0.0", surum: "", "0.9.9": ""} {
		if y.kat.Launcher = v; y.yeniLauncher() != b {
			t.Fatal("sürüm karşılaştırması hatalı", v)
		}
	}
}
