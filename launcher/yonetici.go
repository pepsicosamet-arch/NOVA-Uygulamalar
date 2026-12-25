package main

import (
	"archive/zip"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"
)

const katalogURL = "https://github.com/pepsicosamet-arch/NOVA-Uygulamalar/releases/latest/download/katalog.json"

type Uygulama struct {
	ID       string `json:"id"`
	Ad       string `json:"ad"`
	Tur      string `json:"tur"`
	Aciklama string `json:"aciklama"`
	Exe      string `json:"exe"`
	Surum    string `json:"surum"`
	Boyut    int64  `json:"boyut"`
	URL      string `json:"url"`
	SHA256   string `json:"sha256"`
}
type Katalog struct {
	Tarih       string     `json:"tarih"`
	Launcher    string     `json:"launcher"`
	LauncherURL string     `json:"launcherUrl"`
	LauncherSHA string     `json:"launcherSha256"`
	Uygulamalar []Uygulama `json:"uygulamalar"`
}
type is struct {
	Asama  string `json:"asama"` // indiriliyor, doğrulanıyor, kuruluyor
	Alinan int64  `json:"alinan"`
	Toplam int64  `json:"toplam"`
	Hata   string `json:"hata"`
	Bitti  bool   `json:"bitti"`
	vazgec context.CancelFunc
}
type yonetici struct {
	mu     sync.Mutex
	kok    string
	kat    Katalog
	cevrim string // katalog alınamadıysa neden
	isler  map[string]*is
	http   *http.Client
	izin   func(*url.URL) bool
	adres  string
}

func yeniYonetici(kok string) *yonetici {
	y := &yonetici{kok: kok, isler: map[string]*is{}, izin: githubMu, adres: katalogURL}
	y.http = &http.Client{CheckRedirect: func(r *http.Request, v []*http.Request) error {
		if len(v) > 8 || !y.izin(r.URL) {
			return errors.New("beklenmeyen indirme adresi")
		}
		return nil
	}}
	_ = json.Unmarshal(gomulu, &y.kat)
	if b, err := os.ReadFile(filepath.Join(kok, "katalog.json")); err == nil {
		var k Katalog
		if json.Unmarshal(b, &k) == nil && gecerli(k) && k.Tarih > y.kat.Tarih {
			y.kat = k
		}
	}
	return y
}

// Yalnızca GitHub'dan ve yalnızca https ile indirir.
func githubMu(u *url.URL) bool {
	h := u.Hostname()
	return u.Scheme == "https" && (h == "github.com" || strings.HasSuffix(h, ".githubusercontent.com"))
}

func gecerli(k Katalog) bool {
	if len(k.Uygulamalar) == 0 {
		return false
	}
	for _, u := range k.Uygulamalar {
		if !temizAd(u.ID) || !temizAd(u.Exe) || !temizAd(u.Ad) {
			return false
		}
	}
	return true
}

func (y *yonetici) yenile() error {
	err := func() error {
		ctx, c := context.WithTimeout(context.Background(), 20*time.Second)
		defer c()
		r, err := http.NewRequestWithContext(ctx, "GET", y.adres, nil)
		if err != nil {
			return err
		}
		res, err := y.http.Do(r)
		if err != nil {
			return errors.New("internete ulaşılamadı")
		}
		defer res.Body.Close()
		if res.StatusCode != 200 {
			return errors.New("yeni liste henüz yayınlanmamış")
		}
		b, err := io.ReadAll(io.LimitReader(res.Body, 1<<20))
		if err != nil {
			return err
		}
		var k Katalog
		if json.Unmarshal(b, &k) != nil || !gecerli(k) {
			return errors.New("uygulama listesi okunamadı")
		}
		y.mu.Lock()
		y.kat = k
		y.mu.Unlock()
		_ = os.MkdirAll(y.kok, 0o755)
		return os.WriteFile(filepath.Join(y.kok, "katalog.json"), b, 0o644)
	}()
	y.mu.Lock()
	defer y.mu.Unlock()
	y.cevrim = ""
	if err != nil {
		y.cevrim = err.Error()
	}
	return err
}

