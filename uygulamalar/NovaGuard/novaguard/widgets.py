"""Özel çizilmiş arayüz parçaları: kalkan, anahtar, seviye çubuğu, uygulama simgesi."""
from PySide6.QtCore import QPointF, QRectF, Qt, QSize
from PySide6.QtGui import (QColor, QIcon, QLinearGradient, QPainter, QPainterPath, QPen, QPixmap,
                           QRadialGradient)
from PySide6.QtWidgets import QAbstractButton, QWidget

BG = "#070b14"
PANEL = "#0f1626"
PANEL2 = "#141d31"
BORDER = "#1f2b44"
ACCENT = "#22d3ee"
ACCENT2 = "#6366f1"
OK = "#22c55e"
WARN = "#f59e0b"
DANGER = "#ef4444"
TEXT = "#e6ebf5"
MUTED = "#8a97b0"


def shield_path(r: QRectF) -> QPainterPath:
    x, y, w, h = r.x(), r.y(), r.width(), r.height()
    cx = x + w / 2
    p = QPainterPath()
    p.moveTo(cx, y)
    p.lineTo(x + w, y + h * 0.17)
    p.lineTo(x + w, y + h * 0.46)
    p.cubicTo(x + w, y + h * 0.76, cx + w * 0.22, y + h * 0.92, cx, y + h)
    p.cubicTo(cx - w * 0.22, y + h * 0.92, x, y + h * 0.76, x, y + h * 0.46)
    p.lineTo(x, y + h * 0.17)
    p.closeSubpath()
    return p


def draw_symbol(p: QPainter, r: QRectF, symbol: str, color=QColor("white")):
    cx, cy = r.center().x(), r.center().y()
    s = min(r.width(), r.height())
    pen = QPen(color, max(2.0, s * 0.07), Qt.SolidLine, Qt.RoundCap, Qt.RoundJoin)
    p.setPen(pen)
    p.setBrush(Qt.NoBrush)
    if symbol == "check":
        path = QPainterPath(QPointF(cx - s * 0.2, cy + s * 0.02))
        path.lineTo(cx - s * 0.05, cy + s * 0.17)
        path.lineTo(cx + s * 0.22, cy - s * 0.13)
        p.drawPath(path)
    elif symbol == "lock":
        body = QRectF(cx - s * 0.19, cy - s * 0.03, s * 0.38, s * 0.3)
        p.drawArc(QRectF(cx - s * 0.12, cy - s * 0.25, s * 0.24, s * 0.4), 0, 180 * 16)
        p.drawLine(QPointF(cx - s * 0.12, cy - s * 0.05), QPointF(cx - s * 0.12, cy - s * 0.03))
        p.drawLine(QPointF(cx + s * 0.12, cy - s * 0.05), QPointF(cx + s * 0.12, cy - s * 0.03))
        p.setBrush(color)
        p.drawRoundedRect(body, s * 0.04, s * 0.04)
    elif symbol == "alert":
        p.drawLine(QPointF(cx, cy - s * 0.2), QPointF(cx, cy + s * 0.06))
        p.setBrush(color)
        p.drawEllipse(QPointF(cx, cy + s * 0.2), s * 0.035, s * 0.035)
    elif symbol == "off":
        p.drawLine(QPointF(cx - s * 0.16, cy - s * 0.16), QPointF(cx + s * 0.16, cy + s * 0.16))


class ShieldWidget(QWidget):
    def __init__(self, size=150, parent=None):
        super().__init__(parent)
        self.setFixedSize(size, size)
        self.color = QColor(MUTED)
        self.symbol = "off"
        self.setAttribute(Qt.WA_TransparentForMouseEvents)

    def set_state(self, color: str, symbol: str):
        self.color = QColor(color)
        self.symbol = symbol
        self.update()

    def paintEvent(self, _):
        p = QPainter(self)
        p.setRenderHint(QPainter.Antialiasing)
        r = QRectF(self.rect())
        glow = QRadialGradient(r.center(), r.width() / 2)
        c = QColor(self.color)
        c.setAlpha(70)
        glow.setColorAt(0, c)
        glow.setColorAt(1, QColor(0, 0, 0, 0))
        p.setPen(Qt.NoPen)
        p.setBrush(glow)
        p.drawEllipse(r)
        sr = r.adjusted(r.width() * 0.22, r.height() * 0.16, -r.width() * 0.22, -r.height() * 0.16)
        g = QLinearGradient(sr.topLeft(), sr.bottomRight())
        g.setColorAt(0, self.color.lighter(125))
        g.setColorAt(1, self.color.darker(160))
        p.setBrush(g)
        p.setPen(QPen(self.color.lighter(150), 2))
        p.drawPath(shield_path(sr))
        draw_symbol(p, sr.adjusted(0, -sr.height() * 0.04, 0, -sr.height() * 0.04), self.symbol)


