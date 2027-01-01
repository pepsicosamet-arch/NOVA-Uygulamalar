"""NOVA uygulama logolarını üretir ve bütün simge dosyalarına (svg, png, ico, icns) yazar.
Gerekenler: rsvg-convert, Pillow. Kullanım (proje kökünde): python3 araclar/logolar.py"""
import io, json, math, subprocess
from pathlib import Path
from PIL import Image

# Kurumsal sistem: koyu-orta tek renk zemin, beyaz geometrik işaret, tek yarı saydam düzlem.
# Kurallar: işaret 52-204 arasında, köşe yarıçapı 10, boşluk 12, en çok üç ton.
W = 'fill="url(#w)"'
def o(x): return f'{W} opacity="{x}"'
def iris():
    # altı kanatlı diyafram: daire, altıgen açıklık ve kanat çizgileri
    v = [(128 + 30 * math.cos(math.radians(60 * i)), 128 + 30 * math.sin(math.radians(60 * i))) for i in range(6)]
    cizgi = ""
    for i in range(6):
        (x, y), (u, w) = v[i], v[(i + 1) % 6]
        cizgi += f"M{x:.1f} {y:.1f}L{x + (u - x) * 3.4:.1f} {y + (w - y) * 3.4:.1f}"
    d = "M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in v) + "z"
    return (f'<mask id="m"><rect width="256" height="256" fill="#fff"/><path d="{d}"/><path d="{cizgi}" stroke="#000" stroke-width="9"/></mask>'
            f'<circle cx="128" cy="128" r="78" {W} mask="url(#m)"/>')
# id: (açık renk, koyu renk, işaret)
L = {
"foto": ("#f2643d", "#b32a1a", iris()),
"isik": ("#f3a01f", "#b85b06", f'<path d="M56 138a72 72 0 0 1 144 0z" {W}/><rect x="56" y="150" width="144" height="18" rx="9" {o(.68)}/><rect x="80" y="180" width="96" height="18" rx="9" {o(.4)}/>'),
"vektor": ("#12a594", "#075a5c", f'<path d="M128 48L176 128 154 178H102L80 128z" {W}/><path d="M128 48v72" stroke="#075a5c" stroke-width="10"/><circle cx="128" cy="128" r="14" fill="#075a5c"/><rect x="98" y="190" width="60" height="18" rx="6" {o(.6)}/>'),
"film": ("#6a5ae8", "#33249b", f'<rect x="54" y="58" width="30" height="140" rx="10" {o(.55)}/><path d="M100 70a12 12 0 0 1 18-10.400l86 58a12 12 0 0 1 0 20.800l-86 58a12 12 0 0 1-18-10.400z" {W}/>'),
"efekt": ("#d6409f", "#7a1763", f'<path d="M92 72l56 56-56 56-40-40a22 22 0 0 1 0-32z" {o(.36)}/><path d="M124 72l56 56-56 56-14-14 42-42-42-42z" {o(.65)}/><path d="M156 72l48 48a11 11 0 0 1 0 16l-48 48-14-14 42-42-42-42z" {W}/>'),
"tasarim": ("#6fa52a", "#35600f", f'<path d="M54 68l68 18v114l-60-16a11 11 0 0 1-8-10.600z" {W}/><path d="M202 68l-68 18v114l60-16a11 11 0 0 0 8-10.600z" {o(.58)}/>'),
"pdf": ("#dc3b4d", "#861527", f'<path d="M76 48h64v44a14 14 0 0 0 14 14h42v90a12 12 0 0 1-12 12H76a12 12 0 0 1-12-12V60a12 12 0 0 1 12-12z" {W}/><path d="M152 48l44 46h-38a6 6 0 0 1-6-6z" {o(.55)}/><path d="M88 134h80M88 164h50" stroke="#861527" stroke-width="14" stroke-linecap="round"/>'),
"yazi": ("#3a76ea", "#17409c", f'<rect x="54" y="62" width="112" height="24" rx="8" {W}/><rect x="54" y="100" width="84" height="24" rx="8" {o(.72)}/><rect x="54" y="138" width="100" height="24" rx="8" {o(.72)}/><rect x="54" y="176" width="56" height="24" rx="8" {o(.45)}/><rect x="182" y="62" width="20" height="138" rx="8" {W}/>'),
"tablo": ("#1f9d61", "#0b5436", f'<path d="M66 54h124a12 12 0 0 1 12 12v32H54V66a12 12 0 0 1 12-12z" {W}/>' + "".join(f'<path d="{d}" {o(v)}/>' for d, v in (("M54 110h42v40H54z", .8), ("M108 110h94v40h-94z", .45), ("M54 162h42v40H66a12 12 0 0 1-12-12z", .8), ("M108 162h94v28a12 12 0 0 1-12 12h-82z", .45)))),
"sunum": ("#e8782a", "#9a3e08", f'<rect x="60" y="138" width="38" height="62" rx="9" {o(.45)}/><rect x="109" y="98" width="38" height="102" rx="9" {o(.7)}/><rect x="158" y="56" width="38" height="144" rx="9" {W}/>'),
"miksaj": ("#1a9fc0", "#0a5470", "".join(f'<rect x="{52+33*i}" y="{128-h}" width="20" height="{2*h}" rx="10" {o(v)}/>' for i, (h, v) in enumerate(((26, .5), (52, .75), (76, 1), (44, .75), (22, .5))))),
"animasyon": ("#cf8a10", "#7f4a05", f'<circle cx="82" cy="160" r="30" {o(.36)}/><circle cx="112" cy="128" r="38" {o(.55)}/><circle cx="152" cy="104" r="50" {W}/>'),
"arayuz": ("#e0486c", "#8a1740", f'<path d="M64 54h118a10 10 0 0 1 10 10v44l-94-14 14 94H64a10 10 0 0 1-10-10V64a10 10 0 0 1 10-10z" {o(.55)}/><path d="M116 112l90 34-38 16-16 38z" {W} stroke="#fff" stroke-width="10" stroke-linejoin="round"/>'),
"cizim": ("#3587d6", "#134a86", f'<path d="M54 196V66a10 10 0 0 1 17-7l126 126a10 10 0 0 1-7 17H64a10 10 0 0 1-10-6zM88 126v42h42z" fill-rule="evenodd" {W}/><path d="M128 54a76 76 0 0 1 74 74h-22a54 54 0 0 0-52-52z" {o(.55)}/>'),
"doku": ("#9355cf", "#4c2183", f'<path d="M128 46l72 41-72 41-72-41z" {W}/><path d="M52 98l70 40v72l-64-37a12 12 0 0 1-6-10z" {o(.72)}/><path d="M204 98l-70 40v72l64-37a12 12 0 0 0 6-10z" {o(.42)}/>'),
"malzeme": ("#7c7f8c", "#3a3c47", f'<path d="M128 50a78 78 0 0 1 72 48H56a78 78 0 0 1 72-48z" {W}/><path d="M51.6 110h152.800a78 78 0 0 1 0 36H51.600a78 78 0 0 1 0-36z" {o(.7)}/><path d="M56 158h144a78 78 0 0 1-144 0z" {o(.42)}/>'),
"kesim": ("#d9512c", "#7f2410", f'<path d="M64 54h104L54 168V64a10 10 0 0 1 10-10z" {W}/><path d="M202 88v104a10 10 0 0 1-10 10H88z" {o(.55)}/>'),
"atolye": ("#5063d8", "#263089", f'<path d="M98 76L48 128l50 52" fill="none" stroke="url(#w)" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/><path d="M158 76l50 52-50 52" fill="none" stroke="url(#w)" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/><path d="M142 66l-28 124" stroke="url(#w)" stroke-width="20" stroke-linecap="round" opacity=".55"/>'),
"ada": ("#7a5cff", "#35208f", f'<path d="M52 52h152v6a42 42 0 0 1-42 42H94a42 42 0 0 1-42-42z" {W}/><rect x="52" y="156" width="152" height="48" rx="20" {o(.42)}/><circle cx="86" cy="180" r="11" {W}/><circle cx="128" cy="180" r="11" {W}/><circle cx="170" cy="180" r="11" {W}/>'),
}
NOVA = ("#f2643d", "#8f1f1a", f'<path d="M54 64a10 10 0 0 1 10-10h32v148H64a10 10 0 0 1-10-10z" {W}/><path d="M160 54h32a10 10 0 0 1 10 10v128a10 10 0 0 1-10 10h-32z" {W}/><path d="M96 54l64 104v44L96 98z" {o(.55)}/>')