func (y *yonetici) bul(id string) (Uygulama, error) {
	y.mu.Lock()
	defer y.mu.Unlock()
	for _, u := range y.kat.Uygulamalar {
		if u.ID == id {
			return u, nil
		}
	}
	return Uygulama{}, errors.New("böyle bir uygulama yok")
}
func (y *yonetici) yer(id string) string { return filepath.Join(y.kok, "Uygulamalar", id) }
func (y *yonetici) kurulu(id string) string {
	b, err := os.ReadFile(filepath.Join(y.yer(id), "nova-surum.txt"))
	if err != nil {
		return ""
	}
	return strings.TrimSpace(string(b))
}

func (y *yonetici) durum() any {
	type satir struct {
		Uygulama
		Kurulu string `json:"kurulu"`
		Is     *is    `json:"is"`
	}
	y.mu.Lock()
	defer y.mu.Unlock()
	v := make([]satir, 0, len(y.kat.Uygulamalar))
	for _, u := range y.kat.Uygulamalar {
		s := satir{Uygulama: u, Kurulu: y.kurulu(u.ID)}
		if j := y.isler[u.ID]; j != nil {
			k := *j
			s.Is = &k
		}
		v = append(v, s)
	}
	return map[string]any{"surum": surum, "yeniLauncher": y.yeniLauncher(), "tarih": y.kat.Tarih, "uyari": y.cevrim, "uygulamalar": v}
}

func (y *yonetici) mesgul() bool {
	y.mu.Lock()
	defer y.mu.Unlock()
	for _, j := range y.isler {
		if !j.Bitti {
			return true
		}
	}
	return false
}
func (y *yonetici) iptal(id string) {
	y.mu.Lock()
	defer y.mu.Unlock()
	if j := y.isler[id]; j != nil && !j.Bitti {
		j.vazgec()
	}
}

func (y *yonetici) kur(id string) error {
	u, err := y.bul(id)
	if err != nil {
		return err
	}
	if u.URL == "" || len(u.SHA256) != 64 {
		return errors.New(u.Ad + " henüz indirilemiyor")
	}
	ctx, c := context.WithCancel(context.Background())
	j := &is{Asama: "indiriliyor", Toplam: u.Boyut, vazgec: c}
	y.mu.Lock()
	if e := y.isler[id]; e != nil && !e.Bitti {
		y.mu.Unlock()
		c()
		return errors.New("zaten indiriliyor")
	}
	y.isler[id] = j
	y.mu.Unlock()
	go func() {
		defer c()
		err := y.kurIsi(ctx, u, j)
		y.mu.Lock()
		defer y.mu.Unlock()
		j.Bitti = true
		if ctx.Err() != nil {
			j.Hata = "İptal edildi"
		} else if err != nil {
			j.Hata = err.Error()
		} else {
			delete(y.isler, id)
		}
	}()
	return nil
}

func (y *yonetici) asama(j *is, a string) { y.mu.Lock(); j.Asama = a; y.mu.Unlock() }

type sayac struct {
	y *yonetici
	j *is
}

func (s sayac) Write(p []byte) (int, error) {
	s.y.mu.Lock()
	s.j.Alinan += int64(len(p))
	s.y.mu.Unlock()
	return len(p), nil
}

