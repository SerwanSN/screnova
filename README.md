# Screnova — مرآة هاتف أندرويد بواجهة عصرية | Modern Android Mirroring for Windows

> 🎁 **إهداء** — أُهدي هذا البرنامج لكل مسلم، ولكل إنسان على وجه الأرض؛ هديةً خالصةً بلا مقابل ولا قيود، لعلّها تكون عونًا في العمل والدراسة والذكر والتواصل. أسأل الله أن ينفع به، وأن يجعله نافعًا لكل من استخدمه أو ساهم فيه.
>
> 🎁 **A gift** — I dedicate this program to every Muslim and to every human being on Earth: a free gift with nothing expected in return, offered in the hope that it helps with work, study, remembrance, and staying connected. May it benefit everyone who uses it or contributes to it.

**Screnova** تطبيق ويندوز مجاني ومفتوح المصدر يعرض شاشة هاتف أندرويد على الكمبيوتر ويتحكم به بالفأرة ولوحة المفاتيح — **بدون نوافذ أوامر (CMD)**، بواجهة رسومية حديثة وخفيفة، ومبني على محرك [scrcpy v5.1](https://github.com/Genymobile/scrcpy) الشهير.

**Screnova** is a free, open-source Windows app that mirrors your Android phone's screen to your PC and lets you control it with your mouse and keyboard — **with no console (CMD) windows**, a modern lightweight graphical interface, and built on the well-known [scrcpy v5.1](https://github.com/Genymobile/scrcpy) engine.

> 🙏 **شكر خاص لفريق scrcpy** — خالص الشكر والامتنان لفريق [scrcpy](https://github.com/Genymobile/scrcpy) وكل مساهميه على مجهودهم الرائع في بناء البرنامج الأصلي الذي جعل هذا المشروع ممكنًا.
>
> 🙏 **Special thanks to the scrcpy team** — Our sincere gratitude to the [scrcpy](https://github.com/Genymobile/scrcpy) team and all its contributors for their outstanding effort in building the original program that made this project possible.

> مشروع مستقل غير تابع لـ Genymobile أو فريق scrcpy. | An independent project, not affiliated with or endorsed by Genymobile or the scrcpy team.

![الواجهة الرئيسية — الثيم الداكن | Main interface — dark theme](docs/screenshot-ar-dark.png)

## ✨ أبرز المزايا — Highlights

- **واجهة احترافية بلا كونسول**: تصميم زجاجي، ثيم داكن وفاتح، نافذة بلا إطار مع سحب/تحجيم/تكبير/تصغير أصلي، ووضوح كامل (DPI) على شاشات 125% و150%.<br><span dir="ltr">**EN:** A professional console-free interface: glassmorphism design, dark and light themes, a frameless window with native drag/resize/maximize/minimize, and crisp rendering on 125% and 150% displays.</span>
- **7 لغات كاملة** مع دعم الاتجاه من اليمين لليسار: العربية • English • اردو • Bahasa Indonesia • Türkçe • فارسی • Français.<br><span dir="ltr">**EN:** 7 complete languages with right-to-left support: Arabic, English, Urdu, Indonesian, Turkish, Persian, and French.</span>
- **معالج «إعداد سريع» للاتصال اللاسلكي**:<br><span dir="ltr">**EN:** One-click **"Quick setup" wireless wizard**:</span>
  - كل الإصدارات: زر واحد ينفذ `adb tcpip 5555`، يقرأ عنوان IP للهاتف تلقائيًا، ثم يتصل ويحدد الجهاز اللاسلكي.<br><span dir="ltr">**EN:** All versions: a single button runs `adb tcpip 5555`, reads the phone's IP address automatically, then connects and selects the wireless device.</span>
  - أندرويد 11 فأحدث: إقران عبر `adb pair` (العنوان + رمز الإقران) مع اكتشاف منفذ الاتصال تلقائيًا عبر mDNS.<br><span dir="ltr">**EN:** Android 11+: pairing via `adb pair` (address + pairing code) with automatic discovery of the connect port via mDNS.</span>
  - زر «إعادة تشغيل خادم ADB».<br><span dir="ltr">**EN:** A "Restart ADB server" button.</span>
- **جودة قابلة للضبط**: أوضاع جاهزة (سلس / متوازن / جودة عالية / مخصص)، الدقة، معدل البت، الإطارات، والترميز (H.264 / H.265 / AV1).<br><span dir="ltr">**EN:** Adjustable quality: presets (Smooth / Balanced / High quality / Custom), resolution, bitrate, frame rate, and codec (H.264 / H.265 / AV1).</span>
- **خيارات عملية**: الصوت، إبقاء الشاشة مضاءة، إطفاء شاشة الهاتف، إظهار اللمسات، دائمًا في الأعلى، بدون إطار، للقراءة فقط، إبقاء الجلسة نشطة، إيقاف الهاتف عند الإغلاق، ملء الشاشة.<br><span dir="ltr">**EN:** Practical options: audio, stay awake, turn the phone screen off, show touches, always on top, borderless, read-only, keep active, power off on close, and fullscreen.</span>
- **تسجيل الشاشة** بنقرة إلى ملف MKV آمن مع مؤقت REC حي، وإشعار نجاح مع زر «فتح المجلد».<br><span dir="ltr">**EN:** One-click **screen recording** to a safe MKV file with a live REC timer and a success notification with an "Open folder" button.</span>
- **سجل تشغيل ملوّن** يعرض رسائل scrcpy وADB لحظيًا، مع تنبيهات ذكية وإرشادات مترجمة للأخطاء الشائعة.<br><span dir="ltr">**EN:** A **colorized session log** showing scrcpy and ADB messages in real time, with smart alerts and translated guidance for common errors.</span>
- **خفيف ومحلي 100%**: الحزمة ~29MB، لا يحتاج تثبيت، لا جمع بيانات، ولا اتصال بالإنترنت.<br><span dir="ltr">**EN:** **Lightweight and 100% local**: the package is ~29 MB, needs no installation, collects no data, and makes no internet connection.</span>

| الثيم الفاتح | معالج الاتصال اللاسلكي |
|---|---|
| ![الثيم الفاتح](docs/screenshot-ar-light.png) | ![معالج الاتصال اللاسلكي](docs/screenshot-wizard.png) |

| الأردية (RTL) | الفرنسية |
|---|---|
| ![واجهة الأردية](docs/screenshot-ur-dark.png) | ![الواجهة الفرنسية](docs/screenshot-fr-light.png) |

## 📥 التحميل والتشغيل — Download & Run

1. نزّل أحدث حزمة من صفحة [Releases](../../releases) (ملف `Screnova-win64-vX.Y.zip`) وتأكد من مطابقتها لملف `SHA256SUMS.txt`.<br><span dir="ltr">**EN:** Download the latest package from the [Releases](../../releases) page (file `Screnova-win64-vX.Y.zip`) and verify it against `SHA256SUMS.txt`.</span>
2. فك الضغط في أي مجلد ثم شغّل **`Screnova.exe`**.<br><span dir="ltr">**EN:** Extract it to any folder and run **`Screnova.exe`**.</span>
3. المتطلبات:<br><span dir="ltr">**EN:** Requirements:</span>
   - Windows 10 أو 11 (64-بت).<br><span dir="ltr">**EN:** Windows 10 or 11 (64-bit).</span>
   - **Microsoft Edge WebView2 Runtime** (مثبت مسبقًا مع Edge على معظم الأجهزة؛ إن غاب يعرض البرنامج رابط التنزيل الرسمي).<br><span dir="ltr">**EN:** **Microsoft Edge WebView2 Runtime** (preinstalled with Edge on most PCs; if missing, the app shows the official download link).</span>
   - هاتف أندرويد 5.0 فأحدث مع تفعيل «خيارات المطور ← تصحيح USB».<br><span dir="ltr">**EN:** An Android 5.0+ phone with Developer options → USB debugging enabled.</span>
4. وصّل الهاتف بكابل USB ووافق على نافذة «السماح بتصحيح USB»، ثم اضغط **«▶ تشغيل المرآة»**.<br><span dir="ltr">**EN:** Connect the phone via USB, accept the "Allow USB debugging" prompt, then click **"▶ Start mirroring"**.</span>

### الاتصال عبر الواي فاي — Connecting over Wi-Fi

- **الأسهل**: اضغط **«إعداد سريع»** بجانب خانة «لاسلكي» واتبع القسم المناسب لإصدار أندرويد هاتفك (تفصيل كامل في `README-AR.txt` داخل الحزمة).<br><span dir="ltr">**EN:** **Easiest:** click **"Quick setup"** next to the Wireless box and follow the section matching your phone's Android version (full details in `README-EN.txt` inside the package).</span>
- **يدويًا**: `adb tcpip 5555` عبر USB ← اكتب `IP:5555` في خانة «لاسلكي» ← «اتصال» ← اختر الجهاز ← «تشغيل المرآة».<br><span dir="ltr">**EN:** **Manually:** run `adb tcpip 5555` over USB → type `IP:5555` in the Wireless box → "Connect" → select the device → "Start mirroring".</span>

### التسجيل — Recording

فعّل «تسجيل الشاشة» واختر مجلد الحفظ ثم ابدأ الجلسة. يُحفظ الفيديو بصيغة MKV (فيديو + صوت على أندرويد 11+). أوقف الجلسة من زر «إيقاف» ليُحفظ الملف كاملًا.

Enable "Record screen", choose the save folder, and start the session. Video is saved as MKV (video + audio on Android 11+). Stop the session with the "Stop" button to finalize the file completely.

## 🔐 الخصوصية والترويج — Privacy & Promo

- **لا يجمع التطبيق أي بيانات ولا يتصل بالإنترنت تلقائيًا**؛ كل الإعدادات محلية. التفاصيل في [PRIVACY.md](PRIVACY.md).<br><span dir="ltr">**EN:** **The app collects no data and never connects to the internet on its own**; all settings are local. See [PRIVACY.md](PRIVACY.md) for details.</span>
- يحتوي التطبيق على **بطاقة ترويجية محلية** لمشروع المؤلف [Couponier](https://www.couponier.net) (كوبونات وعروض المتاجر العالمية بخمس لغات ومساعد ذكاء اصطناعي)، موسومة بكلمة **«إعلان»**. عند إغلاقها بزر × تختفي لبقية الجلسة، وتبقى مخفية عند إعادة التشغيل لمدة **12 ساعة** ثم تعود تلقائيًا. لا تتصل بالموقع إلا عند الضغط على زر «زيارة الموقع» حيث يُفتح في المتصفح الافتراضي.<br><span dir="ltr">**EN:** The app contains a **local promo card** for the author's project [Couponier](https://www.couponier.net) (worldwide store coupons and deals in five languages with an AI assistant), labelled **"Ad"**. Closing it with × hides it for the rest of the session, and on later launches it stays hidden for **12 hours**, then returns automatically. It never contacts the site unless you click "Visit website", which opens it in your default browser.</span>

## ⚖️ الترخيص والإسناد — License & Attribution

- **Screnova**: رخصة [Apache License 2.0](LICENSE) — © 2026 Screnova contributors.<br><span dir="ltr">**EN:** **Screnova** is licensed under the [Apache License 2.0](LICENSE) — © 2026 Screnova contributors.</span>
- **مبني على scrcpy v5.1** — © Romain Vimont / Genymobile — https://github.com/Genymobile/scrcpy — رخصة Apache-2.0. قائمة التعديلات في [scrcpy/BRANDING.md](scrcpy/BRANDING.md) و[NOTICE](NOTICE).<br><span dir="ltr">**EN:** **Based on scrcpy v5.1** — © Romain Vimont / Genymobile — https://github.com/Genymobile/scrcpy — Apache-2.0 license. The list of modifications is in [scrcpy/BRANDING.md](scrcpy/BRANDING.md) and [NOTICE](NOTICE).</span>
- المكوّنات الأخرى (FFmpeg وlibusb تحت LGPL-2.1+، SDL3 تحت zlib، adb تحت Apache-2.0، WebView2Loader وفق شروط مايكروسوفت، الخطوط تحت SIL OFL 1.1) موثّقة مع نصوص رخصها في **[THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)** ومجلد [`licenses/`](licenses/).<br><span dir="ltr">**EN:** Other components (FFmpeg and libusb under LGPL-2.1+, SDL3 under zlib, adb under Apache-2.0, WebView2Loader under Microsoft's terms, fonts under SIL OFL 1.1) are documented with their full license texts in **[THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)** and the [`licenses/`](licenses/) folder.</span>
- هذا المشروع غير تابع لأي من الجهات المذكورة أعلاه ولا يحظى برعايتها.<br><span dir="ltr">**EN:** This project is not affiliated with or endorsed by any of the parties mentioned above.</span>

## 💬 الإبلاغ عن المشاكل والمساهمة — Reporting Issues & Contributing

**نرحب بكل ملاحظة أو اقتراح، ونعدكم بمعالجة أي مشكلة تظهر لكم في أسرع وقت.** إن واجهت أي خطأ أو سلوك غير متوقع، فافتح Issue على GitHub مع وصف المشكلة وخطوات تكرارها ونظام التشغيل وإصدار أندرويد (بدون أرقام تسلسلية أو بيانات شخصية)، وسنعمل على حلّها بعون الله. المساهمات والاقتراحات مرحّب بها أيضًا عبر Pull Requests، وبفتحك PR فإنك توافق على أن تُنشر مساهمتك تحت رخصة Apache-2.0.

**We welcome every note or suggestion, and we promise to address any issue you encounter as soon as possible.** If you hit a bug or unexpected behavior, open a GitHub Issue with a description, steps to reproduce, your Windows version, and Android version (without serial numbers or personal data), and we will work on fixing it. Contributions and suggestions are welcome via Pull Requests too; by opening a PR you agree that your contribution is published under the Apache-2.0 license.

## 🗂️ بنية المشروع — Project Structure

- `scrcpy/` — كود scrcpy v5.1 (فرع `screnova`) — العميل معدّل الهوية.<br><span dir="ltr">**EN:** scrcpy v5.1 source (branch `screnova`); the client is rebranded.</span>
- `host/` — مضيف Win32 (C) لواجهة WebView2 وإدارة جلسات scrcpy.<br><span dir="ltr">**EN:** native Win32 (C) host for the WebView2 UI and scrcpy session management.</span>
- `ui/` — الواجهة: HTML/CSS/JS + الخطوط + شعار Couponier.<br><span dir="ltr">**EN:** interface: HTML/CSS/JS + fonts + Couponier logo.</span>
- `tools/` — سكربتات البناء والتغليف والتصدير + README-AR/EN.<br><span dir="ltr">**EN:** build, packaging, and export scripts + README-AR/EN.</span>
- `vendor/` — platform-tools (adb) + DLLs الرسمية v5.1 + WebView2 SDK.<br><span dir="ltr">**EN:** platform-tools (adb) + official v5.1 DLLs + WebView2 SDK.</span>
- `licenses/` — نصوص رخص جميع المكوّنات.<br><span dir="ltr">**EN:** full license texts for all components.</span>
- `docs/` — التحليل الفني + اللقطات (منزوعة البيانات الشخصية).<br><span dir="ltr">**EN:** technical analysis + screenshots (with personal data removed).</span>
- `dist/` — الحزم الجاهزة (تُنشر في Releases).<br><span dir="ltr">**EN:** ready-made packages (published in Releases).</span>

## 🛠️ البناء من المصدر — Building from Source

يتطلب **MSYS2 UCRT64** على ويندوز (مثال التثبيت في `D:\dev\msys64`) مع الحزم: `mingw-w64-ucrt-x86_64-{gcc,pkgconf,meson,ninja,sdl3,ffmpeg,libusb,make}`.

Building requires **MSYS2 UCRT64** on Windows (for example installed at `D:\dev\msys64`) with the packages: `mingw-w64-ucrt-x86_64-{gcc,pkgconf,meson,ninja,sdl3,ffmpeg,libusb,make}`.

```bash
tools/build-client.sh     # بناء scrcpy.exe مع scrcpy-server الجاهز (portable) | build scrcpy.exe with the prebuilt server
tools/build-host.sh       # بناء Screnova.exe (مضيف WebView2) | build Screnova.exe (WebView2 host)
tools/package-dist.sh     # تجميع dist/Screnova | assemble dist/Screnova
tools/export-github.sh    # تجهيز مجلد النشر + الحزمة + بصمات SHA-256 | prepare export folder + zip + SHA-256
```

دليل النشر الكامل (تجهيز المستودع، الوسم، Release، البصمات): [PUBLISHING.md](PUBLISHING.md) — وسجل التغييرات في [CHANGELOG.md](CHANGELOG.md).

The full publishing guide (repository setup, tag, Release, checksums) is in [PUBLISHING.md](PUBLISHING.md), and the changelog is in [CHANGELOG.md](CHANGELOG.md).
