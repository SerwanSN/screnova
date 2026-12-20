#!/bin/bash
set -e
cd "$(dirname "$0")/.."
ROOT="$(pwd)"
mkdir -p host/build/manifest
cd host
windres -O coff -i host.rc -o build/host_res.o
# Build our own default-manifest.o so it shadows MSYS2's DPI-unaware default
# manifest that the GCC specs automatically inject at link time.
windres -O coff -i manifest.rc -o build/manifest/default-manifest.o
gcc -O2 -Wall -Wextra -municode -mwindows \
    -DUNICODE -D_UNICODE -D_WIN32_WINNT=0x0A00 -DWINVER=0x0A00 \
    -isystem "$ROOT/vendor/webview2/include" \
    -finput-charset=UTF-8 -fexec-charset=UTF-8 -fwide-exec-charset=UTF-16LE \
    main.c build/host_res.o -o build/Screnova.exe \
    -L "$ROOT/host/build/manifest" \
    -static -lole32 -luuid -lshell32 -lshlwapi -luser32 -lgdi32 -ladvapi32 -ldwmapi
echo "Built: $ROOT/host/build/Screnova.exe"
ls -la build/Screnova.exe
