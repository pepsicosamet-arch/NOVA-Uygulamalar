"""NOVA uygulama logolarını üretir ve bütün simge dosyalarına (svg, png, ico, icns) yazar.
Gerekenler: rsvg-convert, Pillow. Kullanım (proje kökünde): python3 araclar/logolar.py"""
import io, json, subprocess
from pathlib import Path
from PIL import Image

M, S, K = "#fff3ea", "#ffe14d", "#1d090e"
# id: (üst renk, alt renk, çizim). Tuval 256x256.
L = {
"foto": ("#ff7a45", "#d42f1c", f'<circle cx="128" cy="128" r="74" fill="{M}"/><g fill="#d42f1c">' + "".join(f'<path d="M128 128L128 54A74 74 0 0 1 180 75Z" transform="rotate({a} 128 128)" opacity="{.95 if i%2 else .55}"/>' for i, a in enumerate(range(0, 360, 60))) + f'</g><circle cx="128" cy="128" r="25" fill="{S}"/>'),
"isik": ("#ffc02e", "#f07c00", f'<path d="M40 166a88 88 0 0 1 176 0z" fill="{M}"/><path d="M128 78a88 88 0 0 1 88 88h-88z" fill="{K}"/><rect x="40" y="182" width="176" height="16" rx="8" fill="{M}"/><path d="M128 30v26M54 62l16 18M202 62l-16 18" stroke="{K}" stroke-width="13" stroke-linecap="round"/>'),
"vektor": ("#19b8a6", "#086a72", f'<path d="M58 194C58 90 198 166 198 62" fill="none" stroke="{M}" stroke-width="20" stroke-linecap="round"/><path d="M58 194V104M198 62v90" stroke="{S}" stroke-width="7"/><circle cx="58" cy="98" r="14" fill="{S}"/><circle cx="198" cy="158" r="14" fill="{S}"/><rect x="38" y="174" width="40" height="40" rx="7" fill="{K}"/><rect x="178" y="42" width="40" height="40" rx="7" fill="{K}"/>'),
"film": ("#7a5cff", "#3a1fb0", f'<rect x="38" y="66" width="104" height="36" rx="11" fill="{M}"/><rect x="72" y="112" width="146" height="36" rx="11" fill="{S}"/><rect x="38" y="158" width="122" height="36" rx="11" fill="{M}" opacity=".6"/><path d="M112 50v158" stroke="{K}" stroke-width="10" stroke-linecap="round"/><path d="M90 34h44l-22 30z" fill="{K}"/>'),
"efekt": ("#f04aa8", "#8b1470", f'<circle cx="82" cy="174" r="30" fill="{M}" opacity=".35"/><circle cx="112" cy="144" r="38" fill="{M}" opacity=".6"/><circle cx="154" cy="102" r="52" fill="{M}"/><path d="M154 66l10 26 26 10-26 10-10 26-10-26-26-10 26-10z" fill="#8b1470"/>'),
"tasarim": ("#a7cf2c", "#4b7d0b", f'<path d="M128 66C104 50 72 48 42 54V190c30-6 62-4 86 12z" fill="{M}"/><path d="M128 66c24-16 56-18 86-12V190c-30-6-62-4-86 12z" fill="{K}"/><path d="M62 86q24-2 46 7M62 112q24-2 46 7M62 138q24-2 46 7" stroke="#4b7d0b" stroke-width="10" stroke-linecap="round" fill="none"/><circle cx="171" cy="116" r="24" fill="{S}"/>'),
"pdf": ("#e5304b", "#850c2c", f'<path d="M66 40h84l46 46v114a16 16 0 0 1-16 16H66a16 16 0 0 1-16-16V56a16 16 0 0 1 16-16z" fill="{M}"/><path d="M150 40l46 46h-34a12 12 0 0 1-12-12z" fill="{S}"/><path d="M76 170c18-46 34-44 26-10-5 22 14 18 24-4 5 22 18 20 44 2" fill="none" stroke="#850c2c" stroke-width="12" stroke-linecap="round"/><path d="M76 98h50" stroke="#850c2c" stroke-width="12" stroke-linecap="round"/>'),
"yazi": ("#3f7bf2", "#173a9e", f'<path d="M44 72h112M44 110h84M44 148h56" stroke="{M}" stroke-width="18" stroke-linecap="round"/><path d="M204 62l22 22-84 92-38 16 14-40z" fill="{S}"/><path d="M104 192l14-40 24 24z" fill="{K}"/>'),
"tablo": ("#22b46a", "#0a5c3a", "".join(f'<rect x="{42+60*x}" y="{50+54*y}" width="52" height="46" rx="10" fill="{S if (x,y)==(1,1) else M}" opacity="{1 if (x,y)==(1,1) or y==0 or x==0 else .5}"/>' for y in range(3) for x in range(3)) + f'<path d="M150 150l58 24-25 9-9 25z" fill="{K}"/>'),
"sunum": ("#ff9a3c", "#c94a06", f'<rect x="36" y="54" width="184" height="116" rx="16" fill="{M}"/><path d="M128 170v24M88 212l40-20 40 20" stroke="{M}" stroke-width="14" stroke-linecap="round" fill="none"/><path d="M66 142v-22M98 142v-40M130 142v-28" stroke="#c94a06" stroke-width="17" stroke-linecap="round"/><circle cx="182" cy="100" r="22" fill="{S}"/><path d="M182 100V78a22 22 0 0 1 22 22z" fill="{K}"/>'),
"miksaj": ("#17b5d8", "#0a5479", f'<path d="M74 48v160M128 48v160M182 48v160" stroke="{M}" stroke-width="12" stroke-linecap="round" opacity=".45"/><rect x="48" y="126" width="52" height="34" rx="12" fill="{M}"/><rect x="102" y="74" width="52" height="34" rx="12" fill="{S}"/><rect x="156" y="150" width="52" height="34" rx="12" fill="{M}"/>'),
"animasyon": ("#ffb300", "#c45a00", f'<path d="M34 196Q70 60 106 196Q134 104 162 196" fill="none" stroke="{K}" stroke-width="9" stroke-dasharray="2 17" stroke-linecap="round"/><ellipse cx="190" cy="152" rx="34" ry="40" fill="{M}"/><ellipse cx="70" cy="110" rx="26" ry="28" fill="{M}" opacity=".55"/><path d="M34 214h188" stroke="{K}" stroke-width="12" stroke-linecap="round"/>'),
"arayuz": ("#ff5f7e", "#a8164e", f'<rect x="72" y="32" width="112" height="192" rx="24" fill="{M}"/><rect x="88" y="54" width="80" height="50" rx="11" fill="#a8164e"/><rect x="88" y="114" width="36" height="36" rx="10" fill="{S}"/><rect x="132" y="114" width="36" height="36" rx="10" fill="#ff5f7e"/><rect x="88" y="164" width="80" height="26" rx="13" fill="{K}"/>'),
"cizim": ("#3c8ce8", "#123f86", f'<path d="M40 206V64L182 206z" fill="{M}"/><path d="M72 174v-40l40 40z" fill="#123f86"/><path d="M96 44a122 122 0 0 1 120 122" fill="none" stroke="{S}" stroke-width="13" stroke-linecap="round"/><circle cx="96" cy="44" r="12" fill="{S}"/><circle cx="216" cy="166" r="12" fill="{S}"/>'),
"doku": ("#b25be0", "#551a8b", f'<path d="M128 40l80 44-80 44-80-44z" fill="{S}"/><path d="M48 84l80 44v90l-80-44z" fill="{M}"/><path d="M208 84l-80 44v90l80-44z" fill="{K}"/><g fill="#551a8b"><circle cx="74" cy="124" r="10"/><circle cx="102" cy="140" r="10"/><circle cx="74" cy="158" r="10"/><circle cx="102" cy="174" r="10"/></g>'),
"malzeme": ("#8d7a68", "#40312a", f'<circle cx="128" cy="128" r="80" fill="{M}"/><path d="M128 48a80 80 0 0 1 0 160c40-40 40-120 0-160z" fill="{K}" opacity=".85"/><ellipse cx="98" cy="94" rx="22" ry="15" fill="#fff" transform="rotate(-38 98 94)"/><path d="M50 146c30-22 54 22 88 2s44-24 68-6" stroke="#ff5a36" stroke-width="14" fill="none" stroke-linecap="round"/>'),
"kesim": ("#f0503c", "#8e1616", f'<path d="M128 34v58" stroke="{S}" stroke-width="15" stroke-linecap="round"/><path d="M98 30h60l-16 34h-28z" fill="{K}"/><circle cx="128" cy="154" r="56" fill="none" stroke="{M}" stroke-width="16" stroke-dasharray="30 14"/><circle cx="128" cy="98" r="15" fill="{S}"/><circle cx="128" cy="154" r="20" fill="{M}"/>'),
"atolye": ("#5667ea", "#232b8c", f'<path d="M86 74L36 128l50 54M170 74l50 54-50 54" fill="none" stroke="{M}" stroke-width="19" stroke-linecap="round" stroke-linejoin="round"/><path d="M128 84l13 31 31 13-31 13-13 31-13-31-31-13 31-13z" fill="{S}"/>'),
}

def svg(i):
    a, b, c = L[i]
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><defs><linearGradient id="z" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="{a}"/>'
            f'<stop offset="1" stop-color="{b}"/></linearGradient></defs><rect x="6" y="6" width="244" height="244" rx="58" fill="url(#z)"/>{c}</svg>\n')

def png(s, w):
    r = subprocess.run(["rsvg-convert", "-w", str(w), "-h", str(w)], input=s.encode(), capture_output=True, check=True)
    return Image.open(io.BytesIO(r.stdout)).convert("RGBA")

def main():
    kok = Path(__file__).resolve().parent.parent
    for u in json.loads((kok / "launcher/katalog.json").read_text("utf-8"))["uygulamalar"]:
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
