#!/bin/bash
set -e
export PATH="/ucrt64/bin:$PATH"
cd "$(dirname "$0")/../scrcpy"
rm -rf build-win64
meson setup build-win64 \
    --buildtype=release \
    --strip \
    -Db_lto=true \
    -Dprebuilt_server=scrcpy-server \
    -Dportable=true
ninja -C build-win64
echo "Built: $(pwd)/build-win64/app/scrcpy.exe"
