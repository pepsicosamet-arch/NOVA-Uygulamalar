"""İşletim sistemine özel işler: uykuyu engelleme, sesi açma, kapak, USB, bildirim."""
import base64
import re
import ssl
import subprocess
import sys
import urllib.parse
import urllib.request

import psutil

IS_WIN = sys.platform == "win32"
IS_MAC = sys.platform == "darwin"
NO_WINDOW = 0x08000000 if IS_WIN else 0


def _run(cmd, timeout=6) -> str:
    try:
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout,
                           creationflags=NO_WINDOW, errors="ignore")
        return r.stdout or ""
    except Exception:
        return ""


# ---------------------------------------------------------------- uyku
_caffeinate = None


def prevent_sleep(on: bool):
    global _caffeinate
    if IS_WIN:
        import ctypes
        ES_CONTINUOUS, ES_SYSTEM, ES_DISPLAY = 0x80000000, 0x1, 0x2
        flags = ES_CONTINUOUS | (ES_SYSTEM | ES_DISPLAY if on else 0)
        try:
            ctypes.windll.kernel32.SetThreadExecutionState(flags)
        except Exception:
            pass
    elif IS_MAC:
        import os
        if on and _caffeinate is None:
            try:
                _caffeinate = subprocess.Popen(["caffeinate", "-dimsu", "-w", str(os.getpid())])
            except Exception:
                _caffeinate = None
        elif not on and _caffeinate is not None:
            _caffeinate.terminate()
            _caffeinate = None


# ---------------------------------------------------------------- ses
def set_max_volume():
    if IS_MAC:
        _run(["osascript", "-e", "set volume output volume 100 without output muted"])
    elif IS_WIN:
        try:
            import ctypes
            VK_VOLUME_UP = 0xAF
            for _ in range(50):
                ctypes.windll.user32.keybd_event(VK_VOLUME_UP, 0, 0, 0)
                ctypes.windll.user32.keybd_event(VK_VOLUME_UP, 0, 2, 0)
        except Exception:
            pass
    else:
        _run(["amixer", "-q", "sset", "Master", "100%", "unmute"])


# ---------------------------------------------------------------- güç
def power_plugged():
    try:
        b = psutil.sensors_battery()
        return None if b is None else bool(b.power_plugged)
    except Exception:
        return None


# ---------------------------------------------------------------- USB
_IOREG_RE = re.compile(r"\+-o (.+?)\s+<class (\w+), id (0x[0-9a-f]+)")


def usb_snapshot():
    """Bağlı USB aygıtlarının kümesi. Hata olursa None."""
    items = set()
    try:
        for p in psutil.disk_partitions(all=False):
            if "removable" in p.opts or p.mountpoint.startswith("/Volumes/") or p.mountpoint.startswith("/media/"):
                items.add("disk:" + p.mountpoint)
    except Exception:
        pass
    if IS_WIN:
        out = _run(["powershell", "-NoProfile", "-NonInteractive", "-Command",
                    "Get-CimInstance Win32_PnPEntity -Filter \"DeviceID LIKE 'USB%'\" | ForEach-Object { $_.DeviceID }"],
                   timeout=10)
        if not out.strip():
            return None
        items |= {"usb:" + l.strip() for l in out.splitlines() if l.strip()}
    elif IS_MAC:
        out = _run(["ioreg", "-p", "IOUSB", "-w0"])
        if not out:
            return None
        for m in _IOREG_RE.finditer(out):
            items.add("usb:%s|%s" % (m.group(1), m.group(3)))
    else:
        import os
        try:
            items |= {"usb:" + n for n in os.listdir("/sys/bus/usb/devices")}
        except Exception:
            return None
    return items


# ---------------------------------------------------------------- kapak (Mac)
def mac_lid_closed():
    out = _run(["ioreg", "-r", "-k", "AppleClamshellState", "-d", "1"], timeout=3)
    m = re.search(r'"AppleClamshellState" = (Yes|No)', out)
    return None if not m else m.group(1) == "Yes"