class ToggleSwitch(QAbstractButton):
    def __init__(self, checked=False, parent=None):
        super().__init__(parent)
        self.setCheckable(True)
        self.setChecked(checked)
        self.setCursor(Qt.PointingHandCursor)
        self.setFixedSize(48, 26)

    def sizeHint(self):
        return QSize(48, 26)

    def paintEvent(self, _):
        p = QPainter(self)
        p.setRenderHint(QPainter.Antialiasing)
        on = self.isChecked()
        p.setPen(Qt.NoPen)
        p.setBrush(QColor(ACCENT if on else "#2a3650"))
        p.drawRoundedRect(QRectF(self.rect()), 13, 13)
        p.setBrush(QColor("white"))
        x = self.width() - 23 if on else 3
        p.drawEllipse(QRectF(x, 3, 20, 20))


class LevelBar(QWidget):
    """0..1 arası seviye, kırmızı çizgi = eşik. Eşiği geçince kırmızıya döner."""

    def __init__(self, parent=None):
        super().__init__(parent)
        self.value = 0.0
        self.threshold = 0.5
        self.setMinimumHeight(22)

    def set_value(self, v):
        self.value = max(0.0, min(1.0, v))
        self.update()

    def set_threshold(self, t):
        self.threshold = t
        self.update()

    def paintEvent(self, _):
        p = QPainter(self)
        p.setRenderHint(QPainter.Antialiasing)
        r = QRectF(self.rect()).adjusted(1, 1, -1, -1)
        p.setPen(QPen(QColor(BORDER), 1))
        p.setBrush(QColor("#0b1222"))
        p.drawRoundedRect(r, 8, 8)
        over = self.value >= self.threshold
        fill = QRectF(r.x(), r.y(), r.width() * self.value, r.height())
        g = QLinearGradient(fill.topLeft(), fill.topRight())
        g.setColorAt(0, QColor(ACCENT2 if not over else WARN))
        g.setColorAt(1, QColor(ACCENT if not over else DANGER))
        p.setPen(Qt.NoPen)
        p.setBrush(g)
        if fill.width() > 2:
            p.drawRoundedRect(fill, 8, 8)
        x = r.x() + r.width() * self.threshold
        p.setPen(QPen(QColor(DANGER), 3))
        p.drawLine(QPointF(x, r.y() - 1), QPointF(x, r.bottom() + 1))


def make_app_pixmap(size=256) -> QPixmap:
    pm = QPixmap(size, size)
    pm.fill(Qt.transparent)
    p = QPainter(pm)
    p.setRenderHint(QPainter.Antialiasing)
    r = QRectF(0, 0, size, size).adjusted(size * 0.04, size * 0.04, -size * 0.04, -size * 0.04)
    bg = QLinearGradient(r.topLeft(), r.bottomRight())
    bg.setColorAt(0, QColor("#111b33"))
    bg.setColorAt(1, QColor("#050811"))
    p.setPen(QPen(QColor("#22385f"), size * 0.012))
    p.setBrush(bg)
    p.drawRoundedRect(r, size * 0.22, size * 0.22)
    sr = r.adjusted(size * 0.22, size * 0.17, -size * 0.22, -size * 0.17)
    g = QLinearGradient(sr.topLeft(), sr.bottomRight())
    g.setColorAt(0, QColor(ACCENT))
    g.setColorAt(1, QColor(ACCENT2))
    p.setPen(Qt.NoPen)
    p.setBrush(g)
    p.drawPath(shield_path(sr))
    draw_symbol(p, sr.adjusted(0, -sr.height() * 0.03, 0, -sr.height() * 0.03), "lock")
    p.end()
    return pm


def make_app_icon() -> QIcon:
    icon = QIcon()
    for s in (16, 32, 64, 128, 256, 512):
        icon.addPixmap(make_app_pixmap(s))
    return icon
