; Inno Setup betiği — Windows kurulum dosyası (NOVA-Guard-Setup.exe)
; Önce: pyinstaller NOVAGuard.spec   Sonra: iscc installer.iss

[Setup]
AppName=NOVA Guard
AppVersion=1.0.0
AppPublisher=Samet Şahin
DefaultDirName={autopf}\NOVA Guard
DefaultGroupName=NOVA Guard
OutputDir=dist
OutputBaseFilename=NOVA-Guard-Setup
SetupIconFile=assets\icon.ico
UninstallDisplayIcon={app}\NOVA Guard.exe
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
PrivilegesRequired=lowest

[Languages]
Name: "turkish"; MessagesFile: "compiler:Languages\Turkish.isl"

[Tasks]
Name: "desktopicon"; Description: "Masaüstüne kısayol oluştur"; GroupDescription: "Ek simgeler:"

[Files]
Source: "dist\NOVA Guard\*"; DestDir: "{app}"; Flags: recursesubdirs ignoreversion

[Icons]
Name: "{group}\NOVA Guard"; Filename: "{app}\NOVA Guard.exe"
Name: "{autodesktop}\NOVA Guard"; Filename: "{app}\NOVA Guard.exe"; Tasks: desktopicon

[Run]
Filename: "{app}\NOVA Guard.exe"; Description: "NOVA Guard'ı başlat"; Flags: nowait postinstall skipifsilent
