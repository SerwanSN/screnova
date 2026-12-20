# Third-party notices — Screnova 1.0

Screnova is built on open-source software. This file lists every third-party
component redistributed with (or required by) the Windows package, its license,
and where to obtain the corresponding source code. Full license texts are in the
[`licenses/`](licenses/) folder and are also included in every release package.

> Screnova itself is licensed under the **Apache License 2.0** (see `LICENSE`).
> Screnova is an independent project and is **not** affiliated with, sponsored by,
> or endorsed by Genymobile, the scrcpy authors, Google, Microsoft, IBM, or any
> other third party listed below. All trademarks belong to their respective owners.

## Summary

| Component | Version | License | Redistributed in package | Source / license |
|---|---|---|---|---|
| **scrcpy** (client & server) | 5.1 | Apache-2.0 | Modified client (`scrcpy.exe`), unmodified server (`scrcpy-server`) | https://github.com/Genymobile/scrcpy/tree/v5.1 · `licenses/Apache-2.0.txt` |
| **FFmpeg** (`avcodec-63.dll`, `avformat-63.dll`, `avutil-61.dll`, `swresample-7.dll`) | 9.1 branch (libavcodec 63.24.100, libavformat 63.16.100, libavutil 61.19.100) | LGPL-2.1+ (built without `--enable-gpl` / `--enable-version3`) | Unmodified DLLs from the official scrcpy v5.1 Windows release | https://ffmpeg.org/download.html · build flags: `scrcpy/app/deps/ffmpeg.sh` · `licenses/LGPL-2.1.txt` |
| **dav1d** (statically linked inside the official FFmpeg `avcodec` build) | bundled with FFmpeg 9.1 | ISC (BSD-2-Clause style) | Inside `avcodec-63.dll` | https://code.videolan.org/videolan/dav1d · `licenses/dav1d-COPYING.txt` |
| **SDL 3** (`SDL3.dll`) | 3.4.22 | zlib | Unmodified DLL from the official scrcpy v5.1 Windows release | https://github.com/libsdl-org/SDL · `licenses/SDL3-LICENSE.txt` |
| **libusb** (`libusb-1.0.dll`) | 1.0.30 | LGPL-2.1+ | Unmodified DLL from the official scrcpy v5.1 Windows release | https://github.com/libusb/libusb · `licenses/LGPL-2.1.txt` |
| **Android SDK Platform-Tools** (`adb.exe`, `AdbWinApi.dll`, `AdbWinUsbApi.dll`) | 37.0.3 | Apache-2.0 | Unmodified binaries from Google platform-tools | https://developer.android.com/tools/releases/platform-tools · `licenses/Apache-2.0.txt` · `licenses/platform-tools-NOTICE.txt` |
| **Microsoft Edge WebView2 SDK** (`WebView2Loader.dll`) | 1.0.4402.50 | Microsoft WebView2 SDK license (redistribution permitted) | Unmodified loader DLL | https://learn.microsoft.com/microsoft-edge/webview2/ · `licenses/WebView2-SDK-LICENSE.txt` · `licenses/WebView2-SDK-NOTICE.txt` |
| **Microsoft Edge WebView2 Runtime** | evergreen (system) | Microsoft license | **Not bundled** — required to be installed on the system (preinstalled with Microsoft Edge on Windows 10/11) | https://developer.microsoft.com/microsoft-edge/webview2/ |
| **IBM Plex Sans Arabic** (400/500/600/700) | Google Fonts | SIL Open Font License 1.1 | Unmodified WOFF2 subsets in `ui/fonts/` | https://github.com/google/fonts/tree/main/ofl/ibmplexsansarabic · `licenses/OFL-IBM-Plex-Sans-Arabic.txt` |
| **IBM Plex Mono** (400/500) | Google Fonts | SIL Open Font License 1.1 | Unmodified WOFF2 subsets in `ui/fonts/` | https://github.com/google/fonts/tree/main/ofl/ibmplexmono · `licenses/OFL-IBM-Plex-Mono.txt` |
| **Noto Sans Arabic** (variable 400–700, fallback for Urdu/Persian glyphs) | Google Fonts | SIL Open Font License 1.1 | Unmodified WOFF2 subsets in `ui/fonts/` | https://github.com/google/fonts/tree/main/ofl/notosansarabic · `licenses/OFL-Noto-Sans-Arabic.txt` |

## Notes on specific components

### scrcpy (Apache-2.0)
- Original: Copyright (C) Romain Vimont / Genymobile — https://github.com/Genymobile/scrcpy
- We distribute a **modified** client (`scrcpy.exe`) and the **unmodified** prebuilt
  `scrcpy-server` v5.1 binary. The list of changes is documented in
  `scrcpy/BRANDING.md` and in the Git history (`screnova` branch); modified source
  files carry a "Modified by Screnova" notice.
- The Apache-2.0 license text and attribution notices are retained (`LICENSE`,
  `licenses/Apache-2.0.txt`). No NOTICE file exists in upstream scrcpy v5.1.

### FFmpeg and libusb (LGPL-2.1+)
- The FFmpeg and libusb DLLs are **unmodified** binaries taken from the official
  scrcpy v5.1 Windows release. They are dynamically linked at runtime.
- In accordance with LGPL-2.1, the license text is included
  (`licenses/LGPL-2.1.txt`) and the corresponding source code is available from the
  upstream projects and the reproducible scrcpy build scripts:
  - FFmpeg 9.1: https://ffmpeg.org/download.html (build flags in `scrcpy/app/deps/ffmpeg.sh`)
  - libusb 1.0.30: https://github.com/libusb/libusb/releases
  - scrcpy dependency build scripts: https://github.com/Genymobile/scrcpy/tree/v5.1/app/deps

### Android SDK Platform-Tools (Apache-2.0)
- Unmodified binaries from Google's platform-tools package. The upstream
  `NOTICE.txt` is redistributed verbatim as `licenses/platform-tools-NOTICE.txt`.

### Microsoft Edge WebView2
- `WebView2Loader.dll` is redistributed under the Microsoft WebView2 SDK license.
- The **WebView2 Runtime** itself is a separate system component and is **not**
  included in this package; Screnova loads the Runtime already installed on the
  user's Windows 10/11 system (shipped with Microsoft Edge).

### Fonts (SIL OFL 1.1)
- The WOFF2 font files are unmodified subsets served by Google Fonts. The fonts are
  not sold separately. The OFL license text and copyright notices are included in
  `licenses/` and the font copyright information is embedded in each WOFF2 file.

## Promo / website link
The application contains a small promo card linking to **https://www.couponier.net**
(a project of the Screnova author). It is local static content: no tracking, no background
network requests, and the site opens in the user's default browser only when clicked.
The card is labelled "Ad"; closing it hides it for the rest of the current session, and it
stays hidden for 12 hours after relaunch before returning automatically. See `PRIVACY.md`.
