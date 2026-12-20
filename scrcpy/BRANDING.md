# Screnova fork of scrcpy 5.1

This repository is a lightly modified fork of [scrcpy v5.1](https://github.com/Genymobile/scrcpy)
used as the mirroring engine of **Screnova** (the launcher lives in `../host/` + `../ui/`).

## Changes vs. upstream v5.1

- `app/src/brand.h` — brand name and custom version (`Screnova 1.0`).
- `app/src/main.c` — startup banner shows the Screnova version and upstream base
  (modified by Screnova, 2026).
- `app/scrcpy-windows.rc` — Windows version resources rebranded; icon replaced
  (modified by Screnova, 2026).
- `app/data/icon.ico` — new application icon.

Everything else (protocol, CLI, client logic, server) is untouched.

## Important: protocol version

`meson.build` still says `version: '5.1'` on purpose. The client sends
`SCRCPY_VERSION` to the server and the prebuilt `scrcpy-server` v5.1 checks
that it equals `"5.1"` (`Options.java`: `clientVersion.equals(BuildConfig.VERSION_NAME)`).
Changing the meson version would break compatibility with the prebuilt server.
The brand/version (`SCRCPY_BRAND_VERSION` in `brand.h`) is only used for display.

## Build (Windows, MSYS2 UCRT64)

From the project root (with MSYS2 installed, e.g. `D:\dev\msys64`):

```bash
# required packages
pacman -S --needed mingw-w64-ucrt-x86_64-{gcc,pkgconf,meson,ninja,sdl3,ffmpeg,libusb,make}

# build client with the prebuilt server next to the executable
meson setup build-win64 --buildtype=release --strip -Db_lto=true \
    -Dprebuilt_server=scrcpy-server -Dportable=true
ninja -C build-win64
```

Helper scripts in `../tools/` automate the build and packaging:
`build-client.sh`, `build-host.sh`, `package-dist.sh`.

The launcher (`Screnova.exe`) is a native Win32 host that renders `../ui/`
(HTML/CSS/JS) through the Microsoft Edge WebView2 Runtime and drives
`scrcpy.exe` / `adb.exe` without any console window.

The final `dist/Screnova/` folder uses the six runtime DLLs
(`SDL3.dll`, `avcodec-63.dll`, `avformat-63.dll`, `avutil-61.dll`,
`swresample-7.dll`, `libusb-1.0.dll`) from the official scrcpy v5.1 Windows
release (same versions as built here: FFmpeg 63.24.100 / SDL 3.4.22 /
libusb 1.0.30) so the package stays ~29 MB instead of ~150 MB with MSYS2's
full FFmpeg stack.

## License

Apache-2.0, same as upstream. Original work © Romain Vimont / Genymobile.
