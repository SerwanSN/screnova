#!/bin/bash
set -e
export PATH="/ucrt64/bin:$PATH"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

CLIENT="scrcpy/build-win64/app/scrcpy.exe"
HOST="host/build/Screnova.exe"
DEPS="$ROOT/vendor/scrcpy-official/dll"
[ -f "$CLIENT" ] || { echo "Missing $CLIENT (run build-client.sh first)"; exit 1; }
[ -f "$HOST" ] || { echo "Missing $HOST (run build-host.sh first)"; exit 1; }

DIST="$ROOT/dist/Screnova"
# Stop an ADB server that may have been started from the previous dist (it locks adb.exe on Windows).
if [ -x "$DIST/adb.exe" ]; then "$DIST/adb.exe" kill-server >/dev/null 2>&1 || true; sleep 0.5; fi
rm -rf "$DIST"
mkdir -p "$DIST/ui/fonts" "$DIST/ui/img"

cp "$HOST" "$DIST/Screnova.exe"
cp "$ROOT/vendor/webview2/x64/WebView2Loader.dll" "$DIST/WebView2Loader.dll"
cp "$ROOT/ui/index.html" "$ROOT/ui/style.css" "$ROOT/ui/app.js" "$ROOT/ui/fonts.css" "$DIST/ui/"
cp "$ROOT"/ui/fonts/*.woff2 "$DIST/ui/fonts/"
cp "$ROOT"/ui/img/* "$DIST/ui/img/"

cp "$CLIENT" "$DIST/scrcpy.exe"
cp scrcpy/scrcpy-server "$DIST/scrcpy-server"
cp scrcpy/app/data/scrcpy.png "$DIST/scrcpy.png"
cp scrcpy/app/data/disconnected.png "$DIST/disconnected.png"
cp vendor/platform-tools/adb.exe "$DIST/"
cp vendor/platform-tools/AdbWinApi.dll "$DIST/"
cp vendor/platform-tools/AdbWinUsbApi.dll "$DIST/"
cp scrcpy/LICENSE "$DIST/LICENSE.txt"
cp "$ROOT/NOTICE" "$DIST/NOTICE.txt"
cp "$ROOT/THIRD-PARTY-NOTICES.md" "$DIST/THIRD-PARTY-NOTICES.md"
cp "$ROOT/PRIVACY.md" "$DIST/PRIVACY.md"
mkdir -p "$DIST/licenses"
cp "$ROOT"/licenses/* "$DIST/licenses/"

# Runtime libraries (same set as the official scrcpy v5.1 Windows release).
for dll in SDL3.dll avcodec-63.dll avformat-63.dll avutil-61.dll swresample-7.dll libusb-1.0.dll; do
    cp "$DEPS/$dll" "$DIST/$dll"
done

# Docs
cp "$ROOT/tools/README-AR.txt" "$DIST/README-AR.txt"
cp "$ROOT/tools/README-EN.txt" "$DIST/README-EN.txt"

echo "Packaged into: $DIST"
du -sh "$DIST"
