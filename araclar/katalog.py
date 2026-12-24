"""Derlenen paketlerden launcher'ın okuduğu katalog.json dosyasını üretir.
Kullanım: python araclar/katalog.py <paket klasörü> <etiket>
Derlenemeyen uygulamalar, launcher/katalog.json içindeki son bilinen sürümüyle kalır."""
import datetime, hashlib, json, re, sys
from pathlib import Path

klasor, etiket = Path(sys.argv[1]), sys.argv[2]
kat = json.loads(Path("launcher/katalog.json").read_text("utf-8"))
kat["tarih"] = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
for u in kat["uygulamalar"]:
    kok = u["exe"].removesuffix(".exe")
    z = next(iter(sorted(klasor.glob(f"{kok}-*-windows-x64-portable.zip"))), None)
    if z is None:
        print("::warning::paket yok:", u["ad"])
        continue
    u["surum"] = re.match(re.escape(kok) + r"-(.+)-windows-x64-portable\.zip", z.name)[1]
    if u["surum"].count(".") == 2 and etiket.startswith("paket-"):
        u["surum"] += "." + etiket.removeprefix("paket-")  # aynı sürümün yeni paketi de güncelleme sayılsın
    u["boyut"] = z.stat().st_size
    u["url"] = f"https://github.com/pepsicosamet-arch/NOVA-Uygulamalar/releases/download/{etiket}/{z.name}"
    with z.open("rb") as f:
        u["sha256"] = hashlib.file_digest(f, "sha256").hexdigest()
(klasor / "katalog.json").write_text(json.dumps(kat, ensure_ascii=False, indent=1) + "\n", "utf-8")
ozet = [f"{hashlib.file_digest(p.open('rb'), 'sha256').hexdigest()}  {p.name}" for p in sorted(klasor.iterdir()) if p.name != "SHA256SUMS.txt"]
(klasor / "SHA256SUMS.txt").write_text("\n".join(ozet) + "\n", "utf-8")
