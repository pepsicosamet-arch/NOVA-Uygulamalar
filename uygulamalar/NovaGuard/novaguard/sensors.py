"""Tetikleyiciler: kamera (hareket + yakınlık) ve sistem (güç, kapak, USB, harici ekran)."""
import math
import os
import sys
import threading
import time

from PySide6.QtCore import QObject, QThread, QTimer, Signal
from PySide6.QtGui import QGuiApplication, QImage

from . import platform_utils as pu

IS_WIN = sys.platform == "win32"
IS_MAC = sys.platform == "darwin"


class CameraWatcher(QThread):
    levels = Signal(float, float)      # hareket, yakınlık (0..1, eşik üstü = alarm)
    frame_ready = Signal(QImage)       # yalnızca önizleme modunda
    status = Signal(str)
    triggered = Signal(str)

    SETTLE_SECONDS = 2.5

    def __init__(self, cfg, preview=False):
        super().__init__()
        self.cfg = cfg
        self.preview = preview
        self._running = True
        self._detect = False
        self._lock = threading.Lock()
        self._last = None
        self._fired = False
        self.settled = False

    # -- dış kontrol
    def stop(self):
        self._running = False
        self.wait(4000)

    def set_detecting(self, on: bool):
        self._detect = on
        self._fired = False
        self.settled = False

    def last_frame(self):
        with self._lock:
            return None if self._last is None else self._last.copy()

    # -- iş parçacığı
    def run(self):
        try:
            import cv2
            import numpy as np
        except Exception as e:  # pragma: no cover
            self.status.emit("OpenCV yüklenemedi: %s" % e)
            return

        idx = int(self.cfg["camera_index"])
        backend = cv2.CAP_DSHOW if IS_WIN else (cv2.CAP_AVFOUNDATION if IS_MAC else cv2.CAP_ANY)
        cap = cv2.VideoCapture(idx, backend)
        if not cap.isOpened():
            cap = cv2.VideoCapture(idx)
        if not cap.isOpened():
            self.status.emit("Kamera açılamadı. İzin verildiğinden ve başka programın kullanmadığından emin olun.")
            return
        cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
        cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
        self.status.emit("Kamera açık")

        cascade = cv2.CascadeClassifier(os.path.join(cv2.data.haarcascades, "haarcascade_frontalface_default.xml"))
        hann = cv2.createHanningWindow((320, 240), cv2.CV_32F)
        prev = None
        motion_s = 0.0
        prox_s = 0.0
        still_since = None
        ref_bright = None
        over_m = over_p = 0
        fails = 0
        n = 0

        while self._running:
            ok, frame = cap.read()
            if not ok or frame is None:
                fails += 1
                if fails > 60:
                    self.status.emit("Kamera görüntüsü alınamıyor")
                    fails = 0
                time.sleep(0.05)
                continue
            fails = 0
            n += 1
            with self._lock:
                self._last = frame

            small = cv2.resize(frame, (320, 240))
            gray = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY)
            g = np.float32(cv2.GaussianBlur(gray, (5, 5), 0))
            bright = float(gray.mean())

            # Hareket: tüm sahnenin kayması (faz korelasyonu) + değişen piksel oranı.
            # Arkada yürüyen insanlar sahneyi kaydırmaz; bilgisayar oynarsa tüm görüntü kayar.
            m = 0.0
            if prev is not None:
                (dx, dy), _resp = cv2.phaseCorrelate(prev, g, hann)
                shift = math.hypot(dx, dy)
                frac = float((cv2.absdiff(prev, g) > 30).mean())
                m = max(min(shift / 5.0, 1.5), frac * 1.2)
            prev = g
            motion_s = 0.55 * motion_s + 0.45 * m

            # Yakınlık: en büyük yüzün genişliği (her 3 karede bir)
            if n % 3 == 0 and not cascade.empty():
                faces = cascade.detectMultiScale(gray, 1.2, 5, minSize=(28, 28))
                p = max((w for (_x, _y, w, _h) in faces), default=0) / 320.0 / 0.45
                prox_s = 0.5 * prox_s + 0.5 * min(p, 1.5)

            self.levels.emit(min(motion_s, 1.5), min(prox_s, 1.5))

            if self.preview:
                view = cv2.cvtColor(cv2.resize(frame, (480, 360)), cv2.COLOR_BGR2RGB)
                img = QImage(view.data, 480, 360, 480 * 3, QImage.Format_RGB888).copy()
                self.frame_ready.emit(img)

            if self._detect and not self._fired:
                now = time.monotonic()
                if not self.settled:
                    # sahne oturana kadar bekle (yanlış alarmı önler)
                    if motion_s < 0.12:
                        still_since = still_since or now
                        if now - still_since >= self.SETTLE_SECONDS:
                            self.settled = True
                            ref_bright = bright
                            over_m = over_p = 0
                            self.status.emit("Sahne sabitlendi — izleniyor")
                    else:
                        still_since = None
                else:
                    t = self.cfg["triggers"]
                    over_m = over_m + 1 if motion_s > self.cfg["motion_threshold"] else 0
                    over_p = over_p + 1 if prox_s > self.cfg["proximity_threshold"] else 0
                    covered = ref_bright is not None and ref_bright > 25 and bright < ref_bright * 0.3
                    if t.get("motion", True) and (over_m >= 3 or covered):
                        self._fired = True
                        self.triggered.emit("motion")
                    elif t.get("proximity", True) and over_p >= 3:
                        self._fired = True
                        self.triggered.emit("proximity")

            time.sleep(0.02)

        cap.release()


class SystemWatcher(QObject):
    """Güç kablosu, kapak, USB ve harici ekran değişimlerini izler."""
    triggered = Signal(str)

    def __init__(self, cfg):
        super().__init__()
        self.cfg = cfg
        self._timer = QTimer(self)
        self._timer.setInterval(400)
        self._timer.timeout.connect(self._tick)
        self._pending = set()
        self._plock = threading.Lock()
        self._alive = False
        self._thread = None
        self._power = None
        self._screens = 0

    def start(self):
        self._power = pu.power_plugged()
        app = QGuiApplication.instance()
        self._screens = len(app.screens())
        app.screenAdded.connect(self._on_screen)
        app.screenRemoved.connect(self._on_screen)
        self._alive = True
        self._thread = threading.Thread(target=self._bg, daemon=True)
        self._thread.start()
        self._timer.start()

    def stop(self):
        self._alive = False
        self._timer.stop()
        app = QGuiApplication.instance()
        try:
            app.screenAdded.disconnect(self._on_screen)
            app.screenRemoved.disconnect(self._on_screen)
        except Exception:
            pass

    def _push(self, reason):
        with self._plock:
            self._pending.add(reason)

    def _on_screen(self, *_):
        self._push("display")

    def _bg(self):
        usb_base = pu.usb_snapshot()
        last_usb = time.monotonic()
        while self._alive:
            if IS_MAC:
                if pu.mac_lid_closed():
                    self._push("lid")
            if time.monotonic() - last_usb > 3.0:
                last_usb = time.monotonic()
                snap = pu.usb_snapshot()
                if snap is not None:
                    if usb_base is None:
                        usb_base = snap
                    elif snap != usb_base:
                        self._push("usb")
                        usb_base = snap
            time.sleep(0.3)

    def _tick(self):
        p = pu.power_plugged()
        if p is not None and self._power is not None and p != self._power:
            self._push("power")
        self._power = p
        with self._plock:
            pending, self._pending = self._pending, set()
        for reason in pending:
            if self.cfg.trigger_on(reason):
                self.triggered.emit(reason)