// indir dosyayı çeker; bağlantı koparsa kaldığı yerden en çok 6 kez sürdürür.
func (y *yonetici) indir(ctx context.Context, adres string, f io.Writer, h io.Writer, j *is) error {
	var alinan int64
	var son error
	for deneme := range 6 {
		if deneme > 0 {
			select {
			case <-ctx.Done():
				return ctx.Err()
			case <-time.After(time.Duration(deneme) * time.Second):
			}
		}
		r, err := http.NewRequestWithContext(ctx, "GET", adres, nil)
		if err != nil {
			return err
		}
		if alinan > 0 {
			r.Header.Set("Range", fmt.Sprintf("bytes=%d-", alinan))
		}
		res, err := y.http.Do(r)
		if err != nil {
			son = err
			continue
		}
		beklenen := http.StatusOK
		if alinan > 0 {
			beklenen = http.StatusPartialContent
		}
		if res.StatusCode != beklenen {
			res.Body.Close()
			son = fmt.Errorf("sunucu yanıtı %d", res.StatusCode)
			if res.StatusCode == http.StatusNotFound {
				break
			}
			continue
		}
		if alinan == 0 && res.ContentLength > 0 {
			y.mu.Lock()
			j.Toplam = res.ContentLength
			y.mu.Unlock()
		}
		n, err := io.Copy(io.MultiWriter(f, h, sayac{y, j}), io.LimitReader(res.Body, 2<<30-alinan))
		res.Body.Close()
		alinan += n
		if err == nil {
			return nil
		}
		son = err
	}
	return fmt.Errorf("indirilemedi, internetini ya da virüs programını kontrol et (%w)", son)
}

func (y *yonetici) kurIsi(ctx context.Context, u Uygulama, j *is) error {
	adr, err := url.Parse(u.URL)
	if err != nil || !y.izin(adr) {
		return errors.New("indirme adresi güvenilir değil")
	}
	is := filepath.Join(y.kok, "gecici")
	if err := os.MkdirAll(is, 0o755); err != nil {
		return fmt.Errorf("klasör açılamadı: %w", err)
	}
	f, err := os.CreateTemp(is, u.ID+"-*.zip")
	if err != nil {
		return err
	}
	defer os.Remove(f.Name())
	defer f.Close()
	h := sha256.New()
	if err := y.indir(ctx, u.URL, f, h, j); err != nil {
		return err
	}
	y.asama(j, "doğrulanıyor")
	if !strings.EqualFold(hex.EncodeToString(h.Sum(nil)), u.SHA256) {
		return errors.New("dosya doğrulanamadı, kurulmadı. Yeniden dene")
	}
	y.asama(j, "kuruluyor")
	yeni, err := os.MkdirTemp(is, u.ID+"-yeni-")
	if err != nil {
		return err
	}
	defer os.RemoveAll(yeni)
	if err := ac(f.Name(), yeni); err != nil {
		return fmt.Errorf("arşiv açılamadı: %w", err)
	}
	kaynak, err := exeKlasoru(yeni, u.Exe)
	if err != nil {
		return err
	}
	if ctx.Err() != nil {
		return ctx.Err()
	}
	if err := os.WriteFile(filepath.Join(kaynak, "nova-surum.txt"), []byte(u.Surum+"\n"), 0o644); err != nil {
		return err
	}
	hedef := y.yer(u.ID)
	if err := os.MkdirAll(filepath.Dir(hedef), 0o755); err != nil {
		return err
	}
	if err := degistir(kaynak, hedef); err != nil {
		return err
	}
	_ = kisayol(filepath.Join(hedef, u.Exe), u.Ad, false)
	return nil
}

// degistir eski kurulumu yenisiyle değiştirir; yeni sürümde olmayan dosyaları (ayarlar, belgeler) taşır.
// Bir adım başarısız olursa eski kurulum yerine döner.
func degistir(yeni, hedef string) error {
	yedek := hedef + ".eski"
	if _, err := os.Stat(hedef); errors.Is(err, os.ErrNotExist) {
		if _, e := os.Stat(yedek); e != nil {
			return tasi(yeni, hedef)
		}
		if err := tasi(yedek, hedef); err != nil { // yarıda kalmış eski güncelleme
			return err
		}
	}
	_ = os.RemoveAll(yedek)
	if err := tasi(hedef, yedek); err != nil {
		return errors.New("uygulama açık görünüyor. Kapatıp yeniden dene")
	}
	if err := tasi(yeni, hedef); err != nil {
		_ = tasi(yedek, hedef)
		return err
	}
	l, err := os.ReadDir(yedek)
	if err != nil {
		return nil
	}
	hepsi := true
	for _, e := range l {
		h := filepath.Join(hedef, e.Name())
		if _, err := os.Stat(h); errors.Is(err, os.ErrNotExist) {
			if tasi(filepath.Join(yedek, e.Name()), h) != nil {
				hepsi = false
			}
		}
	}
	if !hepsi {
		return errors.New("güncellendi, ama eski ayarların bir kısmı taşınamadı. Yedek: " + yedek)
	}
	_ = os.RemoveAll(yedek)
	return nil
}

