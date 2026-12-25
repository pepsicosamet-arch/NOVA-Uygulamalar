"""Ana pencere: kontrol paneli ve ayar sayfaları."""
import secrets
import sys
import threading
from pathlib import Path

from PySide6.QtCore import QSize, Qt, QTimer, QUrl, Signal
from PySide6.QtGui import QDesktopServices, QIcon, QPixmap
from PySide6.QtWidgets import (QDialog, QFrame, QGridLayout, QHBoxLayout, QLabel, QLineEdit,
                               QListWidget, QListWidgetItem, QMainWindow, QMessageBox, QPushButton, QSlider,
                               QSpinBox, QStackedWidget, QVBoxLayout, QWidget)

from . import platform_utils as pu
from .config import APP_NAME, APP_VERSION, DEVELOPER, TRIGGERS, photos_dir
from .guard import Guard
from .sensors import CameraWatcher
from .widgets import (ACCENT, DANGER, MUTED, OK, WARN, LevelBar, ShieldWidget, ToggleSwitch, make_app_pixmap)

IS_WIN = sys.platform == "win32"


# ---------------------------------------------------------------- yardımcılar
def card(title=None, subtitle=None):
    f = QFrame()
    f.setObjectName("card")
    lay = QVBoxLayout(f)
    lay.setContentsMargins(22, 18, 22, 18)
    lay.setSpacing(10)
    if title:
        t = QLabel(title)
        t.setObjectName("cardTitle")
        lay.addWidget(t)
    if subtitle:
        s = QLabel(subtitle)
        s.setObjectName("muted")
        s.setWordWrap(True)
        lay.addWidget(s)
    return f, lay


def page(title, subtitle):
    w = QWidget()
    lay = QVBoxLayout(w)
    lay.setContentsMargins(34, 28, 34, 28)
    lay.setSpacing(16)
    t = QLabel(title)
    t.setObjectName("pageTitle")
    s = QLabel(subtitle)
    s.setObjectName("muted")
    s.setWordWrap(True)
    lay.addWidget(t)
    lay.addWidget(s)
    return w, lay


class PinDialog(QDialog):
    """PIN belirleme / değiştirme."""

    def __init__(self, cfg, change=False, parent=None):
        super().__init__(parent)
        self.cfg = cfg
        self.change = change
        self.setWindowTitle("PIN değiştir" if change else "PIN belirle")
        self.setMinimumWidth(380)
        lay = QVBoxLayout(self)
        lay.setContentsMargins(26, 24, 26, 24)
        lay.setSpacing(10)
        head = QLabel("PIN değiştir" if change else "Önce bir PIN belirleyin")
        head.setObjectName("cardTitle")
        lay.addWidget(head)
        info = QLabel("Alarmı yalnızca bu PIN susturur. 4–8 haneli rakam kullanın. "
                      "PIN düz metin olarak saklanmaz, yalnızca şifrelenmiş özeti bilgisayarınızda tutulur.")
        info.setWordWrap(True)
        info.setObjectName("muted")
        lay.addWidget(info)
        self.old = self._field("Mevcut PIN") if change else None
        if self.old:
            lay.addWidget(self.old)
        self.p1 = self._field("Yeni PIN")
        self.p2 = self._field("Yeni PIN (tekrar)")
        lay.addWidget(self.p1)
        lay.addWidget(self.p2)
        self.err = QLabel()
        self.err.setStyleSheet("color:%s;" % DANGER)
        lay.addWidget(self.err)
        b = QPushButton("Kaydet")
        b.setObjectName("primary")
        b.clicked.connect(self._save)
        lay.addWidget(b)

    def _field(self, ph):
        e = QLineEdit()
        e.setPlaceholderText(ph)
        e.setEchoMode(QLineEdit.Password)
        e.setMaxLength(8)
        e.setInputMask("")
        return e

    def _save(self):
        if self.old and not self.cfg.check_pin(self.old.text()):
            self.err.setText("Mevcut PIN yanlış.")
            return
        a, b = self.p1.text(), self.p2.text()
        if not a.isdigit() or not 4 <= len(a) <= 8:
            self.err.setText("PIN 4–8 haneli ve yalnızca rakam olmalı.")
            return
        if a != b:
            self.err.setText("PIN'ler eşleşmiyor.")
            return
        self.cfg.set_pin(a)
        self.accept()


