@echo off
chcp 65001 >nul
cd /d "%~dp0"
title NOVA Guard - EXE olusturuluyor

if not exist "main.py" (
    echo [HATA] Once ZIP'i klasore cikartin, sonra bu dosyayi oradan calistirin.
    pause
    exit /b
)

set PY=
where py >nul 2>nul && set PY=py
if not defined PY ( where python >nul 2>nul && set PY=python )
if not defined PY (
    echo [HATA] Python bulunamadi. Once calistir_windows.bat dosyasini calistirin.
    pause
    exit /b
)

echo ================================================
echo   NOVA Guard EXE olusturuluyor (3-6 dakika)
echo ================================================
echo.
echo [1/3] Paketler hazirlaniyor...
%PY% -m pip install -r requirements.txt pyinstaller --quiet
if errorlevel 1 (
    echo [HATA] Paketler yuklenemedi. Internet baglantisini kontrol edin.
    pause
    exit /b
)

echo [2/3] EXE derleniyor, lutfen bekleyin...
if exist build rmdir /s /q build
if exist "dist\NOVA Guard.exe" del /q "dist\NOVA Guard.exe"
%PY% -m PyInstaller --noconfirm --clean --onefile --windowed ^
    --name "NOVA Guard" ^
    --icon "assets\icon.ico" ^
    --collect-data cv2 ^
    --hidden-import PySide6.QtMultimedia ^
    --exclude-module tkinter --exclude-module matplotlib ^
    main.py
if not exist "dist\NOVA Guard.exe" (
    echo.
    echo [HATA] EXE olusturulamadi. Yukaridaki mesajin ekran goruntusunu gonderin.
    pause
    exit /b
)

echo [3/3] EXE masaustune kopyalaniyor...
copy /y "dist\NOVA Guard.exe" "%USERPROFILE%\Desktop\NOVA Guard.exe" >nul
copy /y "dist\NOVA Guard.exe" "NOVA Guard.exe" >nul

echo.
echo ================================================
echo   HAZIR!  Masaustunde: NOVA Guard.exe
echo ================================================
echo Bu tek dosyayi istediginiz bilgisayara kopyalayip calistirabilirsiniz,
echo Python gerekmez.
explorer /select,"%USERPROFILE%\Desktop\NOVA Guard.exe"
pause