func tasi(a, b string) error {
	var err error
	for i := range 12 {
		if err = os.Rename(a, b); err == nil || errors.Is(err, os.ErrNotExist) {
			return err
		}
		time.Sleep(time.Duration(100*(i+1)) * time.Millisecond)
	}
	return err
}

func ac(zipYolu, hedef string) error {
	z, err := zip.OpenReader(zipYolu)
	if err != nil {
		return err
	}
	defer z.Close()
	var toplam uint64
	for _, f := range z.File {
		ad := filepath.FromSlash(strings.ReplaceAll(f.Name, `\`, "/"))
		if !filepath.IsLocal(ad) {
			return errors.New("arşivde geçersiz dosya yolu var")
		}
		p := filepath.Join(hedef, ad)
		if strings.HasSuffix(f.Name, "/") || strings.HasSuffix(f.Name, `\`) {
			if err := os.MkdirAll(p, 0o755); err != nil {
				return err
			}
			continue
		}
		if !f.Mode().IsRegular() {
			return errors.New("arşivde desteklenmeyen bir öğe var")
		}
		if toplam += f.UncompressedSize64; toplam > 4<<30 {
			return errors.New("arşiv çok büyük")
		}
		if err := os.MkdirAll(filepath.Dir(p), 0o755); err != nil {
			return err
		}
		if err := func() error {
			r, err := f.Open()
			if err != nil {
				return err
			}
			defer r.Close()
			w, err := os.OpenFile(p, os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0o755)
			if err != nil {
				return err
			}
			_, err = io.Copy(w, io.LimitReader(r, int64(f.UncompressedSize64)+1))
			return errors.Join(err, w.Close())
		}(); err != nil {
			return err
		}
	}
	return nil
}

func exeKlasoru(d, exe string) (string, error) {
	bulundu := ""
	_ = filepath.WalkDir(d, func(p string, e os.DirEntry, err error) error {
		if err == nil && !e.IsDir() && strings.EqualFold(e.Name(), exe) && bulundu == "" {
			bulundu = filepath.Dir(p)
		}
		return nil
	})
	if bulundu == "" {
		return "", errors.New("arşivde " + exe + " bulunamadı")
	}
	return bulundu, nil
}

func (y *yonetici) ac(id string) error {
	u, err := y.bul(id)
	if err != nil {
		return err
	}
	p := filepath.Join(y.yer(id), u.Exe)
	if _, err := os.Stat(p); err != nil {
		return errors.New(u.Ad + " kurulu değil")
	}
	return baslat(p)
}

func (y *yonetici) kaldir(id string) error {
	u, err := y.bul(id)
	if err != nil {
		return err
	}
	y.mu.Lock()
	j := y.isler[id]
	mesgul := j != nil && !j.Bitti
	y.mu.Unlock()
	if mesgul {
		return errors.New("önce indirmeyi iptal et")
	}
	d := y.yer(id)
	if y.kurulu(id) == "" {
		return errors.New(u.Ad + " kurulu değil")
	}
	// Önce ad değiştir: uygulama açıksa yarım silinmiş bir klasör kalmaz.
	cop := filepath.Join(y.kok, "gecici", id+"-silinecek")
	_ = os.MkdirAll(filepath.Dir(cop), 0o755)
	_ = os.RemoveAll(cop)
	if err := tasi(d, cop); err != nil {
		return errors.New("uygulama açık görünüyor. Kapatıp yeniden dene")
	}
	_ = kisayol("", u.Ad, true)
	return os.RemoveAll(cop)
}

func (y *yonetici) kendiniYerlestir() error {
	ben, err := os.Executable()
	if err != nil {
		return err
	}
	h := filepath.Join(y.kok, "Launcher", "NOVA-Launcher.exe")
	if !strings.EqualFold(ben, h) {
		b, err := os.ReadFile(ben)
		if err != nil {
			return err
		}
		if err := os.MkdirAll(filepath.Dir(h), 0o755); err != nil {
			return err
		}
		if err := os.WriteFile(h, b, 0o755); err != nil {
			return errors.New("kopyalanamadı: başka bir NOVA Launcher açık olabilir")
		}
	}
	return errors.Join(kisayol(h, "NOVA Launcher", false), masaustuKisayolu(h, "NOVA Launcher"))
}

func surumParca(s string) (v [4]int) {
	for i, p := range strings.SplitN(s, ".", 4) {
		_, _ = fmt.Sscanf(p, "%d", &v[i])
	}
	return
}

// yeniLauncher, bu sürümden yenisi indirilebiliyorsa numarasını verir. y.mu kilitliyken çağrılır.
func (y *yonetici) yeniLauncher() string {
	a, b := surumParca(y.kat.Launcher), surumParca(surum)
	if y.kat.LauncherURL == "" || len(y.kat.LauncherSHA) != 64 {
		return ""
	}
	for i := range a {
		if a[i] != b[i] {
			if a[i] > b[i] {
				return y.kat.Launcher
			}
			return ""
		}
	}
	return ""
}

// kendiniGuncelle yeni Launcher'ı indirir, doğrular, çalışan dosyanın yerine koyar ve açar.
// Windows çalışan bir exe'nin silinmesine izin vermez, ama adının değiştirilmesine izin verir.
func (y *yonetici) kendiniGuncelle() error {
	y.mu.Lock()
	yeni, adres, ozet := y.yeniLauncher(), y.kat.LauncherURL, y.kat.LauncherSHA
	y.mu.Unlock()
	if yeni == "" {
		return errors.New("Launcher zaten güncel")
	}
	if y.mesgul() {
		return errors.New("önce süren kurulumların bitmesini bekle")
	}
	ben, err := os.Executable()
	if err != nil {
		return err
	}
	return y.dosyaDegistir(ben, adres, ozet, func() error { return baslat(ben) })
}

func (y *yonetici) dosyaDegistir(ben, adres, ozet string, ac func() error) error {
	u, err := url.Parse(adres)
	if err != nil || !y.izin(u) {
		return errors.New("indirme adresi güvenilir değil")
	}
	f, err := os.CreateTemp(filepath.Dir(ben), "nova-yeni-*.exe")
	if err != nil {
		return errors.New("Launcher'ın bulunduğu klasöre yazılamıyor")
	}
	defer os.Remove(f.Name())
	ctx, c := context.WithTimeout(context.Background(), 10*time.Minute)
	defer c()
	h := sha256.New()
	err = errors.Join(y.indir(ctx, adres, f, h, &is{}), f.Close())
	if err != nil {
		return err
	}
	if !strings.EqualFold(hex.EncodeToString(h.Sum(nil)), ozet) {
		return errors.New("yeni Launcher doğrulanamadı, değiştirilmedi. Yeniden dene")
	}
	_ = os.Chmod(f.Name(), 0o755)
	eski := ben + ".eski"
	_ = os.Remove(eski)
	if err := tasi(ben, eski); err != nil {
		return err
	}
	if err := errors.Join(tasi(f.Name(), ben)); err != nil {
		_ = tasi(eski, ben)
		return err
	}
	if err := ac(); err != nil {
		_ = os.Remove(ben)
		_ = tasi(eski, ben)
		return errors.New("yeni Launcher açılamadı, eskisi yerinde duruyor")
	}
	return nil
}
