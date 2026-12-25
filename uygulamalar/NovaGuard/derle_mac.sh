#!/bin/bash
# Kullanım: chmod +x derle_mac.sh && ./derle_mac.sh
set -e
cd "$(dirname "$0")"
python3 -m pip install -r requirements.txt pyinstaller
pyinstaller NOVAGuard.spec --noconfirm
echo "Hazır: dist/NOVA Guard.app  →  Uygulamalar klasörüne sürükleyin."
