#!/usr/bin/env bash
# Ortak dosyaları programın klasörüyle birleştirir: araclar/kur.sh NovaKapak hedef-klasör
set -e; d="$(cd "$(dirname "$0")/.." && pwd)/uygulamalar"; mkdir -p "$2/ortak"; cp -r "$d/NovaOrtak/." "$2/ortak/"; cp -r "$d/$1/." "$2/"
