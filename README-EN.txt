Screnova 1.0 — Android mirroring with a modern interface
=========================================================

A custom build based on scrcpy v5.1 (https://github.com/Genymobile/scrcpy).
GUI: a lightweight native Win32 host + a local HTML/CSS/JS interface rendered by the
Microsoft Edge WebView2 Runtime built into Windows — no console, no Electron, no internet.

Highlights
----------
* Pro interface with no console: dark "Midnight Glass" + light themes, animated aurora
  background, frosted glass cards, frameless window with drag/resize/maximize/minimize,
  and crisp rendering on 125%/150% displays (full PerMonitorV2 DPI awareness).
* 7 full languages with a language picker menu (globe button): العربية, English, اردو,
  Bahasa Indonesia, Türkçe, فارسی, Français — with automatic RTL for Arabic, Urdu and
  Persian and a bundled Noto Sans Arabic fallback so every Urdu/Persian glyph renders.
* One-click "Quick setup" wireless wizard: runs tcpip 5555 over USB, reads the phone IP
  automatically (wlan0 with an ip route fallback), connects, discovers and selects the
  wireless device.
* Android 11+ support (Wireless debugging): pair with address + pairing code (adb pair),
  then the connect port is auto-discovered via mDNS (or entered manually as a fallback).
* "Restart ADB server" button (kill-server + start-server) inside the wizard.
* Quality presets (Smooth / Balanced / High quality / Custom), max size, bitrate, FPS and
  codec (H.264 / H.265 / AV1 depending on phone support).
* Screen recording to a safe MKV file with a red REC badge and live timer; a green success
  message and a toast with "Open folder" (selects the file in Explorer) when saved.
* Colorized session log (INFO/WARN/ERROR/commands) with auto-scroll, a renderer chip
  (D3D11VA • 720×1488), smart colored in-log alerts and toast notifications.
* Modern Windows folder picker for the recording folder; settings saved per user.
* Local promo card for Couponier (www.couponier.net) labelled "Ad": closing it with ×
  hides it for the rest of the current session, and on later launches it stays hidden for
  12 hours, then returns automatically. The site opens only when "Visit website" is clicked.
* Legal compliance files included in the package: LICENSE.txt, NOTICE.txt,
  THIRD-PARTY-NOTICES.md, PRIVACY.md and the licenses/ folder (Apache-2.0, LGPL-2.1 for
  FFmpeg & libusb, zlib for SDL3, OFL for fonts, platform-tools NOTICE, WebView2 SDK terms).
* Privacy: no data collection and no background network access; all settings are local.

Requirements
------------
* Windows 10 or 11 (64-bit).
* Microsoft Edge WebView2 Runtime — preinstalled with Edge on virtually every Windows PC.
  If it is missing, the app shows a message with the official download link.
* Android 5.0 or newer.
* USB cable (or Wi-Fi) with Developer options > USB debugging enabled.
* Accept the "Allow USB debugging" prompt on the phone the first time.

Quick start
-----------
1. Run Screnova.exe (use this instead of launching scrcpy.exe directly).
2. Connect the phone; it appears automatically in the "Connected device" list with a Ready chip.
3. Pick a quality preset (Smooth / Balanced / High quality / Custom) and tweak fields if needed.
4. Tick the options you want (audio, stay awake, recording, ...).
5. Click "Start mirroring". The phone window opens and you can control it with mouse & keyboard.
6. To stop safely, click "Stop" (or close the phone window) and wait for the session to end.

Wireless (Wi-Fi)
----------------
Easiest way: click the "Quick setup" button next to the Wireless box:
* All versions (best for Android 10 and older): connect the phone via USB, then press
  "Enable wireless & connect" in section 1 — the app runs tcpip 5555, reads the IP and
  connects automatically. No commands to type.
* Android 11+: enable Wireless debugging on the phone, copy the "pairing address" and
  "pairing code" into section 2 and press Pair. The connect address is auto-discovered
  via mDNS when possible; otherwise enter the IP:port shown on the main Wireless debugging
  screen and press Connect.
* A "Restart ADB server" button is available at the bottom of the wizard.

Manual way (still available):
1. Phone and PC must be on the same network.
2. Android 10 and older: connect once over USB and run  adb tcpip 5555  then unplug.
   Android 11+: enable "Wireless debugging" in Developer options.
3. Find the phone IP (Settings > About phone > Status, or the wireless debugging screen).
4. Type it in the "Wireless" box, e.g. 192.168.1.5:5555, and click Connect.
5. Select the device in the list and click "Start mirroring".

Recording
---------
* Tick "Record screen" and choose the save folder (default: recordings next to the app).
* A red REC badge with a live timer appears in the log header while recording.
* Video is saved as MKV automatically (safer than MP4 on abrupt stop).
* End the session normally (Stop button or closing the phone window) to finalize the file;
  a green success message and a toast with "Open folder" (selects the file in Explorer) appear.
* Recording works even with "Audio playback" disabled (video only).

Quality presets
---------------
* Smooth: 1024px / 4 Mbps / 30 fps / H.264 — weaker devices, slow networks, lowest latency.
* Balanced (default): 1600px / 8 Mbps / 60 fps / H.264.
* High quality: 1920px / 16 Mbps / default fps / H.264.
* Custom: pick max size (Native or 1920..640), bitrate (2..24 Mbps), max FPS (Auto or 30..144)
  and codec (H.264 / H.265 / AV1 depending on phone support). A live summary chip shows the values.

Options
-------
Audio playback • Read-only (no control) • Stay awake • Borderless window • Turn screen off •
Keep active • Show touches • Power off on close • Always on top • Fullscreen • Record screen.

Notes
-----
* Audio forwarding requires Android 11+; disable "Audio playback" on Android 10 and older.
* Secure windows (FLAG_SECURE, e.g. some banking apps) appear black — an Android limitation.
* Phone not listed? Try another cable/port, check drivers, then click the refresh button.
* Some wireless connections drop when the phone locks; use USB or reconnect.
* All scrcpy shortcuts work inside the mirror window (Alt+K keyboard mode, etc.).
* Settings are stored per user in %LOCALAPPDATA%\Screnova (WebView2 local storage); window
  size is kept in window.ini there.

Files
-----
Screnova.exe        Modern launcher (Win32 + WebView2)
WebView2Loader.dll  WebView2 loader (Microsoft)
ui\                 Interface files: index.html, style.css, app.js, fonts, img\couponier-logo.png
scrcpy.exe          scrcpy 5.1 client rebranded for Screnova 1.0 (the engine)
scrcpy-server       Official scrcpy v5.1 server (pushed to the phone each session)
adb.exe + *.dll     Android Debug Bridge (Google platform-tools)
SDL3 / FFmpeg / libusb runtime DLLs
LICENSE.txt         Project license (Apache 2.0) — upstream scrcpy copyright retained
NOTICE.txt          Attribution and trademark notice
THIRD-PARTY-NOTICES.md  All third-party components, licenses and sources
PRIVACY.md          Privacy policy (Arabic/English)
licenses\           Full license texts (Apache-2.0, LGPL-2.1, zlib, OFL, WebView2, NOTICE)

Building from source
--------------------
In tools/:
  build-client.sh    build scrcpy.exe with the prebuilt server (portable)
  build-host.sh      build Screnova.exe (MSYS2 UCRT64 + WebView2 headers in vendor/webview2)
  package-dist.sh    assemble dist/Screnova
  export-github.sh   prepare dist/Screnova-github + release zip + SHA-256 checksums
  fetch-fonts.ps1    download IBM Plex and Noto fonts (already done; fonts live in ui/fonts)

Credits
-------
Screnova © 2026 Screnova contributors — Apache License 2.0.
scrcpy © Romain Vimont / Genymobile — https://github.com/Genymobile/scrcpy — Apache-2.0.
IBM Plex fonts © IBM — SIL Open Font License 1.1.
Noto fonts © Google — SIL Open Font License 1.1.
Microsoft Edge WebView2 © Microsoft — used as a preinstalled system component.
Screnova: GUI and branding modifications on top of scrcpy v5.1; independent project,
not affiliated with or endorsed by Genymobile.
