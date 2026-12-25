"""Tam ekran koruma ekranı: uyarı tabelası, geri sayım, PIN girişi, alarm."""

from PySide6.QtCore import Qt, QTimer, Signal
from PySide6.QtGui import QColor, QLinearGradient, QPainter
from PySide6.QtWidgets import QGridLayout, QLabel, QPushButton, QVBoxLayout, QWidget

from .config import APP_NAME
from .widgets import ACCENT, DANGER, MUTED, WARN, ShieldWidget

MODES = {
    # mod: (kalkan rengi, sembol, arka plan üst, arka plan alt)
    "arming": (ACCENT, "lock", "#0a1428", "#04070e"),
    "armed": (ACCENT, "lock", "#0a1428", "#04070e"),
    "warning": (WARN, "alert", "#2a1a04", "#0b0602"),
    "alarm": (DANGER, "alert", "#3a0707", "#120202"),
}


class ProtectionScreen(QWidget):
    pin_submitted = Signal(str)
    activity = Signal()

    def __init__(self, pin_len: int, primary=True):
        super().__init__(None, Qt.Window | Qt.FramelessWindowHint | Qt.WindowStaysOnTopHint)
        self.setWindowTitle(APP_NAME)
        self.setMouseTracking(True)
        self.setFocusPolicy(Qt.StrongFocus)
        self.setCursor(Qt.ArrowCursor)
        self.pin_len = pin_len
        self.primary = primary
        self.buf = ""
        self.mode = "arming"
        self._anchor = None
        self._flash = False

        root = QVBoxLayout(self)
        root.setAlignment(Qt.AlignCenter)
        root.setSpacing(10)

        self.shield = ShieldWidget(190)
        root.addWidget(self.shield, 0, Qt.AlignHCenter)

        self.title = QLabel()
        self.title.setAlignment(Qt.AlignCenter)
        self.title.setStyleSheet("color:white;font-size:40px;font-weight:800;")
        root.addWidget(self.title)

        self.sub = QLabel()
        self.sub.setAlignment(Qt.AlignCenter)
        self.sub.setWordWrap(True)
        self.sub.setFixedWidth(780)
        self.sub.setMinimumHeight(60)
        self.sub.setStyleSheet("color:#c9d3e6;font-size:19px;")
        root.addWidget(self.sub, 0, Qt.AlignHCenter)

        self.count = QLabel()
        self.count.setAlignment(Qt.AlignCenter)
        self.count.setStyleSheet("color:white;font-size:86px;font-weight:900;")
        root.addWidget(self.count)

        self.dots = QLabel()
        self.dots.setAlignment(Qt.AlignCenter)
        self.dots.setStyleSheet("color:white;font-size:34px;letter-spacing:10px;")
        root.addWidget(self.dots)

        self.hint = QLabel()
        self.hint.setAlignment(Qt.AlignCenter)
        self.hint.setStyleSheet("color:%s;font-size:15px;" % MUTED)
        root.addWidget(self.hint)

        self.pad = QWidget()
        grid = QGridLayout(self.pad)
        grid.setSpacing(12)
        keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "✓"]
        for i, k in enumerate(keys):
            b = QPushButton(k)
            b.setFixedSize(84, 70)
            b.setFocusPolicy(Qt.NoFocus)
            b.setCursor(Qt.PointingHandCursor)
            b.setStyleSheet(
                "QPushButton{background:rgba(255,255,255,0.08);color:white;border:1px solid rgba(255,255,255,0.18);"
                "border-radius:18px;font-size:28px;font-weight:700;}"
                "QPushButton:pressed{background:rgba(255,255,255,0.25);}")
            b.clicked.connect(lambda _=False, key=k: self._pad_key(key))
            grid.addWidget(b, i // 3, i % 3)
        root.addWidget(self.pad, 0, Qt.AlignHCenter)

        self.footer = QLabel("🛡  %s ile korunuyor" % APP_NAME)
        self.footer.setAlignment(Qt.AlignCenter)
        self.footer.setStyleSheet("color:#5f6d88;font-size:13px;margin-top:18px;")
        root.addWidget(self.footer)

        for w in (self.title, self.sub, self.count, self.dots, self.hint, self.footer):
            w.setAttribute(Qt.WA_TransparentForMouseEvents)

        self._flash_timer = QTimer(self)
        self._flash_timer.setInterval(420)
        self._flash_timer.timeout.connect(self._toggle_flash)
        self._hint_timer = QTimer(self)
        self._hint_timer.setSingleShot(True)
        self._hint_timer.timeout.connect(self._reset_hint)
        self._update_dots()

    # ------------------------------------------------------------ durum
    def set_mode(self, mode, title, sub, count=None):
        self.mode = mode
        color, symbol, _, _ = MODES[mode]
        self.shield.set_state(color, symbol)
        self.title.setText(title)
        self.sub.setText(sub)
        self.set_count(count)
        self.pad.setVisible(mode in ("warning", "alarm"))
        self._anchor = None
        if mode == "alarm":
            self._flash_timer.start()
        else:
            self._flash_timer.stop()
            self._flash = False
        self._reset_hint()
        self.update()

    def set_count(self, n):
        self.count.setVisible(n is not None)
        if n is not None:
            self.count.setText(str(n))

    def wrong_pin(self):
        self.hint.setText("Yanlış PIN")
        self.hint.setStyleSheet("color:%s;font-size:17px;font-weight:700;" % DANGER)
        self._hint_timer.start(1600)

    def _reset_hint(self):
        texts = {
            "arming": "Koruma başlamadan iptal etmek için PIN'inizi yazın.",
            "armed": "Sahibiyseniz PIN'inizi yazın.",
            "warning": "Siren çalmadan önce PIN'i girin.",
            "alarm": "Sireni susturmak için PIN'i girin.",
        }
        self.hint.setText(texts.get(self.mode, ""))
        self.hint.setStyleSheet("color:%s;font-size:15px;" % MUTED)

    def _toggle_flash(self):
        self._flash = not self._flash
        self.update()

    # ------------------------------------------------------------ PIN
    def _update_dots(self):
        filled = len(self.buf)
        self.dots.setText("●" * filled + "○" * max(0, self.pin_len - filled))

    def _add(self, d):
        self.buf += d
        self._update_dots()
        if len(self.buf) >= self.pin_len:
            self._submit()

    def _submit(self):
        pin, self.buf = self.buf, ""
        QTimer.singleShot(120, self._update_dots)
        self.pin_submitted.emit(pin)

    def _pad_key(self, k):
        if k == "⌫":
            self.buf = self.buf[:-1]
            self._update_dots()
        elif k == "✓":
            if self.buf:
                self._submit()
        else:
            self._add(k)

    def clear_pin(self):
        self.buf = ""
        self._update_dots()

    # ------------------------------------------------------------ olaylar
    def keyPressEvent(self, e):
        t = e.text()
        if t and t.isdigit() and len(t) == 1:
            self._add(t)
            return
        if e.key() == Qt.Key_Backspace:
            self.buf = self.buf[:-1]
            self._update_dots()
            return
        if e.key() in (Qt.Key_Return, Qt.Key_Enter):
            if self.buf:
                self._submit()
            return
        if self.mode == "armed":
            self.activity.emit()

    def mouseMoveEvent(self, e):
        if self.mode != "armed":
            return
        pos = e.position().toPoint()
        if self._anchor is None:
            self._anchor = pos
        elif (pos - self._anchor).manhattanLength() > 40:
            self.activity.emit()

    def mousePressEvent(self, e):
        if self.mode == "armed":
            self.activity.emit()

    def wheelEvent(self, e):
        if self.mode == "armed":
            self.activity.emit()

    def closeEvent(self, e):
        # koruma sırasında kapatılamaz; denetleyici hide() ile kapatır
        e.ignore()

    def paintEvent(self, _):
        p = QPainter(self)
        _, _, top, bottom = MODES[self.mode]
        if self.mode == "alarm" and self._flash:
            top, bottom = "#b91c1c", "#450a0a"
        g = QLinearGradient(0, 0, 0, self.height())
        g.setColorAt(0, QColor(top))
        g.setColorAt(1, QColor(bottom))
        p.fillRect(self.rect(), g)
