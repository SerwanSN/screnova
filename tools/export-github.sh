#!/bin/bash
# Build the public release artifacts for Screnova:
#   dist/Screnova-win64-v1.0.zip  (runtime package, also inside dist/Screnova)
#   dist/SHA256SUMS.txt           (checksum of the release zip)
#   dist/Screnova-github/         (clean source tree ready to push to GitHub)
set -e
export PATH="/ucrt64/bin:$PATH"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

VERSION="1.0"
ZIPNAME="Screnova-win64-v${VERSION}.zip"

echo "==> 1/3 Packaging runtime (dist/Screnova)"
bash "$ROOT/tools/package-dist.sh"

echo "==> 2/3 Creating release zip + SHA-256"
rm -f "dist/$ZIPNAME" "dist/SHA256SUMS.txt"
(
    cd "$ROOT/dist"
    powershell.exe -NoProfile -ExecutionPolicy Bypass -Command \
        "Compress-Archive -Path 'Screnova' -DestinationPath '$ZIPNAME' -CompressionLevel Optimal -Force"
    sha256sum "$ZIPNAME" > SHA256SUMS.txt
)

echo "==> 3/3 Preparing GitHub export (dist/Screnova-github)"
EXP="$ROOT/dist/Screnova-github"
if [ -d "$EXP" ]; then
    # Keep the git repository (.git) between exports; refresh everything else.
    find "$EXP" -mindepth 1 -maxdepth 1 ! -name '.git' -exec rm -rf {} +
else
    mkdir -p "$EXP"
fi
cp README.md CHANGELOG.md PUBLISHING.md PRIVACY.md NOTICE LICENSE THIRD-PARTY-NOTICES.md .gitignore "$EXP/"
cp tools/README-AR.txt tools/README-EN.txt "$EXP/"
cp -r licenses docs "$EXP/"

cp -r host "$EXP/host"
rm -rf "$EXP/host/build"

cp -r ui "$EXP/ui"

cp -r tools "$EXP/tools"

cp -r scrcpy "$EXP/scrcpy"
rm -rf "$EXP/scrcpy/.git" "$EXP/scrcpy/build-win64" "$EXP/scrcpy/build"

# Only the vendor files needed to build/package (no downloaded archives or extra tools).
mkdir -p "$EXP/vendor/platform-tools" "$EXP/vendor/scrcpy-official/dll" "$EXP/vendor/webview2"
cp vendor/platform-tools/adb.exe vendor/platform-tools/AdbWinApi.dll \
   vendor/platform-tools/AdbWinUsbApi.dll vendor/platform-tools/NOTICE.txt \
   vendor/platform-tools/source.properties "$EXP/vendor/platform-tools/"
cp vendor/scrcpy-official/dll/*.dll "$EXP/vendor/scrcpy-official/dll/"
cp -r vendor/webview2/include vendor/webview2/x64 "$EXP/vendor/webview2/"

find "$EXP" -name '__pycache__' -type d -prune -exec rm -rf {} + 2>/dev/null || true
find "$EXP" -name '*.pyc' -delete 2>/dev/null || true

echo "GitHub export: $EXP"
du -sh "$EXP"
echo "Release zip: dist/$ZIPNAME"
ls -la "dist/$ZIPNAME" "dist/SHA256SUMS.txt"
cat "dist/SHA256SUMS.txt"
