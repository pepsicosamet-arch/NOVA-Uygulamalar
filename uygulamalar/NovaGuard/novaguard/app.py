"""Uygulama girişi: tema, tek kopya kilidi, ilk kurulum."""
import sys

from PySide6.QtCore import QLockFile
from PySide6.QtWidgets import QApplication, QMessageBox

from . import platform_utils as pu
from .config import APP_NAME, Config, data_dir
from .main_window import MainWindow, PinDialog
from .widgets import ACCENT, ACCENT2, BG, BORDER, MUTED, PANEL, PANEL2, TEXT, make_app_icon

QSS = f"""
* {{ font-family: "Segoe UI", "SF Pro Text", "Helvetica Neue", Arial; font-size: 14px; color: {TEXT}; }}
QMainWindow, QDialog, QStackedWidget > QWidget {{ background: {BG}; }}
#sidebar {{ background: #0a101d; border-right: 1px solid {BORDER}; }}
#brand {{ font-size: 21px; font-weight: 800; }}
#nav {{ background: transparent; border: none; outline: none; }}
#nav::item {{ padding: 11px 12px; border-radius: 10px; margin: 2px 0; color: #b8c3d9; }}
#nav::item:hover {{ background: {PANEL2}; }}
#nav::item:selected {{ background: qlineargradient(x1:0,y1:0,x2:1,y2:0, stop:0 rgba(34,211,238,0.22), stop:1 rgba(99,102,241,0.10));
                       color: white; border: 1px solid rgba(34,211,238,0.35); }}
#pageTitle {{ font-size: 28px; font-weight: 800; }}
#muted {{ color: {MUTED}; line-height: 140%; }}
#tiny {{ color: #5f6d88; font-size: 12px; }}
#card, #mini {{ background: {PANEL}; border: 1px solid {BORDER}; border-radius: 16px; }}
#hero {{ background: qlineargradient(x1:0,y1:0,x2:1,y2:1, stop:0 #0f1a33, stop:1 #0a0f1c); border: 1px solid #22385f; border-radius: 20px; }}
#cardTitle {{ font-size: 17px; font-weight: 700; }}
#miniTitle {{ color: {MUTED}; font-size: 13px; font-weight: 600; }}
#miniVal {{ font-size: 18px; font-weight: 700; }}
#bigState {{ font-size: 30px; font-weight: 800; }}
#card QLabel, #mini QLabel, #hero QLabel {{ background: transparent; }}
QPushButton {{ background: {PANEL2}; border: 1px solid {BORDER}; border-radius: 10px; padding: 9px 16px; }}
QPushButton:hover {{ border-color: {ACCENT}; }}
QPushButton:disabled {{ color: #556; }}
#primary {{ background: qlineargradient(x1:0,y1:0,x2:1,y2:0, stop:0 {ACCENT}, stop:1 {ACCENT2}); color: #04101a; font-weight: 700; border: none; }}
#arm {{ background: qlineargradient(x1:0,y1:0,x2:1,y2:0, stop:0 {ACCENT}, stop:1 {ACCENT2}); color: #04101a;
        font-size: 18px; font-weight: 800; border: none; border-radius: 14px; padding: 16px 34px; }}
#arm:disabled {{ background: #1c2740; color: #6b7894; }}
QLineEdit, QSpinBox {{ background: #0b1222; border: 1px solid {BORDER}; border-radius: 9px; padding: 8px 10px; }}
QLineEdit:focus, QSpinBox:focus {{ border-color: {ACCENT}; }}
#preview {{ background: #050913; border: 1px solid {BORDER}; border-radius: 12px; color: {MUTED}; }}
#events {{ background: {PANEL}; border: 1px solid {BORDER}; border-radius: 14px; padding: 6px; }}
#events::item {{ padding: 10px; border-bottom: 1px solid {BORDER}; }}
QSlider::groove:horizontal {{ height: 6px; background: #1c2740; border-radius: 3px; }}
QSlider::handle:horizontal {{ background: white; width: 18px; margin: -6px 0; border-radius: 9px; }}
QSlider::sub-page:horizontal {{ background: {ACCENT}; border-radius: 3px; }}
QMessageBox {{ background: {PANEL}; }}
QScrollBar:vertical {{ background: transparent; width: 10px; }}
QScrollBar::handle:vertical {{ background: #24324f; border-radius: 5px; }}
"""


def run():
    app = QApplication(sys.argv)
    app.setApplicationName(APP_NAME)
    app.setOrganizationName("NOVA")
    app.setWindowIcon(make_app_icon())
    app.setStyleSheet(QSS)
    app.setQuitOnLastWindowClosed(True)

    lock = QLockFile(str(data_dir() / "app.lock"))
    if not lock.tryLock(100):
        QMessageBox.information(None, APP_NAME, "%s zaten çalışıyor." % APP_NAME)
        return 0

    cfg = Config()
    pu.WinLidGuard.restore(cfg)       # önceki oturum çöktüyse kapak ayarını geri yükle

    win = MainWindow(cfg)
    win.show()
    if not cfg.has_pin:
        PinDialog(cfg, parent=win).exec()
        win._refresh_home()
    code = app.exec()
    lock.unlock()
    return code
