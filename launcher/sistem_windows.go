package main

import (
	"errors"
	"os"
	"os/exec"
	"path/filepath"
	"syscall"
	"unsafe"
)

func gizli(ad string, a ...string) *exec.Cmd {
	c := exec.Command(ad, a...)
	c.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: 0x08000000}
	return c
}

func pencereAc(adres, profil string) error {
	var aday []string
	for _, e := range []string{"ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA"} {
		if d := os.Getenv(e); d != "" {
			aday = append(aday, filepath.Join(d, `Microsoft\Edge\Application\msedge.exe`), filepath.Join(d, `Google\Chrome\Application\chrome.exe`))
		}
	}
	for _, p := range aday {
		if _, err := os.Stat(p); err == nil {
			return exec.Command(p, "--app="+adres, "--window-size=1180,800", "--user-data-dir="+profil, "--no-first-run", "--no-default-browser-check").Start()
		}
	}
	return errors.New("Edge ya da Chrome bulunamadı")
}

func baslat(p string) error {
	c := exec.Command(p)
	c.Dir = filepath.Dir(p)
	return c.Start()
}
func klasorAc(d string) error {
	if err := os.MkdirAll(d, 0o755); err != nil {
		return err
	}
	return exec.Command("explorer.exe", d).Start()
}

// tarayicidaAc adresi kullanıcının kendi varsayılan tarayıcısında açar (WhatsApp oturumu oradadır).
func tarayicidaAc(a string) error {
	return exec.Command("rundll32.exe", "url.dll,FileProtocolHandler", a).Start()
}

func ps(betik, hedef, ad string) error {
	c := gizli("powershell.exe", "-NoProfile", "-NonInteractive", "-Command", betik)
	c.Env = append(os.Environ(), "NOVA_HEDEF="+hedef, "NOVA_AD="+ad)
	return c.Run()
}

const kis = `$s=(New-Object -ComObject WScript.Shell).CreateShortcut($l);$s.TargetPath=$env:NOVA_HEDEF;$s.WorkingDirectory=Split-Path $env:NOVA_HEDEF;$s.Save()`

func kisayol(hedef, ad string, sil bool) error {
	b := `$ErrorActionPreference='Stop';$d=Join-Path ([Environment]::GetFolderPath('Programs')) 'NOVA';$l=Join-Path $d ($env:NOVA_AD+'.lnk');`
	if sil {
		return ps(b+`if(Test-Path -LiteralPath $l){Remove-Item -LiteralPath $l}`, "", ad)
	}
	return ps(b+`New-Item -ItemType Directory -Force $d|Out-Null;`+kis, hedef, ad)
}
func masaustuKisayolu(hedef, ad string) error {
	return ps(`$ErrorActionPreference='Stop';$l=Join-Path ([Environment]::GetFolderPath('Desktop')) ($env:NOVA_AD+'.lnk');`+kis, hedef, ad)
}

func hata(s string) {
	m, _ := syscall.UTF16PtrFromString(s)
	t, _ := syscall.UTF16PtrFromString("NOVA Launcher")
	_, _, _ = syscall.NewLazyDLL("user32.dll").NewProc("MessageBoxW").Call(0, uintptr(unsafe.Pointer(m)), uintptr(unsafe.Pointer(t)), 0x10)
}
