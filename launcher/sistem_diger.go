//go:build !windows

package main

import (
	"fmt"
	"os/exec"
)

func pencereAc(adres, _ string) error    { return exec.Command("xdg-open", adres).Start() }
func baslat(p string) error              { return exec.Command(p).Start() }
func klasorAc(d string) error            { return exec.Command("xdg-open", d).Start() }
func kisayol(_, _ string, _ bool) error  { return nil }
func masaustuKisayolu(_, _ string) error { return nil }
func hata(s string)                      { fmt.Println(s) }
func tarayicidaAc(a string) error        { return exec.Command("xdg-open", a).Start() }
