// NOVA Launcher: NOVA uygulamalarını indirir, doğrular, günceller, açar ve kaldırır.
// Yalnızca Go standart kitaplığını kullanır. Arayüz, yerel bir adreste Edge uygulama penceresinde açılır.
package main

import (
	"crypto/rand"
	"embed"
	"encoding/hex"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"io/fs"
	"net"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"sync/atomic"
	"time"
	"unicode/utf8"
)

const surum = "1.12.0"

//go:embed web
var webFS embed.FS

//go:embed katalog.json
var gomulu []byte

func kok() string {
	if d := os.Getenv("NOVA_KLASOR"); d != "" {
		return d
	}
	d, err := os.UserCacheDir() // Windows: %LOCALAPPDATA%
	if err != nil {
		d = os.TempDir()
	}
	return filepath.Join(d, "NOVA")
}

func main() {
	pencere := flag.Bool("pencere", true, "arayüz penceresini aç")
	kapi := flag.Int("kapi", 0, "yerel kapı (0: boş olan)")
	flag.Parse()

	y := yeniYonetici(kok())
	if ben, err := os.Executable(); err == nil {
		_ = os.Remove(ben + ".eski") // önceki güncellemeden kalan
	}
	b := make([]byte, 24)
	if _, err := rand.Read(b); err != nil {
		hata("Güvenli anahtar üretilemedi: " + err.Error())
		return
	}
	anahtar := hex.EncodeToString(b)
	l, err := net.Listen("tcp", fmt.Sprintf("127.0.0.1:%d", *kapi))
	if err != nil {
		hata("Yerel bağlantı açılamadı: " + err.Error())
		return
	}
	host := l.Addr().String()
	var son atomic.Int64
	son.Store(time.Now().Unix())

	web, _ := fs.Sub(webFS, "web")
	mux := http.NewServeMux()
	mux.Handle("GET /", http.FileServer(http.FS(web)))
	api := func(yol string, f func(r *http.Request) (any, error)) {
		mux.HandleFunc(yol, func(w http.ResponseWriter, r *http.Request) {
			if r.Header.Get("X-Nova") != anahtar {
				http.Error(w, "yetkisiz", http.StatusForbidden)
				return
			}
			son.Store(time.Now().Unix())
			w.Header().Set("Content-Type", "application/json; charset=utf-8")
			v, err := f(r)
			if err != nil {
				w.WriteHeader(http.StatusBadRequest)
				v = map[string]string{"hata": err.Error()}
			}
			_ = json.NewEncoder(w).Encode(v)
		})
	}
	tamam := map[string]bool{"tamam": true}
	api("GET /api/durum", func(*http.Request) (any, error) { return y.durum(), nil })
	api("POST /api/yenile", func(*http.Request) (any, error) { return tamam, y.yenile() })
	api("POST /api/kur/{id}", func(r *http.Request) (any, error) { return tamam, y.kur(r.PathValue("id")) })
	api("POST /api/iptal/{id}", func(r *http.Request) (any, error) { y.iptal(r.PathValue("id")); return tamam, nil })
	api("POST /api/ac/{id}", func(r *http.Request) (any, error) { return tamam, y.ac(r.PathValue("id")) })
	api("POST /api/kaldir/{id}", func(r *http.Request) (any, error) { return tamam, y.kaldir(r.PathValue("id")) })
	api("POST /api/klasor", func(*http.Request) (any, error) { return tamam, klasorAc(y.kok) })
	api("POST /api/whatsapp", func(r *http.Request) (any, error) {
		var m struct {
			Mesaj string `json:"mesaj"`
		}
		if err := json.NewDecoder(io.LimitReader(r.Body, 16<<10)).Decode(&m); err != nil {
			return nil, errors.New("mesaj okunamadı")
		}
		a, err := whatsappAdresi(m.Mesaj)
		if err != nil {
			return nil, err
		}
		return tamam, tarayicidaAc(a)
	})
	api("POST /api/site/{ad}", func(r *http.Request) (any, error) {
		a, ok := siteler[r.PathValue("ad")]
		if !ok {
			return nil, errors.New("böyle bir bağlantı yok")
		}
		return tamam, tarayicidaAc(a)
	})
	api("POST /api/launcher", func(*http.Request) (any, error) {
		if err := y.kendiniGuncelle(); err != nil {
			return nil, err
		}
		go func() { time.Sleep(1500 * time.Millisecond); os.Exit(0) }()
		return tamam, nil
	})
	api("POST /api/kisayol", func(*http.Request) (any, error) { return tamam, y.kendiniYerlestir() })

	srv := &http.Server{ReadHeaderTimeout: 10 * time.Second, Handler: http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Host != host { // başka bir sitenin yerel sunucuya erişmesini engeller
			http.Error(w, "yetkisiz", http.StatusForbidden)
			return
		}
		w.Header().Set("Content-Security-Policy", "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'")
		w.Header().Set("Cache-Control", "no-store")
		mux.ServeHTTP(w, r)
	})}
	go func() {
		for { // yeni sürümler kendiliğinden görünsün
			_ = y.yenile()
			time.Sleep(10 * time.Minute)
		}
	}()
	go func() { _ = srv.Serve(l) }()

	adres := "http://" + host + "/#" + anahtar
	if !*pencere {
		fmt.Println(adres)
		select {}
	}
	if err := pencereAc(adres, filepath.Join(y.kok, "Launcher", "pencere")); err != nil {
		hata("Pencere açılamadı. Microsoft Edge kurulu mu?\n" + err.Error())
		return
	}
	// Pencere kapanınca (yoklama kesilince) ve iş kalmayınca çık.
	for {
		time.Sleep(3 * time.Second)
		if time.Now().Unix()-son.Load() > 90 && !y.mesgul() {
			return
		}
	}
}

