"""Ayarlar, dosya yolları ve PIN güvenliği."""
import copy
import hashlib
import hmac
import json
import os
import secrets
import sys
from pathlib import Path

APP_NAME = "NOVA Guard"
APP_VERSION = "1.0.0"
DEVELOPER = "Samet Şahin"

IS_WIN = sys.platform == "win32"
IS_MAC = sys.platform == "darwin"


def data_dir() -> Path:
    if IS_WIN:
        base = Path(os.environ.get("APPDATA", Path.home()))
    elif IS_MAC:
        base = Path.home() / "Library" / "Application Support"
    else:
        base = Path(os.environ.get("XDG_CONFIG_HOME", Path.home() / ".config"))
    d = base / "NOVAGuard"
    d.mkdir(parents=True, exist_ok=True)
    return d


def photos_dir() -> Path:
    d = Path.home() / "Pictures" / "NOVA Guard"
    d.mkdir(parents=True, exist_ok=True)
    return d


# (anahtar, başlık, açıklama)
TRIGGERS = [
    ("motion", "Hareket", "Kamera, bilgisayarın yerinden oynatıldığını algılar. Sahne oturana kadar bekler, yanlış alarmı önler."),
    ("proximity", "Yakınlık", "Biri kameraya yaklaştığında (yüz algılama) devreye girer."),
    ("power", "Güç kablosu", "Şarj kablosu çıkarılır ya da takılırsa."),
    ("lid", "Ekran kapağı", "Dizüstünün kapağı kapatılırsa."),
    ("usb", "USB", "Bir USB aygıtı ya da bellek takılır veya çıkarılırsa."),
    ("keyboard", "Klavye ve fare", "Tuşa basılır, fare/touchpad oynatılır ya da başka pencereye geçilirse."),
    ("display", "Harici ekran", "Harici monitör bağlanır ya da çıkarılırsa."),
]
TRIGGER_NAMES = {k: t for k, t, _ in TRIGGERS}

DEFAULTS = {
    "pin_salt": None,
    "pin_hash": None,
    "pin_len": 4,
    "triggers": {k: True for k, _, _ in TRIGGERS},
    "camera_index": 0,
    "motion_threshold": 0.35,
    "proximity_threshold": 0.55,
    "calibrated": False,
    "warning_enabled": True,
    "warning_seconds": 10,
    "arm_delay": 10,
    "max_volume": True,
    "ntfy_enabled": False,
    "ntfy_server": "https://ntfy.sh",
    "ntfy_topic": "",
    "saved_lidaction": None,
    "events": [],
}

PBKDF2_ROUNDS = 200_000


class Config:
    def __init__(self):
        self.path = data_dir() / "config.json"
        self.data = copy.deepcopy(DEFAULTS)
        self.load()

    def load(self):
        try:
            loaded = json.loads(self.path.read_text("utf-8"))
        except Exception:
            return
        for k, v in loaded.items():
            if k == "triggers" and isinstance(v, dict):
                self.data["triggers"].update(v)
            else:
                self.data[k] = v

    def save(self):
        tmp = self.path.with_suffix(".tmp")
        tmp.write_text(json.dumps(self.data, indent=2, ensure_ascii=False), "utf-8")
        os.replace(tmp, self.path)

    def __getitem__(self, key):
        return self.data[key]

    def __setitem__(self, key, value):
        self.data[key] = value
        self.save()

    def trigger_on(self, key) -> bool:
        return bool(self.data["triggers"].get(key, True))

    def set_trigger(self, key, on: bool):
        self.data["triggers"][key] = bool(on)
        self.save()

    # ---- PIN: düz metin asla saklanmaz, yalnızca tuzlu PBKDF2 özeti ----
    @property
    def has_pin(self) -> bool:
        return bool(self.data.get("pin_hash"))

    def set_pin(self, pin: str):
        salt = secrets.token_bytes(16)
        digest = hashlib.pbkdf2_hmac("sha256", pin.encode(), salt, PBKDF2_ROUNDS)
        self.data.update(pin_salt=salt.hex(), pin_hash=digest.hex(), pin_len=len(pin))
        self.save()

    def check_pin(self, pin: str) -> bool:
        if not self.has_pin or not pin:
            return False
        salt = bytes.fromhex(self.data["pin_salt"])
        digest = hashlib.pbkdf2_hmac("sha256", pin.encode(), salt, PBKDF2_ROUNDS)
        return hmac.compare_digest(digest.hex(), self.data["pin_hash"])

    def add_event(self, event: dict):
        events = self.data.setdefault("events", [])
        events.insert(0, event)
        del events[100:]
        self.save()
