@echo off
chcp 65001 >nul
cd /d "%~dp0"
title NOVA Guard

if not exist "main.py" (
    echo [HATA] main.py bulunamadi.
    echo ZIP dosyasini once klasore cikartin: sag tik - "Tumunu ayikla"
    echo Sonra cikan klasordeki calistir_windows.bat dosyasina cift tiklayin.
    pause
    exit /b
)

set PY=
where py >nul 2>nul && set PY=py
if not defined PY ( where python >nul 2>nul && set PY=python )
if defined PY (
    %PY% --version >nul 2>nul || set PY=
)
if not defined PY (
    echo [HATA] Bilgisayarda Python yuklu degil.
    echo.
    echo 1. https://www.python.org/downloads/ adresinden Python'u indirin
    echo 2. Kurulumun ILK ekraninda "Add python.exe to PATH" kutusunu ISARETLEYIN
    echo 3. Kurulum bitince bu dosyaya tekrar cift tiklayin
    echo.
    start https://www.python.org/downloads/
    pause
    exit /b
)

echo Python bulundu:
%PY% --version
echo.
echo Gerekli paketler yukleniyor (ilk seferde 1-3 dakika surebilir)...
%PY% -m pip install --upgrade pip --quiet
%PY% -m pip install -r requirements.txt
if errorlevel 1 (
    echo.
    echo [HATA] Paketler yuklenemedi. Internet baglantinizi kontrol edin.
    echo Yukaridaki hata mesajinin ekran goruntusunu gonderin.
    pause
    exit /b
)

echo.
echo NOVA Guard baslatiliyor...
%PY% main.py
if errorlevel 1 (
    echo.
    echo [HATA] Program bir hatayla kapandi. Yukaridaki mesajin ekran goruntusunu gonderin.
)
pause
