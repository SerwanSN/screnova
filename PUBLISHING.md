# دليل النشر على GitHub — Screnova

قائمة تحقق عملية لنشر **Screnova** مجانًا على GitHub بشكل قانوني ومرتب. جميع الملفات المطلوبة جاهزة داخل مجلد التصدير **`dist/Screnova-github/`** الذي يُنتجه `tools/export-github.sh`.

## 1) ما الذي يحتويه مجلد التصدير؟
- الكود المصدري كاملًا: `host/`، `ui/`، `scrcpy/` (بدون `.git` الداخلي)، `tools/`، `vendor/` (المكوّنات اللازمة للبناء فقط).
- الملفات القانونية: `LICENSE`، `NOTICE`، `THIRD-PARTY-NOTICES.md`، `PRIVACY.md`، `licenses/` (10 ملفات).
- التوثيق: `README.md`، `CHANGELOG.md`، `PUBLISHING.md`، `docs/` (التحليل + لقطات منزوعة البيانات الشخصية).
- `README-AR.txt` و`README-EN.txt` (نُسخ للتوزيع داخل الحزمة).
- لا يحتوي: مجلدات البناء، `dist/`، أي بيانات شخصية أو ملفات اختبار داخلية.

## 2) إنشاء المستودع ورفعه
1. أنشئ مستودعًا جديدًا فارغًا على GitHub باسم **`screnova`** (بدون README أو License تلقائيين). لا حاجة لشراء أي نطاق حاليًا — **GitHub وحده يكفي** (المستودع + صفحة Releases).
2. رابط المستودع الرسمي: `https://github.com/SerwanSN/screnova` (أو حسابك إن اختلف).
3. من داخل مجلد التصدير:
   ```bash
   cd dist/Screnova-github
   git init
   git add .
   git commit -m "Screnova 1.0.0 — first public release"
   git branch -M main
   git remote add origin https://github.com/SerwanSN/screnova.git
   git push -u origin main
   ```
4. أضف وصف المستودع: «Screnova — Modern GUI for scrcpy: 7 languages, wireless setup wizard, screen recording. Free gift to every Muslim and every human being.» ووسوم: `android`, `scrcpy`, `screen-mirroring`, `windows`, `webview2`, `arabic`, `multilingual`.

## 3) إنشاء الإصدار (Release)
```bash
git tag -a v1.0.0 -m "Screnova 1.0.0"
git push origin v1.0.0
```
في صفحة **Releases** على GitHub: أنشئ إصدارًا جديدًا بالوسم `v1.0.0` وأرفق الملفين الموجودين في `dist/`:
- `Screnova-win64-v1.0.zip`
- `SHA256SUMS.txt` (بصمات SHA-256)

## 4) فحص نهائي قبل كل نشر
- [ ] لا توجد بيانات شخصية في الكود أو اللقطات أو سجل Git (الأرقام التسلسلية، عناوين IP المحلية، اسم مستخدم المسار).
- [ ] `LICENSE` و`NOTICE` و`THIRD-PARTY-NOTICES.md` و`PRIVACY.md` و`licenses/` محدّثة ومطابقة للمكوّنات داخل الحزمة.
- [ ] رقم الإصدار متطابق في `host/host.rc` و`host/app.manifest` و`ui/index.html` و`scrcpy/app/src/brand.h` و`CHANGELOG.md`.
- [ ] اختبار الحزمة بعد فكّها في مجلد نظيف (تشغيل، كشف هاتف، بدء مرآة، إغلاق نظيف).
- [ ] لم تُستخدم أسماء أو شعارات scrcpy/Genymobile بشكل يوحي بالرعاية؛ الإسناد موجود في `NOTICE` و`README`.
- [ ] بطاقة Couponier تعمل، موسومة «إعلان»، تُغلق وتُخفى لبقية الجلسة، وتعود بعد 12 ساعة عند إعادة التشغيل.

## 5) تحديث لاحق (مثال 1.1.0)
1. عدّل الكود وارفع رقم الإصدار في الملفات المذكورة أعلاه وأضف مدخلًا في `CHANGELOG.md`.
2. أعد البناء: `tools/build-client.sh` ثم `tools/build-host.sh` ثم `tools/package-dist.sh`.
3. أنشئ الحزمة والبصمات: `tools/export-github.sh` (يُحدّث مجلد التصدير و`dist/SHA256SUMS.txt`).
4. ارفع الكود، ثم أنشئ وسمًا جديدًا وأرفق الحزمة الجديدة في Releases.

## 6) نصائح مجتمعية
- اطلب من المستخدمين في Issues إخفاء الأرقام التسلسلية للهواتف عند إرفاق السجلات.
- راجع `THIRD-PARTY-NOTICES.md` عند ترقية أي مكتبة (FFmpeg/SDL/libusb/الخطوط) وحدّث الإصدارات والروابط.
- هذا الدليل إرشاد عملي وليس استشارة قانونية؛ إن استثمرت في الاسم تجاريًا فافحص العلامة التجارية في أسواقك المستهدفة.