# ---------------------------------------------------------------- ana pencere
class MainWindow(QMainWindow):
    _notify_result = Signal(str)

    def __init__(self, cfg):
        super().__init__()
        self.cfg = cfg
        self.guard = Guard(cfg)
        self.guard.state_changed.connect(self._on_state)
        self.guard.log.connect(self._on_log)
        self.guard.events_changed.connect(self._load_events)
        self.preview_cam = None
        self._lid_registered = False
        self._notify_result.connect(lambda m: QMessageBox.information(self, APP_NAME, m))

        self.setWindowTitle(APP_NAME)
        self.resize(1100, 720)
        self.setMinimumSize(960, 640)

        central = QWidget()
        root = QHBoxLayout(central)
        root.setContentsMargins(0, 0, 0, 0)
        root.setSpacing(0)

        # --- kenar çubuğu
        side = QFrame()
        side.setObjectName("sidebar")
        side.setFixedWidth(240)
        sl = QVBoxLayout(side)
        sl.setContentsMargins(18, 22, 18, 18)
        brand = QHBoxLayout()
        logo = QLabel()
        logo.setPixmap(make_app_pixmap(84).scaled(42, 42, Qt.KeepAspectRatio, Qt.SmoothTransformation))
        brand.addWidget(logo)
        bt = QLabel("NOVA <span style='color:%s'>Guard</span>" % ACCENT)
        bt.setObjectName("brand")
        brand.addWidget(bt)
        brand.addStretch()
        sl.addLayout(brand)
        sl.addSpacing(18)
        self.nav = QListWidget()
        self.nav.setObjectName("nav")
        for text in ["🛡   Koruma", "⚡   Tetikleyiciler", "📷   Kamera Ayarı", "🔔   Telefon Bildirimi",
                     "⚙   Ayarlar", "🖼   Geçmiş", "ℹ   Hakkında"]:
            self.nav.addItem(QListWidgetItem(text))
        sl.addWidget(self.nav, 1)
        self.side_status = QLabel()
        self.side_status.setObjectName("muted")
        self.side_status.setWordWrap(True)
        sl.addWidget(self.side_status)
        ver = QLabel("v%s · %s" % (APP_VERSION, DEVELOPER))
        ver.setObjectName("tiny")
        sl.addWidget(ver)
        root.addWidget(side)

        self.stack = QStackedWidget()
        root.addWidget(self.stack, 1)
        self.setCentralWidget(central)

        self.stack.addWidget(self._page_home())
        self.stack.addWidget(self._page_triggers())
        self.stack.addWidget(self._page_camera())
        self.stack.addWidget(self._page_notify())
        self.stack.addWidget(self._page_settings())
        self.stack.addWidget(self._page_history())
        self.stack.addWidget(self._page_about())
        self.nav.currentRowChanged.connect(self._nav_changed)
        self.nav.setCurrentRow(0)
        self._refresh_home()

    # ============================================================ sayfa: koruma
    def _page_home(self):
        w, lay = page("Koruma", "Bilgisayarınızı kafede, kütüphanede ya da ofiste masada bırakırken korumayı başlatın. "
                                "Biri dokunursa siren çalar ve yalnızca sizin PIN'iniz susturur.")
        hero, hl = card()
        hero.setObjectName("hero")
        row = QHBoxLayout()
        self.home_shield = ShieldWidget(200)
        row.addWidget(self.home_shield)
        col = QVBoxLayout()
        col.setSpacing(8)
        self.home_state = QLabel()
        self.home_state.setObjectName("bigState")
        self.home_desc = QLabel()
        self.home_desc.setObjectName("muted")
        self.home_desc.setWordWrap(True)
        col.addStretch()
        col.addWidget(self.home_state)
        col.addWidget(self.home_desc)
        col.addSpacing(10)
        self.arm_btn = QPushButton("Korumayı Başlat")
        self.arm_btn.setObjectName("arm")
        self.arm_btn.setCursor(Qt.PointingHandCursor)
        self.arm_btn.clicked.connect(self._arm)
        col.addWidget(self.arm_btn, 0, Qt.AlignLeft)
        col.addStretch()
        row.addLayout(col, 1)
        hl.addLayout(row)
        lay.addWidget(hero)

        grid = QGridLayout()
        grid.setSpacing(14)
        self.check_labels = {}
        checks = [("pin", "PIN", "Alarmı susturacak PIN"),
                  ("cam", "Kamera ayarı", "Hareket ve yakınlık eşikleri"),
                  ("trig", "Tetikleyiciler", "Açık olan tetikleyiciler"),
                  ("ntfy", "Telefon bildirimi", "Alarmda fotoğraflı bildirim")]
        for i, (key, t, s) in enumerate(checks):
            c, cl = card()
            c.setObjectName("mini")
            title = QLabel(t)
            title.setObjectName("miniTitle")
            val = QLabel()
            val.setObjectName("miniVal")
            sub = QLabel(s)
            sub.setObjectName("tiny")
            cl.addWidget(title)
            cl.addWidget(val)
            cl.addWidget(sub)
            self.check_labels[key] = val
            grid.addWidget(c, i // 2, i % 2)
        lay.addLayout(grid)
        lay.addStretch()
        return w

    def _refresh_home(self):
        on = sum(1 for k, _, _ in TRIGGERS if self.cfg.trigger_on(k))
        set_ = lambda k, txt, ok: self.check_labels[k].setText(
            "<span style='color:%s'>%s</span>" % (OK if ok else WARN, txt))
        set_("pin", "✓ Ayarlı" if self.cfg.has_pin else "! Ayarlanmadı", self.cfg.has_pin)
        set_("cam", "✓ Ayarlandı" if self.cfg["calibrated"] else "! Önerilir", self.cfg["calibrated"])
        set_("trig", "%d / %d açık" % (on, len(TRIGGERS)), on > 0)
        n_on = self.cfg["ntfy_enabled"] and bool(self.cfg["ntfy_topic"].strip())
        set_("ntfy", "✓ Açık" if n_on else "Kapalı (isteğe bağlı)", n_on)
        if self.guard.state == "off":
            self.home_shield.set_state(MUTED, "off")
            self.home_state.setText("Koruma kapalı")
            self.home_desc.setText("Başlattığınızda %d saniye içinde uzaklaşın. Ardından ekranda bir uyarı tabelası "
                                   "görünür ve bilgisayar izlenir." % int(self.cfg["arm_delay"]))
            self.side_status.setText("● Koruma kapalı")

    # ============================================================ sayfa: tetikleyiciler
    def _page_triggers(self):
        w, lay = page("Tetikleyiciler", "Alarmı neyin başlatacağını seçin. Hepsinin açık kalması önerilir.")
        grid = QGridLayout()
        grid.setSpacing(14)
        icons = {"motion": "🎥", "proximity": "🙋", "power": "🔌", "lid": "💻", "usb": "🔗",
                 "keyboard": "⌨", "display": "🖥"}
        for i, (key, title, desc) in enumerate(TRIGGERS):
            c, cl = card()
            top = QHBoxLayout()
            t = QLabel("%s  %s" % (icons[key], title))
            t.setObjectName("cardTitle")
            top.addWidget(t)
            top.addStretch()
            sw = ToggleSwitch(self.cfg.trigger_on(key))
            sw.toggled.connect(lambda on, k=key: (self.cfg.set_trigger(k, on), self._refresh_home()))
            top.addWidget(sw)
            cl.addLayout(top)
            d = QLabel(desc)
            d.setObjectName("muted")
            d.setWordWrap(True)
            cl.addWidget(d)
            grid.addWidget(c, i // 2, i % 2)
        lay.addLayout(grid)
        note = QLabel("Not: Masaüstü bilgisayarlarda pil olmadığı için güç kablosu ve kapak tetikleyicisi çalışmaz.")
        note.setObjectName("tiny")
        lay.addWidget(note)
        lay.addStretch()
        return w

    # ============================================================ sayfa: kamera
    def _page_camera(self):
        w, lay = page("Kamera Ayarı", "Hareket ve yakınlık algılamasını ortamınıza göre ayarlayın. Kamera yalnızca "
                                      "koruma açıkken ve bu sayfada test ederken kullanılır.")
        row = QHBoxLayout()
        row.setSpacing(16)
        left, ll = card()
        self.preview = QLabel("Kamera kapalı")
        self.preview.setAlignment(Qt.AlignCenter)
        self.preview.setFixedSize(480, 360)
        self.preview.setObjectName("preview")
        ll.addWidget(self.preview)
        ctr = QHBoxLayout()
        ctr.addWidget(QLabel("Kamera:"))
        self.cam_idx = QSpinBox()
        self.cam_idx.setRange(0, 5)
        self.cam_idx.setValue(int(self.cfg["camera_index"]))
        self.cam_idx.valueChanged.connect(lambda v: self.cfg.__setitem__("camera_index", v))
        ctr.addWidget(self.cam_idx)
        ctr.addStretch()
        self.cam_btn = QPushButton("Kamerayı Başlat")
        self.cam_btn.setObjectName("primary")
        self.cam_btn.clicked.connect(self._toggle_preview)
        ctr.addWidget(self.cam_btn)
        ll.addLayout(ctr)
        self.cam_status = QLabel()
        self.cam_status.setObjectName("tiny")
        ll.addWidget(self.cam_status)
        row.addWidget(left)

        right, rl = card("Ayar adımları")
        steps = QLabel(
            "1. Bilgisayarı normal kullandığınız yere koyun ve kamerayı başlatın.\n\n"
            "2. Bilgisayarı hafifçe kaldırın ya da kaydırın: <b>Hareket</b> çubuğu kırmızı çizgiyi geçmeli.\n\n"
            "3. Yüzünüzü kameraya yaklaştırın: <b>Yakınlık</b> çubuğu kırmızı çizgiyi geçmeli.\n\n"
            "4. Geçmiyorsa eşiği sola çekin. Hiçbir şey yapmadan da geçiyorsa sağa çekin.".replace("\n", "<br>"))
        steps.setWordWrap(True)
        steps.setObjectName("muted")
        rl.addWidget(steps)
        rl.addSpacing(6)
        self.bar_m = LevelBar()
        self.bar_p = LevelBar()
        self.sl_m = self._threshold_slider("motion_threshold", self.bar_m)
        self.sl_p = self._threshold_slider("proximity_threshold", self.bar_p)
        for label, bar, sl in (("Hareket", self.bar_m, self.sl_m), ("Yakınlık", self.bar_p, self.sl_p)):
            t = QLabel(label)
            t.setObjectName("miniTitle")
            rl.addWidget(t)
            rl.addWidget(bar)
            rl.addWidget(sl)
        rl.addStretch()
        save = QPushButton("Ayarı Kaydet")
        save.setObjectName("primary")
        save.clicked.connect(self._save_calibration)
        rl.addWidget(save)
        row.addWidget(right, 1)
        lay.addLayout(row)
        lay.addStretch()
        return w

    def _threshold_slider(self, key, bar):
        sl = QSlider(Qt.Horizontal)
        sl.setRange(10, 95)
        sl.setValue(int(self.cfg[key] * 100))
        bar.set_threshold(self.cfg[key])

        def changed(v):
            self.cfg.data[key] = v / 100.0
            bar.set_threshold(v / 100.0)
        sl.valueChanged.connect(changed)
        sl.sliderReleased.connect(self.cfg.save)
        return sl

    def _toggle_preview(self):
        if self.preview_cam:
            self._stop_preview()
            return
        if self.guard.state != "off":
            return
        self.preview_cam = CameraWatcher(self.cfg, preview=True)
        self.preview_cam.frame_ready.connect(lambda img: self.preview.setPixmap(QPixmap.fromImage(img)))
        self.preview_cam.levels.connect(lambda m, p: (self.bar_m.set_value(m), self.bar_p.set_value(p)))
        self.preview_cam.status.connect(self.cam_status.setText)
        self.preview_cam.finished.connect(self._preview_finished)
        self.preview_cam.start()
        self.cam_btn.setText("Kamerayı Durdur")

    def _stop_preview(self):
        if self.preview_cam:
            cam, self.preview_cam = self.preview_cam, None
            cam.stop()
        self._preview_finished()

    def _preview_finished(self):
        if self.preview_cam and self.preview_cam.isRunning():
            return
        self.preview_cam = None
        self.cam_btn.setText("Kamerayı Başlat")
        self.preview.setPixmap(QPixmap())
        self.preview.setText("Kamera kapalı")
        self.bar_m.set_value(0)
        self.bar_p.set_value(0)

    def _save_calibration(self):
        self.cfg["calibrated"] = True
        self.cfg.save()
        self._refresh_home()
        QMessageBox.information(self, APP_NAME, "Kamera ayarı kaydedildi.")

    # ============================================================ sayfa: bildirim
    def _page_notify(self):
        w, lay = page("Telefon Bildirimi", "Alarm çaldığında telefonunuza davetsiz misafirin fotoğrafıyla bildirim "
                                           "gelsin. Ücretsiz ntfy servisi kullanılır; hesap ya da üyelik gerekmez.")
        c, cl = card()
        top = QHBoxLayout()
        t = QLabel("Bildirimleri aç")
        t.setObjectName("cardTitle")
        top.addWidget(t)
        top.addStretch()
        sw = ToggleSwitch(self.cfg["ntfy_enabled"])
        sw.toggled.connect(lambda on: (self.cfg.__setitem__("ntfy_enabled", on), self._refresh_home()))
        top.addWidget(sw)
        cl.addLayout(top)
        form = QGridLayout()
        form.setHorizontalSpacing(12)
        form.addWidget(QLabel("Sunucu"), 0, 0)
        self.ntfy_server = QLineEdit(self.cfg["ntfy_server"])
        self.ntfy_server.editingFinished.connect(
            lambda: self.cfg.__setitem__("ntfy_server", self.ntfy_server.text().strip() or "https://ntfy.sh"))
        form.addWidget(self.ntfy_server, 0, 1, 1, 2)
        form.addWidget(QLabel("Konu (topic)"), 1, 0)
        self.ntfy_topic = QLineEdit(self.cfg["ntfy_topic"])
        self.ntfy_topic.setPlaceholderText("ör. novaguard-8f3k2x9q")
        self.ntfy_topic.editingFinished.connect(self._save_topic)
        form.addWidget(self.ntfy_topic, 1, 1)
        gen = QPushButton("Rastgele oluştur")
        gen.clicked.connect(self._gen_topic)
        form.addWidget(gen, 1, 2)
        cl.addLayout(form)
        test = QPushButton("Test bildirimi gönder")
        test.setObjectName("primary")
        test.clicked.connect(self._test_notify)
        cl.addWidget(test, 0, Qt.AlignLeft)
        lay.addWidget(c)

        h, hl = card("Nasıl kurulur?")
        steps = QLabel(
            "1. Telefonunuza <b>ntfy</b> uygulamasını kurun (App Store / Google Play, ücretsiz).<br>"
            "2. Yukarıda <b>Rastgele oluştur</b>'a basın ve konu adını kopyalayın.<br>"
            "3. ntfy uygulamasında <b>+</b> ile bu konuya abone olun.<br>"
            "4. <b>Test bildirimi gönder</b>'e basın; bildirim telefonunuza gelmeli.<br><br>"
            "<span style='color:%s'>Konu adı şifre gibidir: tahmin edilmesi zor bir ad kullanın ve kimseyle "
            "paylaşmayın.</span>" % WARN)
        steps.setWordWrap(True)
        steps.setObjectName("muted")
        hl.addWidget(steps)
        lay.addWidget(h)
        lay.addStretch()
        return w

    def _save_topic(self):
        self.cfg["ntfy_topic"] = self.ntfy_topic.text().strip()
        self._refresh_home()

    def _gen_topic(self):
        self.ntfy_topic.setText("novaguard-" + secrets.token_urlsafe(9).replace("_", "").replace("-", "").lower())
        self._save_topic()

    def _test_notify(self):
        self._save_topic()
        if not self.cfg["ntfy_topic"]:
            QMessageBox.warning(self, APP_NAME, "Önce bir konu adı girin.")
            return

        def work():
            try:
                pu.send_ntfy(self.cfg["ntfy_server"], self.cfg["ntfy_topic"], "%s test" % APP_NAME,
                             "Bildirimler çalışıyor. Alarmda buraya fotoğraf gelecek.")
                self._notify_result.emit("Test bildirimi gönderildi. Telefonunuzu kontrol edin.")
            except Exception as e:
                self._notify_result.emit("Gönderilemedi: %s" % e)
        threading.Thread(target=work, daemon=True).start()

    # ============================================================ sayfa: ayarlar
    def _page_settings(self):
        w, lay = page("Ayarlar", "PIN, uyarı aşaması ve ses ayarları.")
        c, cl = card("PIN", "Alarmı susturmanın tek yolu PIN'dir. Unutmayacağınız bir PIN seçin.")
        b = QPushButton("PIN'i değiştir")
        b.clicked.connect(self._change_pin)
        cl.addWidget(b, 0, Qt.AlignLeft)
        lay.addWidget(c)

        c, cl = card("Uyarı aşaması", "Dokunulduğunda siren hemen çalmaz; kısa bir geri sayım başlar. "
                                       "Süre bitmeden PIN girilirse siren hiç çalmaz.")
        r = QHBoxLayout()
        sw = ToggleSwitch(self.cfg["warning_enabled"])
        sw.toggled.connect(lambda on: self.cfg.__setitem__("warning_enabled", on))
        r.addWidget(sw)
        r.addWidget(QLabel("Açık"))
        r.addSpacing(30)
        r.addWidget(QLabel("Süre (sn):"))
        sp = QSpinBox()
        sp.setRange(3, 60)
        sp.setValue(int(self.cfg["warning_seconds"]))
        sp.valueChanged.connect(lambda v: self.cfg.__setitem__("warning_seconds", v))
        r.addWidget(sp)
        r.addStretch()
        cl.addLayout(r)
        lay.addWidget(c)

        c, cl = card("Başlatma gecikmesi", "Korumayı başlattıktan sonra uzaklaşmanız için verilen süre.")
        r = QHBoxLayout()
        r.addWidget(QLabel("Süre (sn):"))
        sp2 = QSpinBox()
        sp2.setRange(0, 120)
        sp2.setValue(int(self.cfg["arm_delay"]))
        sp2.valueChanged.connect(lambda v: (self.cfg.__setitem__("arm_delay", v), self._refresh_home()))
        r.addWidget(sp2)
        r.addStretch()
        cl.addLayout(r)
        lay.addWidget(c)

        c, cl = card("Siren", "Alarmda sistem sesi otomatik olarak sonuna kadar açılır ve sessiz mod kapatılır.")
        r = QHBoxLayout()
        sw2 = ToggleSwitch(self.cfg["max_volume"])
        sw2.toggled.connect(lambda on: self.cfg.__setitem__("max_volume", on))
        r.addWidget(sw2)
        r.addWidget(QLabel("Sesi sonuna kadar aç"))
        r.addSpacing(30)
        t = QPushButton("Sireni test et (2 sn)")
        t.clicked.connect(self._test_siren)
        r.addWidget(t)
        r.addStretch()
        cl.addLayout(r)
        lay.addWidget(c)
        lay.addStretch()
        return w

    def _change_pin(self):
        if PinDialog(self.cfg, change=self.cfg.has_pin, parent=self).exec():
            QMessageBox.information(self, APP_NAME, "PIN kaydedildi.")
            self._refresh_home()

    def _test_siren(self):
        self.guard.siren.play()
        QTimer.singleShot(2000, self.guard.siren.stop)

    # ============================================================ sayfa: geçmiş
    def _page_history(self):
        w, lay = page("Geçmiş", "Tetiklenen alarmlar ve çekilen fotoğraflar. Fotoğraflar yalnızca bilgisayarınızda "
                                "saklanır (bildirim açıksa telefonunuza da gönderilir).")
        top = QHBoxLayout()
        ob = QPushButton("Fotoğraf klasörünü aç")
        ob.clicked.connect(lambda: QDesktopServices.openUrl(QUrl.fromLocalFile(str(photos_dir()))))
        top.addWidget(ob)
        cb = QPushButton("Geçmişi temizle")
        cb.clicked.connect(self._clear_events)
        top.addWidget(cb)
        top.addStretch()
        lay.addLayout(top)
        self.events = QListWidget()
        self.events.setObjectName("events")
        self.events.setIconSize(QSize(120, 90))
        self.events.itemDoubleClicked.connect(self._open_event)
        lay.addWidget(self.events, 1)
        self._load_events()
        return w

    def _load_events(self):
        self.events.clear()
        evs = self.cfg["events"]
        if not evs:
            it = QListWidgetItem("Henüz alarm kaydı yok.")
            it.setFlags(Qt.NoItemFlags)
            self.events.addItem(it)
            return
        for ev in evs:
            it = QListWidgetItem("%s\nSebep: %s  ·  %s" % (ev.get("time"), ev.get("reason"), ev.get("outcome")))
            ph = ev.get("photo")
            if ph and Path(ph).exists():
                it.setIcon(QIcon(QPixmap(ph).scaled(120, 90, Qt.KeepAspectRatio, Qt.SmoothTransformation)))
                it.setData(Qt.UserRole, ph)
            self.events.addItem(it)

    def _open_event(self, item):
        ph = item.data(Qt.UserRole)
        if ph:
            QDesktopServices.openUrl(QUrl.fromLocalFile(ph))

    def _clear_events(self):
        self.cfg["events"] = []
        self._load_events()

    # ============================================================ sayfa: hakkında
    def _page_about(self):
        w, lay = page("Hakkında", "")
        c, cl = card()
        r = QHBoxLayout()
        logo = QLabel()
        logo.setPixmap(make_app_pixmap(192).scaled(96, 96, Qt.KeepAspectRatio, Qt.SmoothTransformation))
        r.addWidget(logo)
        info = QLabel("<div style='font-size:24px;font-weight:800'>%s</div>"
                      "<div style='color:%s'>Sürüm %s</div>"
                      "<div style='margin-top:6px'>Yapımcı, tasarımcı ve geliştirici: <b>%s</b></div>"
                      % (APP_NAME, MUTED, APP_VERSION, DEVELOPER))
        r.addWidget(info, 1)
        cl.addLayout(r)
        txt = QLabel(
            "NOVA Guard, dizüstü bilgisayarınızı gözetimsiz bıraktığınızda onu koruyan bir hırsızlık alarmıdır. "
            "Biri dokunduğunda siren çalar, fotoğrafı çekilir ve isterseniz telefonunuza bildirim gelir.<br><br>"
            "<b>Gizlilik:</b> Kamera yalnızca koruma açıkken kullanılır. Fotoğraflar bilgisayarınızda kalır; "
            "yalnızca telefon bildirimini açarsanız gönderilir. PIN düz metin olarak saklanmaz.<br><br>"
            "<span style='color:%s'>NOVA Guard caydırıcıdır, hırsızlığa karşı kesin bir garanti değildir. "
            "Değerli eşyalarınızı uzun süre gözetimsiz bırakmayın.</span>" % WARN)
        txt.setWordWrap(True)
        txt.setObjectName("muted")
        cl.addWidget(txt)
        lay.addWidget(c)
        lay.addStretch()
        return w

    # ============================================================ olaylar
    def _nav_changed(self, row):
        if row != 2 and self.preview_cam:
            self._stop_preview()
        self.stack.setCurrentIndex(row)

    def _arm(self):
        if not self.cfg.has_pin:
            if not PinDialog(self.cfg, parent=self).exec():
                return
        if self.preview_cam:
            self._stop_preview()
        self.guard.arm()

    def _on_state(self, s):
        if s == "off":
            self.showNormal()
            self.raise_()
            self.activateWindow()
            self._refresh_home()
            self.arm_btn.setEnabled(True)
        else:
            self.arm_btn.setEnabled(False)
            labels = {"arming": "● Başlıyor…", "armed": "● Koruma aktif", "warning": "● Uyarı!", "alarm": "● ALARM"}
            self.side_status.setText(labels.get(s, ""))

    def _on_log(self, msg):
        if self.guard.state == "off":
            self.side_status.setText(msg)

    # Windows: kapak kapanma bildirimi
    def showEvent(self, e):
        super().showEvent(e)
        if IS_WIN and not self._lid_registered:
            pu.register_lid_notification(int(self.winId()))
            self._lid_registered = True

    def nativeEvent(self, eventType, message):
        if IS_WIN:
            try:
                if bytes(eventType) == b"windows_generic_MSG":
                    closed = pu.parse_power_message(int(message))
                    if closed:
                        self.guard.on_trigger("lid")
            except Exception:
                pass
        return super().nativeEvent(eventType, message)

    def closeEvent(self, e):
        if self.guard.state != "off":
            e.ignore()
            return
        if self.preview_cam:
            self._stop_preview()
        pu.WinLidGuard.restore(self.cfg)
        e.accept()
