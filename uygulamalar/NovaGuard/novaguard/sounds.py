"""Siren ve bip seslerini (WAV) program içinde üretir; harici ses dosyası gerekmez."""
import math
import wave
from array import array
from pathlib import Path

RATE = 44100


def _write(path: Path, samples):
    data = array("h", (int(max(-1.0, min(1.0, s)) * 32000) for s in samples))
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(data.tobytes())


def make_siren(path: Path, seconds=4.0):
    """Polis sireni tarzı: 650→1650 Hz arası hızlı tarama, kare dalga katkısıyla yüksek ses."""
    n = int(RATE * seconds)
    phase = 0.0
    out = []
    period = 0.5  # her 0.5 sn'de bir tarama
    for i in range(n):
        t = i / RATE
        frac = (t % period) / period
        freq = 650 + 1000 * frac
        phase += 2 * math.pi * freq / RATE
        s = math.sin(phase)
        sq = 1.0 if s >= 0 else -1.0
        out.append(0.62 * s + 0.33 * sq)
    _write(path, out)


def make_beep(path: Path, freq=1100, seconds=0.16):
    n = int(RATE * seconds)
    out = []
    for i in range(n):
        env = min(1.0, i / 400, (n - i) / 400)
        out.append(0.8 * env * math.sin(2 * math.pi * freq * i / RATE))
    _write(path, out)


def ensure_sounds(folder: Path):
    siren = folder / "siren.wav"
    beep = folder / "beep.wav"
    if not siren.exists():
        make_siren(siren)
    if not beep.exists():
        make_beep(beep)
    return siren, beep