# ---------------------------------------------------------------- kapak (Windows)
if IS_WIN:
    import ctypes
    from ctypes import wintypes

    class GUID(ctypes.Structure):
        _fields_ = [("Data1", ctypes.c_ulong), ("Data2", ctypes.c_ushort),
                    ("Data3", ctypes.c_ushort), ("Data4", ctypes.c_ubyte * 8)]

    class POWERBROADCAST_SETTING(ctypes.Structure):
        _fields_ = [("PowerSetting", GUID), ("DataLength", ctypes.c_ulong), ("Data", ctypes.c_ubyte * 1)]

    GUID_LIDSWITCH = GUID(0xBA3E0F4D, 0xB817, 0x4094,
                          (ctypes.c_ubyte * 8)(0xA2, 0xD1, 0xD5, 0x63, 0x79, 0xE6, 0xA0, 0xF3))

    def register_lid_notification(hwnd: int):
        try:
            fn = ctypes.windll.user32.RegisterPowerSettingNotification
            fn.argtypes = [ctypes.c_void_p, ctypes.POINTER(GUID), ctypes.c_ulong]
            fn.restype = ctypes.c_void_p
            return fn(ctypes.c_void_p(hwnd), ctypes.byref(GUID_LIDSWITCH), 0)
        except Exception:
            return None

    def parse_power_message(message_ptr: int):
        """WM_POWERBROADCAST mesajından kapak durumunu çıkarır: True=kapandı, False=açıldı, None=ilgisiz."""
        msg = wintypes.MSG.from_address(message_ptr)
        if msg.message != 0x218 or msg.wParam != 0x8013:
            return None
        s = POWERBROADCAST_SETTING.from_address(msg.lParam)
        if bytes(s.PowerSetting) != bytes(GUID_LIDSWITCH):
            return None
        return s.Data[0] == 0
else:
    def register_lid_notification(hwnd):
        return None

    def parse_power_message(ptr):
        return None


class WinLidGuard:
    """Koruma açıkken Windows'un 'kapak kapanınca uyu' davranışını geçici olarak kapatır, sonra geri yükler."""

    @staticmethod
    def _read():
        out = _run(["powercfg", "/q", "SCHEME_CURRENT", "SUB_BUTTONS", "LIDACTION"])
        vals = re.findall(r"0x([0-9a-fA-F]{8})", out)
        if len(vals) < 2:
            return None
        return [int(vals[-2], 16), int(vals[-1], 16)]

    @staticmethod
    def _write(ac, dc):
        _run(["powercfg", "/setacvalueindex", "SCHEME_CURRENT", "SUB_BUTTONS", "LIDACTION", str(ac)])
        _run(["powercfg", "/setdcvalueindex", "SCHEME_CURRENT", "SUB_BUTTONS", "LIDACTION", str(dc)])
        _run(["powercfg", "/setactive", "SCHEME_CURRENT"])

    @classmethod
    def enable(cls, cfg):
        if not IS_WIN:
            return
        orig = cls._read()
        if orig is None:
            return
        if not cfg["saved_lidaction"]:
            cfg["saved_lidaction"] = orig
        cls._write(0, 0)

    @classmethod
    def restore(cls, cfg):
        if not IS_WIN:
            return
        saved = cfg["saved_lidaction"]
        if saved:
            cls._write(saved[0], saved[1])
            cfg["saved_lidaction"] = None


# ---------------------------------------------------------------- telefon bildirimi (ntfy)
def _enc(s: str) -> str:
    return "=?UTF-8?B?" + base64.b64encode(s.encode("utf-8")).decode() + "?="


def _ssl_ctx():
    try:
        import certifi
        return ssl.create_default_context(cafile=certifi.where())
    except Exception:
        return ssl.create_default_context()


def send_ntfy(server, topic, title, message, photo_path=None, timeout=20):
    url = server.rstrip("/") + "/" + urllib.parse.quote(topic.strip())
    headers = {"Title": _enc(title), "Priority": "urgent", "Tags": "rotating_light"}
    if photo_path:
        with open(photo_path, "rb") as f:
            data = f.read()
        headers["Filename"] = "ihlal.jpg"
        headers["Message"] = _enc(message)
        method = "PUT"
    else:
        data = message.encode("utf-8")
        method = "POST"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=timeout, context=_ssl_ctx()) as r:
        return r.status
