# PyInstaller derleme dosyası — Windows (.exe) ve macOS (.app)
#   pyinstaller NOVAGuard.spec --noconfirm
import sys
from PyInstaller.utils.hooks import collect_data_files

datas = collect_data_files("cv2", includes=["data/*.xml"])
icon_win = "assets/icon.ico"
icon_mac = "assets/icon.icns"

a = Analysis(
    ["main.py"],
    pathex=["."],
    datas=datas,
    hiddenimports=["PySide6.QtMultimedia"],
    excludes=["tkinter", "matplotlib", "PySide6.QtWebEngineCore", "PySide6.Qt3DCore", "PySide6.QtQuick"],
)
pyz = PYZ(a.pure)

exe = EXE(
    pyz, a.scripts, [],
    exclude_binaries=True,
    name="NOVA Guard",
    console=False,
    icon=icon_win if sys.platform == "win32" else None,
)
coll = COLLECT(exe, a.binaries, a.datas, name="NOVA Guard")

if sys.platform == "darwin":
    app = BUNDLE(
        coll,
        name="NOVA Guard.app",
        icon=icon_mac,
        bundle_identifier="com.sametsahin.novaguard",
        info_plist={
            "CFBundleDisplayName": "NOVA Guard",
            "CFBundleShortVersionString": "1.0.0",
            "LSMinimumSystemVersion": "12.0",
            "NSHighResolutionCapable": True,
            "NSCameraUsageDescription": "NOVA Guard, koruma açıkken hareketi algılamak ve davetsiz misafirin fotoğrafını çekmek için kamerayı kullanır.",
            "NSAppleEventsUsageDescription": "Alarm sırasında sistem sesini açmak için gereklidir.",
        },
    )
