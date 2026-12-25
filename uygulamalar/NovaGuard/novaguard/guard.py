"""Alarm denetleyicisi: kurma → izleme → uyarı → siren → PIN ile kapatma."""
import threading
from datetime import datetime

from PySide6.QtCore import QObject, Qt, QTimer, QUrl, Signal
from PySide6.QtGui import QGuiApplication
from PySide6.QtMultimedia import QSoundEffect

from . import platform_utils as pu
from .config import APP_NAME, TRIGGER_NAMES, data_dir, photos_dir
from .protection import ProtectionScreen
from .sensors import CameraWatcher, SystemWatcher
from .sounds import ensure_sounds

def _infinite_loops() -> int:
    """QSoundEffect::Infinite (-2) değerini her PySide6 sürümünde düz sayı olarak döndürür."""
    v = getattr(QSoundEffect, "Infinite", None)
    if v is None:
        loop = getattr(QSoundEffect, "Loop", None)
        v = getattr(loop, "Infinite", -2) if loop else -2
    v = getattr(v, "value", v)
    try:
        return int(v)
    except Exception:
        return -2


INFINITE = _infinite_loops()


class Guard(QObject):
    state_changed = Signal(str)      # off, arming, armed, warning, alarm
    log = Signal(str)
    events_changed = Signal()

    def __init__(self, cfg):
        super().__init__()
        self.cfg = cfg
        self.state = "off"
        self.screens = []
        self.camera = None
        self.system = None
        self.reason = None
        self.wrong = 0
        self._count = 0
        self._event = None

        siren, beep = ensure_sounds(data_dir())
        self.siren = QSoundEffect(self)
        self.siren.setSource(QUrl.fromLocalFile(str(siren)))
        self.siren.setLoopCount(INFINITE)
        self.siren.setVolume(1.0)
        self.beep = QSoundEffect(self)
        self.beep.setSource(QUrl.fromLocalFile(str(beep)))
        self.beep.setVolume(1.0)

        self._tick = QTimer(self)
        self._tick.setInterval(1000)
        self._tick.timeout.connect(self._on_tick)
        self._keeper = QTimer(self)          # ekranı önde, sesi açık tut
        self._keeper.setInterval(1500)
        self._keeper.timeout.connect(self._keep)

        QGuiApplication.instance().applicationStateChanged.connect(self._app_state)

    # ================================================================ kurma
    def arm(self):
        if self.state != "off" or not self.cfg.has_pin:
            return False
        self.wrong = 0
        self.reason = None
        self._show_screens()
        pu.prevent_sleep(True)
        if self.cfg.trigger_on("lid"):
            pu.WinLidGuard.enable(self.cfg)
        self.camera = CameraWatcher(self.cfg)
        self.camera.triggered.connect(self.on_trigger)
        self.camera.status.connect(self.log.emit)
        self.camera.start()
        self._count = max(0, int(self.cfg["arm_delay"]))
        self._set_state("arming")
        self._each("set_mode", "arming", "Koruma başlıyor",
                   "Bilgisayarı yerine bırakın ve uzaklaşın.", self._count)
        if self._count == 0:
            self._go_armed()
        else:
            self._tick.start()
        self._keeper.start()
        return True

    def _go_armed(self):
        self._tick.stop()
        self._set_state("armed")
        self._each("set_mode", "armed", "Bu bilgisayar alarmla korunuyor",
                   "Lütfen dokunmayın. Hareket, kamera, kablo ve bağlantılar izleniyor. "
                   "Dokunulursa yüksek sesli siren çalar ve fotoğrafınız çekilir.")
        if self.camera:
            self.camera.set_detecting(True)
        self.system = SystemWatcher(self.cfg)
        self.system.triggered.connect(self.on_trigger)
        self.system.start()
        self.log.emit("Koruma aktif")

    # ================================================================ tetik
    def on_trigger(self, reason: str):
        if self.state != "armed" or not self.cfg.trigger_on(reason):
            return
        self.reason = reason
        name = TRIGGER_NAMES.get(reason, reason)
        self.log.emit("Tetiklendi: " + name)
        photo = self.take_photo("uyari")
        self._event = {"time": datetime.now().strftime("%d.%m.%Y %H:%M:%S"), "reason": name,
                       "photo": photo, "outcome": "Uyarıda PIN girildi"}
        if self.cfg["warning_enabled"] and int(self.cfg["warning_seconds"]) > 0:
            self._count = int(self.cfg["warning_seconds"])
            self._set_state("warning")
            self._each("set_mode", "warning", "Dokunma algılandı",
                       "Sebep: %s. Sahibiyseniz PIN'i girin, yoksa siren çalacak." % name, self._count)
            self.beep.play()
            self._tick.start()
        else:
            self.start_alarm()

    def start_alarm(self):
        self._tick.stop()
        self._set_state("alarm")
        name = TRIGGER_NAMES.get(self.reason, self.reason or "")
        self._each("set_mode", "alarm", "ALARM!",
                   "Hırsızlık girişimi algılandı (%s). Fotoğrafınız çekildi ve sahibine gönderildi." % name)
        if self.cfg["max_volume"]:
            pu.set_max_volume()
        self.siren.play()
        photo = self.take_photo("alarm") or (self._event or {}).get("photo")
        if self._event is not None:
            self._event["outcome"] = "Siren çaldı"
            if photo:
                self._event["photo"] = photo
        if self.cfg["ntfy_enabled"] and self.cfg["ntfy_topic"].strip():
            threading.Thread(target=self._notify, args=(name, photo), daemon=True).start()

    def _notify(self, name, photo):
        try:
            pu.send_ntfy(self.cfg["ntfy_server"], self.cfg["ntfy_topic"],
                         "%s ALARM" % APP_NAME,
                         "Bilgisayarınıza dokunuldu! Sebep: %s — %s" % (name, datetime.now().strftime("%H:%M:%S")),
                         photo)
        except Exception as e:
            self.log.emit("Bildirim gönderilemedi: %s" % e)

    # ================================================================ PIN
    def on_pin(self, pin: str):
        if self.cfg.check_pin(pin):
            self.disarm()
            return
        self._each("wrong_pin")
        if self.state == "armed":
            self.on_trigger("keyboard")       # yanlış PIN = kurcalama
        elif self.state == "warning":
            self.wrong += 1
            if self.wrong >= 3:
                self.start_alarm()

    def on_activity(self):
        self.on_trigger("keyboard")

    def disarm(self):
        prev = self.state
        self._tick.stop()
        self._keeper.stop()
        self.siren.stop()
        if self.camera:
            self.camera.stop()
            self.camera = None
        if self.system:
            self.system.stop()
            self.system = None
        pu.prevent_sleep(False)
        pu.WinLidGuard.restore(self.cfg)
        for s in self.screens:
            s.hide()
            s.deleteLater()
        self.screens = []
        if self._event and prev in ("warning", "alarm"):
            self.cfg.add_event(self._event)
            self.events_changed.emit()
        self._event = None
        self._set_state("off")
        self.log.emit("Koruma kapatıldı")

    # ================================================================ yardımcılar
    def take_photo(self, tag):
        if not self.camera:
            return None
        frame = self.camera.last_frame()
        if frame is None:
            return None
        try:
            import cv2
            ok, buf = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, 90])
            if not ok:
                return None
            path = photos_dir() / ("ihlal_%s_%s.jpg" % (datetime.now().strftime("%Y-%m-%d_%H-%M-%S"), tag))
            path.write_bytes(buf.tobytes())
            return str(path)
        except Exception:
            return None

    def _set_state(self, s):
        self.state = s
        self.state_changed.emit(s)

    def _each(self, method, *args):
        for s in self.screens:
            getattr(s, method)(*args)

    def _show_screens(self):
        app = QGuiApplication.instance()
        primary = app.primaryScreen()
        for scr in app.screens():
            w = ProtectionScreen(self.cfg["pin_len"], primary=(scr is primary))
            w.pin_submitted.connect(self.on_pin)
            w.activity.connect(self.on_activity)
            w.setGeometry(scr.geometry())
            w.showFullScreen()
            if w.windowHandle():
                w.windowHandle().setScreen(scr)
            self.screens.append(w)
        self._focus_primary()

    def _focus_primary(self):
        for s in self.screens:
            s.raise_()
        for s in self.screens:
            if s.primary:
                s.activateWindow()
                s.setFocus(Qt.OtherFocusReason)

    def _on_tick(self):
        self._count -= 1
        if self.state == "arming":
            if self._count <= 0:
                self._go_armed()
            else:
                self._each("set_count", self._count)
        elif self.state == "warning":
            if self._count <= 0:
                self.start_alarm()
            else:
                self._each("set_count", self._count)
                self.beep.play()

    def _keep(self):
        if self.state == "off":
            return
        self._focus_primary()
        if self.state == "alarm" and self.cfg["max_volume"]:
            pu.set_max_volume()

    def _app_state(self, st):
        # başka pencereye geçme (Alt+Tab / Cmd+Tab) = kurcalama
        if self.state == "armed" and st != Qt.ApplicationActive:
            self.on_trigger("keyboard")