def svg(i):
    a, b, c = NOVA if i == "nova" else L[i]
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><defs><linearGradient id="z" x1=".1" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="{a}"/>'
            f'<stop offset="1" stop-color="{b}"/></linearGradient><linearGradient id="w" gradientUnits="userSpaceOnUse" x1="80" y1="48" x2="170" y2="210"><stop offset="0" stop-color="#fff"/>'
            f'<stop offset="1" stop-color="#e9e6ee"/></linearGradient></defs><rect x="8" y="8" width="240" height="240" rx="56" fill="url(#z)"/>'
            f'<rect x="9.5" y="9.5" width="237" height="237" rx="54.5" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="3"/>{c}</svg>\n')

def png(s, w):
    r = subprocess.run(["rsvg-convert", "-w", str(w), "-h", str(w)], input=s.encode(), capture_output=True, check=True)
    return Image.open(io.BytesIO(r.stdout)).convert("RGBA")

def main():
    kok = Path(__file__).resolve().parent.parent
    n = svg("nova")
    (kok / "launcher/nova.svg").write_text(n, "utf-8")
    png(n, 256).save(kok / "launcher/web/nova.png")
    b = [256, 64, 48, 32, 24, 16]
    png(n, 256).save(kok / "launcher/nova.ico", sizes=[(x, x) for x in b], append_images=[png(n, x) for x in b[1:]])
    for u in json.loads((kok / "launcher/katalog.json").read_text("utf-8"))["uygulamalar"]:
        if u["id"] not in L: continue  # NOVA İndirici kendi logosunu kullanır
        s = svg(u["id"]); im = {}
        al = lambda w: im.setdefault(w, png(s, w))
        (kok / "araclar/logolar" / f'{u["id"]}.svg').write_text(s, "utf-8")
        al(128).save(kok / "launcher/web/simge" / f'{u["id"]}.png')
        d = kok / "uygulamalar" / u["klasor"]; n = 0
        for k in ("assets/app-icon", "docs/brand"):
            for p in (d / k).rglob("*") if (d / k).exists() else ():
                if p.suffix == ".svg": p.write_text(s, "utf-8")
                elif p.suffix == ".png":
                    with Image.open(p) as e: w = e.size
                    if w[0] == w[1]: al(w[0]).save(p)
                    else:
                        t = Image.new("RGBA", w); h = min(w); t.paste(al(h), ((w[0]-h)//2, (w[1]-h)//2)); t.save(p)
                elif p.suffix == ".ico":
                    b = [256, 64, 48, 32, 24, 16]
                    al(256).save(p, sizes=[(x, x) for x in b], append_images=[al(x) for x in b[1:]])
                elif p.suffix == ".icns": al(1024).save(p)
                else: continue
                n += 1
        print(u["ad"], n)

if __name__ == "__main__":
    main()