// Hakkında sayfasındaki bağlantılar. Arayüz yalnızca adını gönderir, adres buradan gelir.
var siteler = map[string]string{
	"instagram": "https://www.instagram.com/xsametsahinx/",
	"tiktok":    "https://www.tiktok.com/@xsametsahinx",
	"youtube":   "https://www.youtube.com/@xsametsahinx",
	"x":         "https://x.com/xsametsahinx",
	"github":    "https://github.com/pepsicosamet-arch",
	"eposta":    "mailto:samet.sahin.iletisim@gmail.com",
	"novasite":  "https://novaindirici.com.tr/",
	"asistan":   "https://github.com/pepsicosamet-arch/NOVA",
	"guard":     "https://github.com/pepsicosamet-arch/NOVA-Uygulamalar/tree/main/uygulamalar/NovaGuard",
	"ada":       "https://github.com/pepsicosamet-arch/NOVA-Uygulamalar/tree/main/uygulamalar/NovaAda",
	"kapak":     "https://github.com/pepsicosamet-arch/NOVA-Uygulamalar/tree/main/uygulamalar/NovaKapak",
	"altyazi":   "https://github.com/pepsicosamet-arch/NOVA-Uygulamalar/tree/main/uygulamalar/NovaAltyazi",
	"ekran":     "https://github.com/pepsicosamet-arch/NOVA-Uygulamalar/tree/main/uygulamalar/NovaEkran",
	"prompter":  "https://github.com/pepsicosamet-arch/NOVA-Uygulamalar/tree/main/uygulamalar/NovaPrompter",
	"temizlik":  "https://github.com/pepsicosamet-arch/NOVA-Uygulamalar/tree/main/uygulamalar/NovaTemizlik",
	"yedek":     "https://github.com/pepsicosamet-arch/NOVA-Uygulamalar/tree/main/uygulamalar/NovaYedek",
	"sifre":     "https://github.com/pepsicosamet-arch/NOVA-Uygulamalar/tree/main/uygulamalar/NovaSifre",
	"kasa":      "https://github.com/pepsicosamet-arch/NOVA-Uygulamalar/tree/main/uygulamalar/NovaKasa",
	"randevu":   "https://github.com/pepsicosamet-arch/NOVA-Uygulamalar/tree/main/uygulamalar/NovaRandevu",
	"menu":      "https://github.com/pepsicosamet-arch/NOVA-Uygulamalar/tree/main/uygulamalar/NovaMenu",
	"mail":      "https://github.com/pepsicosamet-arch/NOVA-Uygulamalar/tree/main/uygulamalar/NovaMail",
	"gerisayim": "https://github.com/pepsicosamet-arch/NOVA-Uygulamalar/tree/main/uygulamalar/NovaGeriSayim",
	"novaai":    "https://github.com/pepsicosamet-arch/NOVA-Uygulamalar/tree/main/uygulamalar/NovaAI",
	"studyo":    "https://github.com/pepsicosamet-arch/NovaStudyo",
	"canli":     "https://github.com/pepsicosamet-arch/NovaCanli",
	"tv":        "https://github.com/pepsicosamet-arch/NovaTv",
	"yapayzeka": "https://github.com/pepsicosamet-arch/NovaYapayZeka",
	"sosyal":    "https://github.com/pepsicosamet-arch/NovaSosyal",
	"voxiva":    "https://voxiva.com.tr/",
	"vuplix":    "https://vuplix.com/",
	"spilkent":  "https://spilkenthaber.com/",
}

// Samet Şahin'in WhatsApp hattı, uluslararası biçimde.
const whatsappNo = "905539205215"

// whatsappAdresi, hazır mesajla WhatsApp sohbetini açan adresi verir. Mesajı kullanıcı kendisi gönderir.
func whatsappAdresi(m string) (string, error) {
	m = strings.TrimSpace(m)
	if m == "" {
		return "", errors.New("önce mesajını yaz")
	}
	if utf8.RuneCountInString(m) > 1000 {
		return "", errors.New("mesaj en çok 1000 karakter olabilir")
	}
	return "https://wa.me/" + whatsappNo + "?text=" + strings.ReplaceAll(url.QueryEscape(m), "+", "%20"), nil
}

func temizAd(s string) bool {
	return s != "" && !strings.ContainsAny(s, `/\:*?"<>|`) && s != "." && s != ".."
}
