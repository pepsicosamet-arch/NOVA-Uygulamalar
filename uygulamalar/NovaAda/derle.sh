#!/usr/bin/env bash
# Windows yardımcısını derler (Git Bash, .NET Framework derleyicisi ve Windows SDK gerekir). Kullanım: bash derle.sh <hedef.exe>
set -e; cd "$(dirname "$0")"; F=/c/Windows/Microsoft.NET/Framework64/v4.0.30319
W=$(ls -d "/c/Program Files (x86)/Windows Kits/10/UnionMetadata/"10.*/Windows.winmd | sort -V | tail -1)
R=$(ls "/c/Program Files (x86)/Reference Assemblies/Microsoft/Framework/.NETFramework/"v4.*/Facades/System.Runtime.dll | sort -V | tail -1)
echo "winmd: $W"; echo "facade: $R"
MSYS2_ARG_CONV_EXCL='*' "$F/csc.exe" -nologo -optimize+ -target:winexe -platform:x64 -out:"$(cygpath -w "$1")" -r:"$(cygpath -w "$W")" -r:"$(cygpath -w "$R")" -r:"$(cygpath -w "$F/System.Runtime.WindowsRuntime.dll")" \
  -r:System.Management.dll -r:System.Web.Extensions.dll -r:System.Drawing.dll Yardimci.cs
