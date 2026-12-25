#!/bin/bash
cd "$(dirname "$0")"
if ! command -v python3 >/dev/null 2>&1; then
  echo "[HATA] Python yüklü değil. https://www.python.org/downloads/ adresinden kurun, sonra tekrar çalıştırın."
  open https://www.python.org/downloads/
  read -p "Kapatmak için Enter'a basın"
  exit 1
fi
echo "Gerekli paketler yükleniyor (ilk seferde 1-3 dakika sürebilir)..."
python3 -m pip install -r requirements.txt || { echo "[HATA] Paketler yüklenemedi."; read -p "Enter"; exit 1; }
python3 main.py || echo "[HATA] Program bir hatayla kapandı. Yukarıdaki mesajı gönderin."
read -p "Kapatmak için Enter'a basın"
