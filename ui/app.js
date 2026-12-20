/* Screnova 1.0 - frontend logic */
(function () {
  'use strict';

  var wv = window.chrome && window.chrome.webview ? window.chrome.webview : null;
  var STORE_KEY = 'screnova.v1';
  /* Promo card: after the user closes it, stay hidden for the rest of this session,
     and on later launches stay hidden for 12 hours, then come back automatically. */
  var PROMO_SNOOZE_MS = 12 * 60 * 60 * 1000;

  var SIZE_VALUES = [0, 1920, 1600, 1280, 1024, 800, 640];
  var BITRATE_VALUES = [2, 4, 8, 12, 16, 24];
  var FPS_VALUES = [0, 30, 60, 90, 120, 144];
  var CODEC_VALUES = ['h264', 'h265', 'av1'];
  var CODE_LABELS = ['H.264', 'H.265 (HEVC)', 'AV1'];
  var PRESETS = {
    0: { size: 4, bitrate: 1, fps: 1, codec: 0 },
    1: { size: 2, bitrate: 2, fps: 2, codec: 0 },
    2: { size: 1, bitrate: 4, fps: 0, codec: 0 }
  };
  var DEFAULTS = {
    preset: 1, size: 2, bitrate: 2, fps: 2, codec: 0,
    audio: true, readonly: false, stay_awake: false, borderless: false,
    screen_off: false, keep_active: false, show_touches: false,
    power_off_close: false, on_top: false, fullscreen: false,
    record: false, recordDir: '', hostText: ''
  };

  /* ------------------------------------------------------------------ */
  /* Localization                                                        */
  /* ------------------------------------------------------------------ */

  var I18N = {
    ar: {
      stIdle: 'جاهز', stConnecting: 'جارٍ الاتصال بالهاتف...', stRunning: 'متصل — المرآة تعمل',
      stStopping: 'جارٍ الإيقاف بأمان...', stEnded: 'انتهت الجلسة', stError: 'تعذّر إكمال التشغيل',
      start: 'تشغيل المرآة', startBusy: 'جارٍ الاتصال...', stop: 'إيقاف',
      connect: 'اتصال', disconnect: 'فصل', wireless: 'لاسلكي', connectedDevice: 'الجهاز المتصل',
      usbHint: 'أو وصّل الهاتف عبر USB وسيظهر تلقائيًا', hostPlaceholder: '192.168.1.5:5555',
      refreshTitle: 'تحديث قائمة الأجهزة', themeTitle: 'تبديل المظهر', langTitle: 'Switch to English',
      minTitle: 'تصغير', maxTitle: 'تكبير / استعادة', closeTitle: 'إغلاق',
      copyTitle: 'نسخ السجل', clearTitle: 'مسح السجل',
      qualityTitle: 'جودة العرض والأداء',
      preset0: 'سلس', preset1: 'متوازن', preset2: 'جودة عالية', preset3: 'مخصص',
      maxSize: 'أقصى دقة', bitrate: 'معدل البت', maxFps: 'أقصى إطارات', codec: 'الترميز',
      sizeNative: 'أصلية', fpsDefault: 'تلقائي',
      optionsTitle: 'الخيارات',
      optAudio: 'تشغيل الصوت', optReadonly: 'للقراءة فقط (بدون تحكم)', optStayAwake: 'إبقاء الشاشة مضاءة',
      optBorderless: 'بدون إطار للنافذة', optScreenOff: 'إطفاء شاشة الهاتف', optKeepActive: 'إبقاء الجلسة نشطة',
      optShowTouches: 'إظهار اللمسات', optPowerOffClose: 'إيقاف الهاتف عند الإغلاق',
      optOnTop: 'دائمًا في الأعلى', optFullscreen: 'ملء الشاشة',
      optRecord: 'تسجيل الشاشة', recordNote: 'يُحفظ الفيديو بصيغة MKV آمنة', browse: 'استعراض',
      logTitle: 'سجل التشغيل', copy: 'نسخ', clear: 'مسح',
      emptyCmd: 'ابدأ الاتصال بالهاتف', emptyHint: 'اضغط «تشغيل المرآة» وستظهر هنا كل رسائل scrcpy و ADB.',
      foot: { idle: 'في انتظار التشغيل', connecting: 'جارٍ الاتصال...', running: 'الجلسة نشطة', stopping: 'جارٍ الإيقاف...', ended: 'انتهت الجلسة', error: 'فشل التشغيل' },
      noDeviceOption: 'لا توجد أجهزة — وصّل الهاتف عبر USB',
      stateReady: 'جاهز', stateUnauthorized: 'غير مصرّح', stateOffline: 'غير متصل',
      stateAuthorizing: 'جارٍ التصريح...', stateNoPerm: 'صلاحيات ناقصة',
      transportUsb: 'USB', transportWifi: 'Wi-Fi',
      hNoDeviceSoft: 'لم يتم العثور على هاتف. وصّل الهاتف عبر USB وفعّل «تصحيح USB»، ثم اضغط تحديث.',
      hNoDevice: 'لا يوجد جهاز ADB متاح. تحقق من الكابل وتفعيل «تصحيح USB».',
      hSelect: 'اختر جهازًا من القائمة أولًا.',
      hUnauthorized: 'الهاتف غير مصرّح له. افتح شاشة الهاتف ووافق على نافذة «السماح بتصحيح USB» ثم اضغط تحديث.',
      hOffline: 'الهاتف غير متصل. أعد توصيل الكابل أو أعد الاتصال عبر Wi-Fi ثم اضغط تحديث.',
      hWait: 'الجهاز قيد التجهيز... انتظر لحظة ثم اضغط «تحديث».',
      hWifiEmpty: 'أدخل عنوان الهاتف مثل 192.168.1.5:5555 ثم اضغط «اتصال».',
      hWifiFail: 'فشل الاتصال اللاسلكي. تأكد أن الهاتف والكمبيوتر على نفس الشبكة وأن «تصحيح USB عبر Wi-Fi» مفعّل.',
      hWifiOk: 'تم الاتصال اللاسلكي بالهاتف.',
      hMissingFiles: 'ملفات التشغيل ناقصة (scrcpy.exe أو adb.exe أو scrcpy-server). أعد فك ضغط الحزمة كاملة.',
      hRecordDir: 'اختر مجلدًا صالحًا لحفظ التسجيل.',
      hGeneric: 'راجع سجل التشغيل لمعرفة السبب.',
      hDisconnected: 'انقطع الاتصال بالهاتف. تحقق من الكابل أو الشبكة ثم أعد المحاولة.',
      hRecordSaved: 'انتهت الجلسة وتم حفظ التسجيل بنجاح.',
      hVersion: 'إصدار الخادم لا يطابق العميل. تأكد من وجود scrcpy-server v5.1 بجانب البرنامج.',
      hRenderer: 'فشل بدء العرض على الكمبيوتر. حدّث تعريف كرت الشاشة ثم أعد المحاولة.',
      hAdbServer: 'تعذّر تشغيل خادم ADB. أغلق أي برنامج آخر يستخدم ADB ثم أعد المحاولة.',
      hRecordFail: 'فشل حفظ التسجيل. غيّر مجلد الحفظ أو تأكد من توفر مساحة كافية.',
      hBusy: 'هناك جلسة قيد التنفيذ بالفعل.',
      hSpawn: 'تعذّر تشغيل scrcpy. تحقق من ملفات البرنامج.',
      tCopied: 'تم نسخ السجل إلى الحافظة', tNoLog: 'لا يوجد سجل لنسخه', tCleared: 'تم مسح السجل',
      tRecordSaved: 'تم حفظ التسجيل بنجاح', openFolder: 'فتح المجلد', tWifiOk: 'تم الاتصال اللاسلكي',
      quickSetup: 'إعداد سريع', quickSetupTitle: 'معالج الاتصال اللاسلكي خطوة بخطوة',
      wifiTitle: 'الاتصال اللاسلكي',
      wizUsbTitle: 'تفعيل سريع عبر USB (كل الإصدارات)',
      wizUsbDesc: 'يفعّل tcpip 5555، يقرأ عنوان IP للهاتف تلقائيًا ثم يتصل به دون كتابة أي أوامر.',
      wizNoUsb: 'لا يوجد جهاز USB جاهز. وصّل الهاتف بالكابل وفعّل «تصحيح USB» ثم اضغط تحديث.',
      wizUsing: 'الجهاز المستخدم: ',
      wizEnableBtn: 'تمكين اللاسلكي والاتصال',
      wizStepTcpip: 'تفعيل وضع TCP (المنفذ 5555)',
      wizStepIp: 'قراءة عنوان IP للهاتف',
      wizStepConnect: 'الاتصال عبر Wi-Fi',
      wizOr: 'أو',
      wizPairTitle: 'إقران أندرويد 11 فأحدث (تصحيح USB اللاسلكي)',
      wizPairDesc: 'من الهاتف: خيارات المطور ← تصحيح USB اللاسلكي ← «إقران الجهاز برمز إقران»، ثم انسخ العنوان والرمز هنا. سيُكتشف عنوان الاتصال تلقائيًا إن أمكن.',
      wizPairAddr: 'عنوان الإقران (IP:منفذ)',
      wizPairCode: 'رمز الإقران',
      wizPairBtn: 'إقران',
      wizConnectAddr: 'عنوان الاتصال (IP:منفذ من شاشة Wireless debugging)',
      wizConnectBtn: 'اتصال',
      wizMaint: 'صيانة ADB',
      wizRestartAdbBtn: 'إعادة تشغيل خادم ADB',
      wizRestarting: 'جارٍ إعادة تشغيل خادم ADB...',
      wizRestarted: 'تمت إعادة تشغيل خادم ADB',
      wizTcpipFail: 'تعذّر تفعيل وضع TCP. تأكد من أن الهاتف مصرّح له ومن ثبات الكابل ثم أعد المحاولة.',
      wizIpFail: 'تعذّر قراءة عنوان IP. تأكد أن الهاتف متصل بشبكة Wi-Fi ثم أعد المحاولة.',
      wizUsbDone: 'تم الاتصال لاسلكيًا بالعنوان {0}',
      wizPairAddrErr: 'أدخل عنوان الإقران بصيغة IP:منفذ (مثال 192.168.1.23:37123).',
      wizPairCodeErr: 'أدخل رمز الإقران المكوّن من 6 أرقام.',
      wizPairOk: 'تم الإقران بنجاح.',
      wizPairFail: 'فشل الإقران. تحقق من العنوان والرمز وأن الهاتف على نفس الشبكة.',
      wizPairWrongCode: 'رمز الإقران غير صحيح. أنشئ رمزًا جديدًا من الهاتف وحاول مجددًا.',
      wizPairUnreachable: 'تعذّر الوصول إلى الهاتف. تأكد من عنوان IP:المنفذ ومن نفس شبكة Wi-Fi.',
      wizPairNeedConnect: 'تم الإقران! أدخل الآن عنوان IP:المنفذ الظاهر في شاشة «تصحيح USB اللاسلكي» الرئيسية ثم اضغط «اتصال».',
      wizConnectAddrErr: 'أدخل عنوان الاتصال بصيغة IP:منفذ.',
      wizConnectFail: 'فشل الاتصال. تأكد من عنوان IP:المنفذ (يتغير بعد كل إقران) وأن الهاتف على نفس الشبكة.',
      wizConnectOk: 'تم الاتصال بالهاتف عبر Wi-Fi.',
      promoTitle: 'وفّر أكثر… وتسوّق أذكى مع كوبونيير',
      promoDesc: 'أفضل الكوبونات والعروض العالمية — 5 لغات ومساعد ذكاء اصطناعي.',
      promoCta: 'زيارة الموقع',
      promoTitleAttr: 'فتح www.couponier.net في المتصفح',
      promoAd: 'إعلان',
      sessionStart: 'جلسة جديدة',
      sessionEnd: function (code) { return 'انتهت الجلسة (رمز الخروج ' + code + ')'; },
      startAdb: function (host) { return '> adb connect ' + host; },
      codecs: ['H.264', 'H.265 (HEVC)', 'AV1']
    },
    en: {
      stIdle: 'Ready', stConnecting: 'Connecting to phone...', stRunning: 'Connected — mirroring',
      stStopping: 'Stopping safely...', stEnded: 'Session ended', stError: 'Session failed',
      start: 'Start mirroring', startBusy: 'Connecting...', stop: 'Stop',
      connect: 'Connect', disconnect: 'Disconnect', wireless: 'Wireless', connectedDevice: 'Connected device',
      usbHint: 'Or connect via USB — it will appear automatically', hostPlaceholder: '192.168.1.5:5555',
      refreshTitle: 'Refresh device list', themeTitle: 'Toggle appearance', langTitle: 'التبديل إلى العربية',
      minTitle: 'Minimize', maxTitle: 'Maximize / Restore', closeTitle: 'Close',
      copyTitle: 'Copy log', clearTitle: 'Clear log',
      qualityTitle: 'Display quality & performance',
      preset0: 'Smooth', preset1: 'Balanced', preset2: 'High quality', preset3: 'Custom',
      maxSize: 'Max size', bitrate: 'Bitrate', maxFps: 'Max FPS', codec: 'Codec',
      sizeNative: 'Native', fpsDefault: 'Auto',
      optionsTitle: 'Options',
      optAudio: 'Audio playback', optReadonly: 'Read-only (no control)', optStayAwake: 'Stay awake',
      optBorderless: 'Borderless window', optScreenOff: 'Turn screen off', optKeepActive: 'Keep active',
      optShowTouches: 'Show touches', optPowerOffClose: 'Power off on close',
      optOnTop: 'Always on top', optFullscreen: 'Fullscreen',
      optRecord: 'Record screen', recordNote: 'Saved as safe MKV video', browse: 'Browse',
      logTitle: 'Session log', copy: 'Copy', clear: 'Clear',
      emptyCmd: 'Connect your phone to begin', emptyHint: 'Press “Start mirroring” and all scrcpy and ADB messages will appear here.',
      foot: { idle: 'Waiting to start', connecting: 'Connecting...', running: 'Session active', stopping: 'Stopping...', ended: 'Session ended', error: 'Start failed' },
      noDeviceOption: 'No devices — connect a phone via USB',
      stateReady: 'Ready', stateUnauthorized: 'Unauthorized', stateOffline: 'Offline',
      stateAuthorizing: 'Authorizing...', stateNoPerm: 'No permissions',
      transportUsb: 'USB', transportWifi: 'Wi-Fi',
      hNoDeviceSoft: 'No phone found. Connect a phone via USB, enable “USB debugging”, then click Refresh.',
      hNoDevice: 'No ADB device available. Check the cable and USB debugging.',
      hSelect: 'Select a device from the list first.',
      hUnauthorized: 'Phone is unauthorized. Unlock it, accept the “Allow USB debugging” prompt, then refresh.',
      hOffline: 'Phone is offline. Reconnect the cable or wireless connection, then refresh.',
      hWait: 'Device is still setting up... wait a moment, then click Refresh.',
      hWifiEmpty: 'Enter the phone address such as 192.168.1.5:5555, then click Connect.',
      hWifiFail: 'Wireless connection failed. Make sure both devices share the same network and wireless debugging is enabled.',
      hWifiOk: 'Wireless connection established.',
      hMissingFiles: 'Runtime files are missing (scrcpy.exe, adb.exe or scrcpy-server). Extract the full package again.',
      hRecordDir: 'Choose a valid folder to save recordings.',
      hGeneric: 'Check the session log to find the cause.',
      hDisconnected: 'Connection to the phone was lost. Check the cable or network and try again.',
      hRecordSaved: 'Session ended and the recording was saved successfully.',
      hVersion: 'Server version does not match the client. Make sure scrcpy-server v5.1 sits next to the app.',
      hRenderer: 'Display initialization failed on the PC. Update your graphics driver and try again.',
      hAdbServer: 'Could not start the ADB server. Close other programs using ADB and try again.',
      hRecordFail: 'Recording failed to save. Choose another folder or check free disk space.',
      hBusy: 'A session is already in progress.',
      hSpawn: 'Could not launch scrcpy. Check the application files.',
      tCopied: 'Log copied to clipboard', tNoLog: 'Nothing to copy yet', tCleared: 'Log cleared',
      tRecordSaved: 'Recording saved successfully', openFolder: 'Open folder', tWifiOk: 'Wireless connection established',
      quickSetup: 'Quick setup', quickSetupTitle: 'Step-by-step wireless setup wizard',
      wifiTitle: 'Wireless connection',
      wizUsbTitle: 'Quick enable over USB (all versions)',
      wizUsbDesc: 'Enables tcpip 5555, reads the phone IP automatically and connects — no commands to type.',
      wizNoUsb: 'No ready USB device. Connect the phone via cable, enable USB debugging, then refresh.',
      wizUsing: 'Using device: ',
      wizEnableBtn: 'Enable wireless & connect',
      wizStepTcpip: 'Enable TCP mode (port 5555)',
      wizStepIp: 'Read phone IP address',
      wizStepConnect: 'Connect over Wi-Fi',
      wizOr: 'or',
      wizPairTitle: 'Pair Android 11+ (Wireless debugging)',
      wizPairDesc: 'On the phone: Developer options → Wireless debugging → Pair device with pairing code, then copy the address and code here. The connect address is discovered automatically when possible.',
      wizPairAddr: 'Pairing address (IP:port)',
      wizPairCode: 'Pairing code',
      wizPairBtn: 'Pair',
      wizConnectAddr: 'Connect address (IP:port from Wireless debugging screen)',
      wizConnectBtn: 'Connect',
      wizMaint: 'ADB maintenance',
      wizRestartAdbBtn: 'Restart ADB server',
      wizRestarting: 'Restarting ADB server...',
      wizRestarted: 'ADB server restarted',
      wizTcpipFail: 'Could not enable TCP mode. Make sure the phone is authorized and the cable is stable, then try again.',
      wizIpFail: 'Could not read the IP address. Make sure the phone is connected to Wi-Fi and try again.',
      wizUsbDone: 'Connected wirelessly to {0}',
      wizPairAddrErr: 'Enter the pairing address as IP:port (e.g. 192.168.1.23:37123).',
      wizPairCodeErr: 'Enter the 6-digit pairing code.',
      wizPairOk: 'Paired successfully.',
      wizPairFail: 'Pairing failed. Check the address, code and that the phone is on the same network.',
      wizPairWrongCode: 'Wrong pairing code. Generate a new code on the phone and try again.',
      wizPairUnreachable: 'Could not reach the phone. Check the IP:port and that both are on the same Wi-Fi.',
      wizPairNeedConnect: 'Paired! Now enter the IP:port shown on the main Wireless debugging screen and press Connect.',
      wizConnectAddrErr: 'Enter the connect address as IP:port.',
      wizConnectFail: 'Connection failed. Check the IP:port (it changes after each pairing) and that both are on the same network.',
      wizConnectOk: 'Connected to the phone over Wi-Fi.',
      promoTitle: 'Save more, shop smarter with Couponier',
      promoDesc: 'Best coupons & deals worldwide — 5 languages + AI assistant.',
      promoCta: 'Visit website',
      promoTitleAttr: 'Open www.couponier.net in your browser',
      promoAd: 'Ad',
      sessionStart: 'New session',
      sessionEnd: function (code) { return 'Session ended (exit code ' + code + ')'; },
      startAdb: function (host) { return '> adb connect ' + host; },
      codecs: ['H.264', 'H.265 (HEVC)', 'AV1']
    },
    ur: {
      stIdle: 'تیار', stConnecting: 'فون سے کنیکٹ ہو رہا ہے...', stRunning: 'منسلک — آئینہ چل رہا ہے',
      stStopping: 'محفوظ طریقے سے بند ہو رہا ہے...', stEnded: 'سیشن ختم ہو گیا', stError: 'سیشن مکمل نہیں ہو سکا',
      start: 'آئینہ شروع کریں', startBusy: 'کنیکٹ ہو رہا ہے...', stop: 'روکیں',
      connect: 'کنیکٹ', disconnect: 'منقطع', wireless: 'وائرلیس', connectedDevice: 'منسلک ڈیوائس',
      usbHint: 'یا فون کو USB سے جوڑیں — یہ خود بخود ظاہر ہو جائے گا', hostPlaceholder: '192.168.1.5:5555',
      refreshTitle: 'ڈیوائس کی فہرست تازہ کریں', themeTitle: 'تھیم تبدیل کریں', langTitle: 'زبان تبدیل کریں',
      minTitle: 'چھوٹا کریں', maxTitle: 'بڑا / بحال کریں', closeTitle: 'بند کریں',
      copyTitle: 'لاگ کاپی کریں', clearTitle: 'لاگ صاف کریں',
      qualityTitle: 'ڈسپلے کوالٹی اور کارکردگی',
      preset0: 'ہموار', preset1: 'متوازن', preset2: 'اعلیٰ کوالٹی', preset3: 'اپنی مرضی',
      maxSize: 'زیادہ سے زیادہ سائز', bitrate: 'بٹ ریٹ', maxFps: 'زیادہ سے زیادہ FPS', codec: 'کوڈیک',
      sizeNative: 'اصل', fpsDefault: 'خودکار',
      optionsTitle: 'اختیارات',
      optAudio: 'آڈیو چلائیں', optReadonly: 'صرف پڑھنے کے لیے (کوئی کنٹرول نہیں)', optStayAwake: 'اسکرین آن رکھیں',
      optBorderless: 'بغیر بارڈر ونڈو', optScreenOff: 'فون کی اسکرین بند کریں', optKeepActive: 'سیشن فعال رکھیں',
      optShowTouches: 'ٹچ دکھائیں', optPowerOffClose: 'بند کرنے پر فون آف کریں',
      optOnTop: 'ہمیشہ اوپر', optFullscreen: 'فل اسکرین',
      optRecord: 'اسکرین ریکارڈ کریں', recordNote: 'محفوظ MKV ویڈیو کے طور پر محفوظ ہوتی ہے', browse: 'منتخب کریں',
      logTitle: 'سیشن لاگ', copy: 'کاپی', clear: 'صاف کریں',
      emptyCmd: 'شروع کرنے کے لیے فون جوڑیں', emptyHint: '«آئینہ شروع کریں» دبائیں اور scrcpy و ADB کے تمام پیغامات یہاں نظر آئیں گے۔',
      foot: { idle: 'شروع ہونے کا انتظار', connecting: 'کنیکٹ ہو رہا ہے...', running: 'سیشن فعال ہے', stopping: 'بند ہو رہا ہے...', ended: 'سیشن ختم', error: 'شروع ناکام' },
      noDeviceOption: 'کوئی ڈیوائس نہیں — فون کو USB سے جوڑیں',
      stateReady: 'تیار', stateUnauthorized: 'غیر مجاز', stateOffline: 'آف لائن',
      stateAuthorizing: 'اجازت دی جا رہی ہے...', stateNoPerm: 'اجازت نہیں',
      transportUsb: 'USB', transportWifi: 'Wi-Fi',
      hNoDeviceSoft: 'کوئی فون نہیں ملا۔ فون کو USB سے جوڑیں، «USB ڈیبگنگ» فعال کریں، پھر تازہ کریں دبائیں۔',
      hNoDevice: 'کوئی ADB ڈیوائس دستیاب نہیں۔ کیبل اور USB ڈیبگنگ چیک کریں۔',
      hSelect: 'پہلے فہرست سے ڈیوائس منتخب کریں۔',
      hUnauthorized: 'فون کی اجازت نہیں۔ فون کی اسکرین کھولیں اور «USB ڈیبگنگ کی اجازت دیں» پر منظوری دیں، پھر تازہ کریں دبائیں۔',
      hOffline: 'فون آف لائن ہے۔ کیبل یا وائرلیس کنکشن دوبارہ جوڑیں، پھر تازہ کریں دبائیں۔',
      hWait: 'ڈیوائس تیار ہو رہی ہے... تھوڑا انتظار کریں پھر تازہ کریں دبائیں۔',
      hWifiEmpty: 'فون کا پتہ درج کریں جیسے 192.168.1.5:5555، پھر کنیکٹ دبائیں۔',
      hWifiFail: 'وائرلیس کنکشن ناکام۔ یقینی بنائیں کہ دونوں ڈیوائسز ایک ہی نیٹ ورک پر ہیں اور وائرلیس ڈیبگنگ فعال ہے۔',
      hWifiOk: 'وائرلیس کنکشن قائم ہو گیا۔',
      hMissingFiles: 'ضروری فائلیں غائب ہیں (scrcpy.exe، adb.exe یا scrcpy-server)۔ پوری پیکج دوبارہ نکالیں۔',
      hRecordDir: 'ریکارڈنگ محفوظ کرنے کے لیے درست فولڈر منتخب کریں۔',
      hGeneric: 'وجہ جاننے کے لیے سیشن لاگ دیکھیں۔',
      hDisconnected: 'فون سے کنکشن ٹوٹ گیا۔ کیبل یا نیٹ ورک چیک کریں اور دوبارہ کوشش کریں۔',
      hRecordSaved: 'سیشن ختم ہو گیا اور ریکارڈنگ کامیابی سے محفوظ ہو گئی۔',
      hVersion: 'سرور اور کلائنٹ کے ورژن مطابقت نہیں رکھتے۔ یقینی بنائیں کہ scrcpy-server v5.1 ایپ کے ساتھ موجود ہے۔',
      hRenderer: 'کمپیوٹر پر ڈسپلے شروع نہیں ہو سکا۔ گرافکس ڈرائیور اپ ڈیٹ کریں اور دوبارہ کوشش کریں۔',
      hAdbServer: 'ADB سرور شروع نہیں ہو سکا۔ ADB استعمال کرنے والے دیگر پروگرام بند کریں اور دوبارہ کوشش کریں۔',
      hRecordFail: 'ریکارڈنگ محفوظ نہیں ہو سکی۔ دوسرا فولڈر منتخب کریں یا خالی جگہ چیک کریں۔',
      hBusy: 'ایک سیشن پہلے ہی جاری ہے۔',
      hSpawn: 'scrcpy شروع نہیں ہو سکا۔ ایپلیکیشن فائلیں چیک کریں۔',
      tCopied: 'لاگ کلپ بورڈ پر کاپی ہو گیا', tNoLog: 'ابھی کاپی کرنے کے لیے کچھ نہیں', tCleared: 'لاگ صاف ہو گیا',
      tRecordSaved: 'ریکارڈنگ کامیابی سے محفوظ', openFolder: 'فولڈر کھولیں', tWifiOk: 'وائرلیس کنکشن قائم ہو گیا',
      quickSetup: 'فوری سیٹ اپ', quickSetupTitle: 'مرحلہ وار وائرلیس سیٹ اپ وزرڈ', wifiTitle: 'وائرلیس کنکشن',
      wizUsbTitle: 'USB کے ذریعے فوری فعال کریں (تمام ورژنز)',
      wizUsbDesc: 'tcpip 5555 فعال کرتا ہے، فون کا IP خودکار پڑھتا ہے اور بغیر کوئی کمانڈ لکھے کنیکٹ کر دیتا ہے۔',
      wizNoUsb: 'کوئی تیار USB ڈیوائس نہیں۔ فون کو کیبل سے جوڑیں، USB ڈیبگنگ فعال کریں، پھر تازہ کریں دبائیں۔',
      wizUsing: 'استعمال ہونے والی ڈیوائس: ', wizEnableBtn: 'وائرلیس فعال کریں اور کنیکٹ ہوں',
      wizStepTcpip: 'TCP موڈ فعال کریں (پورٹ 5555)', wizStepIp: 'فون کا IP پتہ پڑھیں', wizStepConnect: 'Wi-Fi کے ذریعے کنیکٹ کریں', wizOr: 'یا',
      wizPairTitle: 'اینڈرائیڈ 11 یا جدید کو پیئر کریں (وائرلیس ڈیبگنگ)',
      wizPairDesc: 'فون پر: ڈیولپر آپشنز ← وائرلیس ڈیبگنگ ← «پیئر ڈیوائس وِد پیئرنگ کوڈ»، پھر پتہ اور کوڈ یہاں کاپی کریں۔ ممکن ہو تو کنیکٹ پتہ خودکار تلاش ہو جاتا ہے۔',
      wizPairAddr: 'پیئرنگ پتہ (IP:پورٹ)', wizPairCode: 'پیئرنگ کوڈ', wizPairBtn: 'پیئر کریں',
      wizConnectAddr: 'کنیکٹ پتہ (وائرلیس ڈیبگنگ اسکرین سے IP:پورٹ)', wizConnectBtn: 'کنیکٹ',
      wizMaint: 'ADB دیکھ بھال', wizRestartAdbBtn: 'ADB سرور دوبارہ شروع کریں',
      wizRestarting: 'ADB سرور دوبارہ شروع ہو رہا ہے...', wizRestarted: 'ADB سرور دوبارہ شروع ہو گیا',
      wizTcpipFail: 'TCP موڈ فعال نہیں ہو سکا۔ یقینی بنائیں کہ فون کی اجازت ہے اور کیبل مستحکم ہے، پھر دوبارہ کوشش کریں۔',
      wizIpFail: 'IP پتہ نہیں پڑھا جا سکا۔ یقینی بنائیں کہ فون Wi-Fi سے منسلک ہے اور دوبارہ کوشش کریں۔',
      wizUsbDone: '{0} سے وائرلیس کنیکٹ ہو گیا',
      wizPairAddrErr: 'پیئرنگ پتہ IP:پورٹ کی صورت میں درج کریں (مثلاً 192.168.1.23:37123)۔',
      wizPairCodeErr: '6 ہندسوں کا پیئرنگ کوڈ درج کریں۔',
      wizPairOk: 'کامیابی سے پیئر ہو گیا۔',
      wizPairFail: 'پیئرنگ ناکام۔ پتہ، کوڈ اور یہ کہ فون اسی نیٹ ورک پر ہے، چیک کریں۔',
      wizPairWrongCode: 'پیئرنگ کوڈ غلط ہے۔ فون سے نیا کوڈ بنائیں اور دوبارہ کوشش کریں۔',
      wizPairUnreachable: 'فون تک رسائی نہیں ہو سکی۔ IP:پورٹ اور اسی Wi-Fi نیٹ ورک کو چیک کریں۔',
      wizPairNeedConnect: 'پیئر ہو گیا! اب مرکزی «وائرلیس ڈیبگنگ» اسکرین پر دکھایا گیا IP:پورٹ درج کریں اور «کنیکٹ» دبائیں۔',
      wizConnectAddrErr: 'کنیکٹ پتہ IP:پورٹ کی صورت میں درج کریں۔',
      wizConnectFail: 'کنکشن ناکام۔ IP:پورٹ (ہر پیئرنگ کے بعد بدل جاتا ہے) اور اسی نیٹ ورک کو چیک کریں۔',
      wizConnectOk: 'Wi-Fi کے ذریعے فون سے کنیکٹ ہو گیا۔',
      promoTitle: 'Couponier کے ساتھ زیادہ بچائیں، ہوشیاری سے خریدیں',
      promoDesc: 'دنیا بھر کے اسٹورز کے بہترین کوپنز اور ڈیلز — 5 زبانیں + AI اسسٹنٹ۔',
      promoCta: 'ویب سائٹ دیکھیں', promoTitleAttr: 'www.couponier.net براؤزر میں کھولیں', promoAd: 'اشتہار',
      sessionStart: 'نیا سیشن',
      sessionEnd: function (code) { return 'سیشن ختم (ایگزٹ کوڈ ' + code + ')'; },
      startAdb: function (host) { return '> adb connect ' + host; },
      codecs: ['H.264', 'H.265 (HEVC)', 'AV1']
    },
    id: {
      stIdle: 'Siap', stConnecting: 'Menghubungkan ke ponsel...', stRunning: 'Terhubung — sedang mencerminkan',
      stStopping: 'Menghentikan dengan aman...', stEnded: 'Sesi berakhir', stError: 'Sesi gagal',
      start: 'Mulai pencerminan', startBusy: 'Menghubungkan...', stop: 'Hentikan',
      connect: 'Hubungkan', disconnect: 'Putuskan', wireless: 'Nirkabel', connectedDevice: 'Perangkat terhubung',
      usbHint: 'Atau sambungkan via USB — akan muncul otomatis', hostPlaceholder: '192.168.1.5:5555',
      refreshTitle: 'Muat ulang daftar perangkat', themeTitle: 'Ganti tampilan', langTitle: 'Ganti bahasa',
      minTitle: 'Perkecil', maxTitle: 'Perbesar / Pulihkan', closeTitle: 'Tutup',
      copyTitle: 'Salin log', clearTitle: 'Hapus log',
      qualityTitle: 'Kualitas tampilan & performa',
      preset0: 'Lancar', preset1: 'Seimbang', preset2: 'Kualitas tinggi', preset3: 'Khusus',
      maxSize: 'Ukuran maks', bitrate: 'Bitrate', maxFps: 'FPS maks', codec: 'Codec',
      sizeNative: 'Asli', fpsDefault: 'Otomatis',
      optionsTitle: 'Opsi',
      optAudio: 'Putar audio', optReadonly: 'Hanya baca (tanpa kontrol)', optStayAwake: 'Layar tetap menyala',
      optBorderless: 'Jendela tanpa bingkai', optScreenOff: 'Matikan layar ponsel', optKeepActive: 'Jaga sesi tetap aktif',
      optShowTouches: 'Tampilkan sentuhan', optPowerOffClose: 'Matikan ponsel saat ditutup',
      optOnTop: 'Selalu di atas', optFullscreen: 'Layar penuh',
      optRecord: 'Rekam layar', recordNote: 'Disimpan sebagai video MKV yang aman', browse: 'Telusuri',
      logTitle: 'Log sesi', copy: 'Salin', clear: 'Hapus',
      emptyCmd: 'Hubungkan ponsel untuk memulai', emptyHint: 'Tekan “Mulai pencerminan” dan semua pesan scrcpy & ADB akan muncul di sini.',
      foot: { idle: 'Menunggu untuk mulai', connecting: 'Menghubungkan...', running: 'Sesi aktif', stopping: 'Menghentikan...', ended: 'Sesi berakhir', error: 'Gagal memulai' },
      noDeviceOption: 'Tidak ada perangkat — sambungkan ponsel via USB',
      stateReady: 'Siap', stateUnauthorized: 'Belum diizinkan', stateOffline: 'Offline',
      stateAuthorizing: 'Mengizinkan...', stateNoPerm: 'Tanpa izin',
      transportUsb: 'USB', transportWifi: 'Wi-Fi',
      hNoDeviceSoft: 'Ponsel tidak ditemukan. Sambungkan via USB, aktifkan “USB debugging”, lalu klik Muat ulang.',
      hNoDevice: 'Tidak ada perangkat ADB. Periksa kabel dan USB debugging.',
      hSelect: 'Pilih perangkat dari daftar terlebih dahulu.',
      hUnauthorized: 'Ponsel belum diizinkan. Buka layar ponsel, setujui “Izinkan USB debugging”, lalu muat ulang.',
      hOffline: 'Ponsel offline. Sambungkan ulang kabel atau koneksi nirkabel, lalu muat ulang.',
      hWait: 'Perangkat masih disiapkan... tunggu sebentar, lalu klik Muat ulang.',
      hWifiEmpty: 'Masukkan alamat ponsel seperti 192.168.1.5:5555, lalu klik Hubungkan.',
      hWifiFail: 'Koneksi nirkabel gagal. Pastikan kedua perangkat di jaringan yang sama dan wireless debugging aktif.',
      hWifiOk: 'Koneksi nirkabel berhasil.',
      hMissingFiles: 'File runtime hilang (scrcpy.exe, adb.exe, atau scrcpy-server). Ekstrak ulang paket lengkap.',
      hRecordDir: 'Pilih folder yang valid untuk menyimpan rekaman.',
      hGeneric: 'Periksa log sesi untuk mengetahui penyebabnya.',
      hDisconnected: 'Koneksi ke ponsel terputus. Periksa kabel atau jaringan lalu coba lagi.',
      hRecordSaved: 'Sesi berakhir dan rekaman berhasil disimpan.',
      hVersion: 'Versi server tidak cocok dengan klien. Pastikan scrcpy-server v5.1 ada di samping aplikasi.',
      hRenderer: 'Gagal memulai tampilan di PC. Perbarui driver grafis lalu coba lagi.',
      hAdbServer: 'Tidak dapat memulai server ADB. Tutup program lain yang memakai ADB lalu coba lagi.',
      hRecordFail: 'Gagal menyimpan rekaman. Pilih folder lain atau periksa ruang disk.',
      hBusy: 'Sesi sedang berjalan.',
      hSpawn: 'Tidak dapat menjalankan scrcpy. Periksa file aplikasi.',
      tCopied: 'Log disalin ke clipboard', tNoLog: 'Belum ada yang bisa disalin', tCleared: 'Log dihapus',
      tRecordSaved: 'Rekaman berhasil disimpan', openFolder: 'Buka folder', tWifiOk: 'Koneksi nirkabel berhasil',
      quickSetup: 'Atur cepat', quickSetupTitle: 'Panduan penyiapan nirkabel langkah demi langkah', wifiTitle: 'Koneksi nirkabel',
      wizUsbTitle: 'Aktifkan cepat via USB (semua versi)',
      wizUsbDesc: 'Mengaktifkan tcpip 5555, membaca IP ponsel otomatis, lalu terhubung tanpa mengetik perintah.',
      wizNoUsb: 'Tidak ada perangkat USB yang siap. Sambungkan ponsel via kabel, aktifkan USB debugging, lalu muat ulang.',
      wizUsing: 'Perangkat yang dipakai: ', wizEnableBtn: 'Aktifkan nirkabel & hubungkan',
      wizStepTcpip: 'Aktifkan mode TCP (port 5555)', wizStepIp: 'Baca alamat IP ponsel', wizStepConnect: 'Hubungkan via Wi-Fi', wizOr: 'atau',
      wizPairTitle: 'Pasangkan Android 11+ (Wireless debugging)',
      wizPairDesc: 'Di ponsel: Opsi developer → Wireless debugging → Pair device with pairing code, lalu salin alamat dan kode ke sini. Alamat koneksi dicari otomatis bila memungkinkan.',
      wizPairAddr: 'Alamat pairing (IP:port)', wizPairCode: 'Kode pairing', wizPairBtn: 'Pasangkan',
      wizConnectAddr: 'Alamat koneksi (IP:port dari layar Wireless debugging)', wizConnectBtn: 'Hubungkan',
      wizMaint: 'Pemeliharaan ADB', wizRestartAdbBtn: 'Mulai ulang server ADB',
      wizRestarting: 'Memulai ulang server ADB...', wizRestarted: 'Server ADB dimulai ulang',
      wizTcpipFail: 'Tidak dapat mengaktifkan mode TCP. Pastikan ponsel diizinkan dan kabel stabil, lalu coba lagi.',
      wizIpFail: 'Tidak dapat membaca alamat IP. Pastikan ponsel terhubung ke Wi-Fi lalu coba lagi.',
      wizUsbDone: 'Terhubung nirkabel ke {0}',
      wizPairAddrErr: 'Masukkan alamat pairing sebagai IP:port (mis. 192.168.1.23:37123).',
      wizPairCodeErr: 'Masukkan kode pairing 6 digit.',
      wizPairOk: 'Berhasil dipasangkan.',
      wizPairFail: 'Pairing gagal. Periksa alamat, kode, dan pastikan ponsel di jaringan yang sama.',
      wizPairWrongCode: 'Kode pairing salah. Buat kode baru di ponsel lalu coba lagi.',
      wizPairUnreachable: 'Tidak dapat menjangkau ponsel. Periksa IP:port dan jaringan Wi-Fi yang sama.',
      wizPairNeedConnect: 'Berhasil dipasangkan! Sekarang masukkan IP:port yang tampil di layar utama Wireless debugging lalu tekan Hubungkan.',
      wizConnectAddrErr: 'Masukkan alamat koneksi sebagai IP:port.',
      wizConnectFail: 'Koneksi gagal. Periksa IP:port (berubah setiap pairing) dan jaringan yang sama.',
      wizConnectOk: 'Terhubung ke ponsel via Wi-Fi.',
      promoTitle: 'Hemat lebih banyak, belanja lebih cerdas dengan Couponier',
      promoDesc: 'Kupon & promo terbaik dari toko seluruh dunia — 5 bahasa + asisten AI.',
      promoCta: 'Kunjungi situs', promoTitleAttr: 'Buka www.couponier.net di browser', promoAd: 'Iklan',
      sessionStart: 'Sesi baru',
      sessionEnd: function (code) { return 'Sesi berakhir (kode keluar ' + code + ')'; },
      startAdb: function (host) { return '> adb connect ' + host; },
      codecs: ['H.264', 'H.265 (HEVC)', 'AV1']
    },
    tr: {
      stIdle: 'Hazır', stConnecting: 'Telefona bağlanılıyor...', stRunning: 'Bağlandı — yansıtma aktif',
      stStopping: 'Güvenle durduruluyor...', stEnded: 'Oturum sona erdi', stError: 'Oturum başarısız',
      start: 'Yansıtmayı başlat', startBusy: 'Bağlanılıyor...', stop: 'Durdur',
      connect: 'Bağlan', disconnect: 'Bağlantıyı kes', wireless: 'Kablosuz', connectedDevice: 'Bağlı cihaz',
      usbHint: 'Veya USB ile bağlayın — otomatik görünür', hostPlaceholder: '192.168.1.5:5555',
      refreshTitle: 'Cihaz listesini yenile', themeTitle: 'Görünümü değiştir', langTitle: 'Dili değiştir',
      minTitle: 'Küçült', maxTitle: 'Büyüt / Geri yükle', closeTitle: 'Kapat',
      copyTitle: 'Günlüğü kopyala', clearTitle: 'Günlüğü temizle',
      qualityTitle: 'Görüntü kalitesi ve performans',
      preset0: 'Akıcı', preset1: 'Dengeli', preset2: 'Yüksek kalite', preset3: 'Özel',
      maxSize: 'Maks. boyut', bitrate: 'Bit hızı', maxFps: 'Maks. FPS', codec: 'Kodek',
      sizeNative: 'Özgün', fpsDefault: 'Otomatik',
      optionsTitle: 'Seçenekler',
      optAudio: 'Ses çal', optReadonly: 'Salt okunur (kontrol yok)', optStayAwake: 'Ekranı açık tut',
      optBorderless: 'Çerçevesiz pencere', optScreenOff: 'Telefon ekranını kapat', optKeepActive: 'Oturumu etkin tut',
      optShowTouches: 'Dokunuşları göster', optPowerOffClose: 'Kapanınca telefonu kapat',
      optOnTop: 'Her zaman üstte', optFullscreen: 'Tam ekran',
      optRecord: 'Ekranı kaydet', recordNote: 'Güvenli MKV videosu olarak kaydedilir', browse: 'Gözat',
      logTitle: 'Oturum günlüğü', copy: 'Kopyala', clear: 'Temizle',
      emptyCmd: 'Başlamak için telefonu bağlayın', emptyHint: '“Yansıtmayı başlat”a basın; tüm scrcpy ve ADB mesajları burada görünecek.',
      foot: { idle: 'Başlatma bekleniyor', connecting: 'Bağlanılıyor...', running: 'Oturum etkin', stopping: 'Durduruluyor...', ended: 'Oturum sona erdi', error: 'Başlatma başarısız' },
      noDeviceOption: 'Cihaz yok — telefonu USB ile bağlayın',
      stateReady: 'Hazır', stateUnauthorized: 'Yetkisiz', stateOffline: 'Çevrimdışı',
      stateAuthorizing: 'Yetkilendiriliyor...', stateNoPerm: 'İzin yok',
      transportUsb: 'USB', transportWifi: 'Wi-Fi',
      hNoDeviceSoft: 'Telefon bulunamadı. USB ile bağlayın, “USB hata ayıklama”yı açın, ardından Yenile’ye basın.',
      hNoDevice: 'ADB cihazı yok. Kabloyu ve USB hata ayıklamayı kontrol edin.',
      hSelect: 'Önce listeden bir cihaz seçin.',
      hUnauthorized: 'Telefon yetkisiz. Ekranı açın, “USB hata ayıklamaya izin ver”i onaylayın, ardından yenileyin.',
      hOffline: 'Telefon çevrimdışı. Kabloyu veya kablosuz bağlantıyı yeniden kurun, ardından yenileyin.',
      hWait: 'Cihaz hâlâ hazırlanıyor... biraz bekleyip Yenile’ye basın.',
      hWifiEmpty: '192.168.1.5:5555 gibi telefon adresini girin, ardından Bağlan’a basın.',
      hWifiFail: 'Kablosuz bağlantı başarısız. İki cihazın aynı ağda olduğundan ve kablosuz hata ayıklamanın açık olduğundan emin olun.',
      hWifiOk: 'Kablosuz bağlantı kuruldu.',
      hMissingFiles: 'Çalışma dosyaları eksik (scrcpy.exe, adb.exe veya scrcpy-server). Paketin tamamını yeniden çıkarın.',
      hRecordDir: 'Kayıt için geçerli bir klasör seçin.',
      hGeneric: 'Nedeni görmek için oturum günlüğüne bakın.',
      hDisconnected: 'Telefonla bağlantı koptu. Kabloyu veya ağı kontrol edip tekrar deneyin.',
      hRecordSaved: 'Oturum sona erdi ve kayıt başarıyla kaydedildi.',
      hVersion: 'Sunucu sürümü istemciyle uyuşmuyor. scrcpy-server v5.1’in uygulamanın yanında olduğundan emin olun.',
      hRenderer: 'PC’de görüntü başlatılamadı. Ekran kartı sürücünüzü güncelleyip tekrar deneyin.',
      hAdbServer: 'ADB sunucusu başlatılamadı. ADB kullanan diğer programları kapatıp tekrar deneyin.',
      hRecordFail: 'Kayıt kaydedilemedi. Başka bir klasör seçin veya boş disk alanını kontrol edin.',
      hBusy: 'Zaten devam eden bir oturum var.',
      hSpawn: 'scrcpy başlatılamadı. Uygulama dosyalarını kontrol edin.',
      tCopied: 'Günlük panoya kopyalandı', tNoLog: 'Henüz kopyalanacak bir şey yok', tCleared: 'Günlük temizlendi',
      tRecordSaved: 'Kayıt başarıyla kaydedildi', openFolder: 'Klasörü aç', tWifiOk: 'Kablosuz bağlantı kuruldu',
      quickSetup: 'Hızlı kurulum', quickSetupTitle: 'Adım adım kablosuz kurulum sihirbazı', wifiTitle: 'Kablosuz bağlantı',
      wizUsbTitle: 'USB ile hızlı etkinleştirme (tüm sürümler)',
      wizUsbDesc: 'tcpip 5555’i etkinleştirir, telefonun IP’sini otomatik okur ve komut yazmadan bağlanır.',
      wizNoUsb: 'Hazır USB cihazı yok. Telefonu kabloyla bağlayın, USB hata ayıklamayı açın, ardından yenileyin.',
      wizUsing: 'Kullanılan cihaz: ', wizEnableBtn: 'Kablosuzu etkinleştir ve bağlan',
      wizStepTcpip: 'TCP modunu etkinleştir (port 5555)', wizStepIp: 'Telefonun IP adresini oku', wizStepConnect: 'Wi-Fi ile bağlan', wizOr: 'veya',
      wizPairTitle: 'Android 11+ eşleştir (Kablosuz hata ayıklama)',
      wizPairDesc: 'Telefonda: Geliştirici seçenekleri → Kablosuz hata ayıklama → Cihazı eşleştirme koduyla eşleştir, ardından adres ve kodu buraya kopyalayın. Bağlantı adresi mümkünse otomatik bulunur.',
      wizPairAddr: 'Eşleştirme adresi (IP:port)', wizPairCode: 'Eşleştirme kodu', wizPairBtn: 'Eşleştir',
      wizConnectAddr: 'Bağlantı adresi (Kablosuz hata ayıklama ekranındaki IP:port)', wizConnectBtn: 'Bağlan',
      wizMaint: 'ADB bakımı', wizRestartAdbBtn: 'ADB sunucusunu yeniden başlat',
      wizRestarting: 'ADB sunucusu yeniden başlatılıyor...', wizRestarted: 'ADB sunucusu yeniden başlatıldı',
      wizTcpipFail: 'TCP modu etkinleştirilemedi. Telefonun yetkili ve kablonun sağlam olduğundan emin olup tekrar deneyin.',
      wizIpFail: 'IP adresi okunamadı. Telefonun Wi-Fi’ye bağlı olduğundan emin olup tekrar deneyin.',
      wizUsbDone: '{0} adresine kablosuz bağlanıldı',
      wizPairAddrErr: 'Eşleştirme adresini IP:port biçiminde girin (ör. 192.168.1.23:37123).',
      wizPairCodeErr: '6 haneli eşleştirme kodunu girin.',
      wizPairOk: 'Başarıyla eşleştirildi.',
      wizPairFail: 'Eşleştirme başarısız. Adresi, kodu ve telefonun aynı ağda olduğunu kontrol edin.',
      wizPairWrongCode: 'Eşleştirme kodu yanlış. Telefonda yeni bir kod oluşturup tekrar deneyin.',
      wizPairUnreachable: 'Telefona ulaşılamadı. IP:port ve aynı Wi-Fi ağını kontrol edin.',
      wizPairNeedConnect: 'Eşleştirildi! Şimdi ana Kablosuz hata ayıklama ekranındaki IP:port’u girip Bağlan’a basın.',
      wizConnectAddrErr: 'Bağlantı adresini IP:port biçiminde girin.',
      wizConnectFail: 'Bağlantı başarısız. IP:port (her eşleştirmede değişir) ve aynı ağı kontrol edin.',
      wizConnectOk: 'Telefona Wi-Fi ile bağlanıldı.',
      promoTitle: 'Couponier ile daha çok tasarruf edin, daha akıllı alışveriş yapın',
      promoDesc: 'Dünya genelindeki mağazalardan en iyi kuponlar ve fırsatlar — 5 dil + yapay zekâ asistanı.',
      promoCta: 'Siteyi ziyaret et', promoTitleAttr: 'www.couponier.net adresini tarayıcıda aç', promoAd: 'Reklam',
      sessionStart: 'Yeni oturum',
      sessionEnd: function (code) { return 'Oturum sona erdi (çıkış kodu ' + code + ')'; },
      startAdb: function (host) { return '> adb connect ' + host; },
      codecs: ['H.264', 'H.265 (HEVC)', 'AV1']
    },
    fa: {
      stIdle: 'آماده', stConnecting: 'در حال اتصال به گوشی...', stRunning: 'متصل — آینه فعال است',
      stStopping: 'در حال توقف ایمن...', stEnded: 'جلسه پایان یافت', stError: 'جلسه ناموفق بود',
      start: 'شروع آینه‌کردن', startBusy: 'در حال اتصال...', stop: 'توقف',
      connect: 'اتصال', disconnect: 'قطع اتصال', wireless: 'بی‌سیم', connectedDevice: 'دستگاه متصل',
      usbHint: 'یا گوشی را با USB وصل کنید — خودکار نمایش داده می‌شود', hostPlaceholder: '192.168.1.5:5555',
      refreshTitle: 'به‌روزرسانی فهرست دستگاه‌ها', themeTitle: 'تغییر پوسته', langTitle: 'تغییر زبان',
      minTitle: 'کوچک‌کردن', maxTitle: 'بزرگ‌کردن / بازیابی', closeTitle: 'بستن',
      copyTitle: 'کپی گزارش', clearTitle: 'پاک‌کردن گزارش',
      qualityTitle: 'کیفیت تصویر و کارایی',
      preset0: 'روان', preset1: 'متعادل', preset2: 'کیفیت بالا', preset3: 'سفارشی',
      maxSize: 'حداکثر اندازه', bitrate: 'نرخ بیت', maxFps: 'حداکثر FPS', codec: 'کدک',
      sizeNative: 'اصلی', fpsDefault: 'خودکار',
      optionsTitle: 'گزینه‌ها',
      optAudio: 'پخش صدا', optReadonly: 'فقط خواندنی (بدون کنترل)', optStayAwake: 'روشن نگه‌داشتن صفحه',
      optBorderless: 'پنجره بدون حاشیه', optScreenOff: 'خاموش‌کردن صفحه گوشی', optKeepActive: 'فعال نگه‌داشتن جلسه',
      optShowTouches: 'نمایش لمس‌ها', optPowerOffClose: 'خاموش‌کردن گوشی هنگام بستن',
      optOnTop: 'همیشه در بالا', optFullscreen: 'تمام‌صفحه',
      optRecord: 'ضبط صفحه', recordNote: 'به‌صورت ویدیوی امن MKV ذخیره می‌شود', browse: 'مرور',
      logTitle: 'گزارش جلسه', copy: 'کپی', clear: 'پاک‌کردن',
      emptyCmd: 'برای شروع گوشی را وصل کنید', emptyHint: '«شروع آینه‌کردن» را بزنید تا همه پیام‌های scrcpy و ADB اینجا نمایش داده شوند.',
      foot: { idle: 'در انتظار شروع', connecting: 'در حال اتصال...', running: 'جلسه فعال است', stopping: 'در حال توقف...', ended: 'جلسه پایان یافت', error: 'شروع ناموفق' },
      noDeviceOption: 'دستگاهی نیست — گوشی را با USB وصل کنید',
      stateReady: 'آماده', stateUnauthorized: 'غیرمجاز', stateOffline: 'آفلاین',
      stateAuthorizing: 'در حال مجوزدهی...', stateNoPerm: 'بدون مجوز',
      transportUsb: 'USB', transportWifi: 'Wi-Fi',
      hNoDeviceSoft: 'گوشی پیدا نشد. گوشی را با USB وصل کنید، «اشکال‌زدایی USB» را فعال کنید، سپس به‌روزرسانی را بزنید.',
      hNoDevice: 'دستگاه ADB در دسترس نیست. کابل و اشکال‌زدایی USB را بررسی کنید.',
      hSelect: 'ابتدا دستگاهی از فهرست انتخاب کنید.',
      hUnauthorized: 'گوشی مجاز نیست. صفحه گوشی را باز کنید و «اجازه اشکال‌زدایی USB» را تأیید کنید، سپس به‌روزرسانی کنید.',
      hOffline: 'گوشی آفلاین است. کابل یا اتصال بی‌سیم را دوباره وصل کنید، سپس به‌روزرسانی کنید.',
      hWait: 'دستگاه در حال آماده‌سازی است... کمی صبر کنید سپس به‌روزرسانی را بزنید.',
      hWifiEmpty: 'نشانی گوشی مانند 192.168.1.5:5555 را وارد کنید، سپس اتصال را بزنید.',
      hWifiFail: 'اتصال بی‌سیم ناموفق بود. مطمئن شوید هر دو دستگاه روی یک شبکه‌اند و اشکال‌زدایی بی‌سیم فعال است.',
      hWifiOk: 'اتصال بی‌سیم برقرار شد.',
      hMissingFiles: 'فایل‌های اجرایی ناقص‌اند (scrcpy.exe، adb.exe یا scrcpy-server). بسته کامل را دوباره استخراج کنید.',
      hRecordDir: 'پوشه معتبری برای ذخیره ضبط انتخاب کنید.',
      hGeneric: 'برای یافتن علت، گزارش جلسه را بررسی کنید.',
      hDisconnected: 'اتصال به گوشی قطع شد. کابل یا شبکه را بررسی کرده و دوباره تلاش کنید.',
      hRecordSaved: 'جلسه پایان یافت و ضبط با موفقیت ذخیره شد.',
      hVersion: 'نسخه سرور با کلاینت مطابقت ندارد. مطمئن شوید scrcpy-server v5.1 کنار برنامه است.',
      hRenderer: 'نمایش در رایانه شروع نشد. درایور گرافیک را به‌روزرسانی کرده و دوباره تلاش کنید.',
      hAdbServer: 'سرور ADB شروع نشد. برنامه‌های دیگری که از ADB استفاده می‌کنند را ببندید و دوباره تلاش کنید.',
      hRecordFail: 'ذخیره ضبط ناموفق بود. پوشه دیگری انتخاب کنید یا فضای خالی دیسک را بررسی کنید.',
      hBusy: 'یک جلسه از قبل در حال اجراست.',
      hSpawn: 'scrcpy اجرا نشد. فایل‌های برنامه را بررسی کنید.',
      tCopied: 'گزارش در کلیپ‌بورد کپی شد', tNoLog: 'هنوز چیزی برای کپی نیست', tCleared: 'گزارش پاک شد',
      tRecordSaved: 'ضبط با موفقیت ذخیره شد', openFolder: 'بازکردن پوشه', tWifiOk: 'اتصال بی‌سیم برقرار شد',
      quickSetup: 'راه‌اندازی سریع', quickSetupTitle: 'جادوگر گام‌به‌گام اتصال بی‌سیم', wifiTitle: 'اتصال بی‌سیم',
      wizUsbTitle: 'فعال‌سازی سریع با USB (همه نسخه‌ها)',
      wizUsbDesc: 'tcpip 5555 را فعال می‌کند، نشانی IP گوشی را خودکار می‌خواند و بدون نوشتن هیچ فرمانی متصل می‌شود.',
      wizNoUsb: 'دستگاه USB آماده‌ای نیست. گوشی را با کابل وصل کنید، اشکال‌زدایی USB را فعال کنید، سپس به‌روزرسانی کنید.',
      wizUsing: 'دستگاه مورد استفاده: ', wizEnableBtn: 'فعال‌سازی بی‌سیم و اتصال',
      wizStepTcpip: 'فعال‌سازی حالت TCP (درگاه 5555)', wizStepIp: 'خواندن نشانی IP گوشی', wizStepConnect: 'اتصال از طریق Wi-Fi', wizOr: 'یا',
      wizPairTitle: 'جفت‌سازی اندروید ۱۱ به بعد (اشکال‌زدایی بی‌سیم)',
      wizPairDesc: 'در گوشی: گزینه‌های توسعه‌دهنده ← اشکال‌زدایی بی‌سیم ← «جفت‌سازی دستگاه با کد جفت‌سازی»، سپس نشانی و کد را اینجا کپی کنید. در صورت امکان نشانی اتصال خودکار پیدا می‌شود.',
      wizPairAddr: 'نشانی جفت‌سازی (IP:درگاه)', wizPairCode: 'کد جفت‌سازی', wizPairBtn: 'جفت‌سازی',
      wizConnectAddr: 'نشانی اتصال (IP:درگاه از صفحه اشکال‌زدایی بی‌سیم)', wizConnectBtn: 'اتصال',
      wizMaint: 'نگهداری ADB', wizRestartAdbBtn: 'راه‌اندازی مجدد سرور ADB',
      wizRestarting: 'در حال راه‌اندازی مجدد سرور ADB...', wizRestarted: 'سرور ADB دوباره راه‌اندازی شد',
      wizTcpipFail: 'فعال‌سازی حالت TCP ممکن نشد. مطمئن شوید گوشی مجاز است و کابل سالم است، سپس دوباره تلاش کنید.',
      wizIpFail: 'خواندن نشانی IP ممکن نشد. مطمئن شوید گوشی به Wi-Fi متصل است و دوباره تلاش کنید.',
      wizUsbDone: 'اتصال بی‌سیم به {0} برقرار شد',
      wizPairAddrErr: 'نشانی جفت‌سازی را به شکل IP:درگاه وارد کنید (مثلاً 192.168.1.23:37123).',
      wizPairCodeErr: 'کد جفت‌سازی ۶ رقمی را وارد کنید.',
      wizPairOk: 'جفت‌سازی با موفقیت انجام شد.',
      wizPairFail: 'جفت‌سازی ناموفق بود. نشانی، کد و هم‌شبکه‌بودن گوشی را بررسی کنید.',
      wizPairWrongCode: 'کد جفت‌سازی نادرست است. کد جدیدی در گوشی بسازید و دوباره تلاش کنید.',
      wizPairUnreachable: 'دسترسی به گوشی ممکن نشد. نشانی IP:درگاه و شبکه Wi-Fi مشترک را بررسی کنید.',
      wizPairNeedConnect: 'جفت‌سازی شد! اکنون IP:درگاه نمایش‌داده‌شده در صفحه اصلی اشکال‌زدایی بی‌سیم را وارد کرده و «اتصال» را بزنید.',
      wizConnectAddrErr: 'نشانی اتصال را به شکل IP:درگاه وارد کنید.',
      wizConnectFail: 'اتصال ناموفق بود. IP:درگاه (پس از هر جفت‌سازی تغییر می‌کند) و شبکه مشترک را بررسی کنید.',
      wizConnectOk: 'اتصال از طریق Wi-Fi به گوشی برقرار شد.',
      promoTitle: 'با کوپونیر بیشتر صرفه‌جویی کنید و هوشمندانه‌تر خرید کنید',
      promoDesc: 'بهترین کدهای تخفیف و پیشنهادها از فروشگاه‌های سراسر جهان — ۵ زبان + دستیار هوش مصنوعی.',
      promoCta: 'بازدید از سایت', promoTitleAttr: 'بازکردن www.couponier.net در مرورگر', promoAd: 'تبلیغ',
      sessionStart: 'جلسه جدید',
      sessionEnd: function (code) { return 'جلسه پایان یافت (کد خروج ' + code + ')'; },
      startAdb: function (host) { return '> adb connect ' + host; },
      codecs: ['H.264', 'H.265 (HEVC)', 'AV1']
    },
    fr: {
      stIdle: 'Prêt', stConnecting: 'Connexion au téléphone...', stRunning: 'Connecté — mise en miroir active',
      stStopping: 'Arrêt sécurisé...', stEnded: 'Session terminée', stError: 'Échec de la session',
      start: 'Démarrer le miroir', startBusy: 'Connexion...', stop: 'Arrêter',
      connect: 'Connecter', disconnect: 'Déconnecter', wireless: 'Sans fil', connectedDevice: 'Appareil connecté',
      usbHint: 'Ou connectez via USB — il apparaîtra automatiquement', hostPlaceholder: '192.168.1.5:5555',
      refreshTitle: 'Actualiser la liste des appareils', themeTitle: 'Changer l’apparence', langTitle: 'Changer de langue',
      minTitle: 'Réduire', maxTitle: 'Agrandir / Restaurer', closeTitle: 'Fermer',
      copyTitle: 'Copier le journal', clearTitle: 'Effacer le journal',
      qualityTitle: 'Qualité d’affichage et performances',
      preset0: 'Fluide', preset1: 'Équilibré', preset2: 'Haute qualité', preset3: 'Personnalisé',
      maxSize: 'Taille max', bitrate: 'Débit', maxFps: 'FPS max', codec: 'Codec',
      sizeNative: 'Native', fpsDefault: 'Auto',
      optionsTitle: 'Options',
      optAudio: 'Lire l’audio', optReadonly: 'Lecture seule (sans contrôle)', optStayAwake: 'Garder l’écran allumé',
      optBorderless: 'Fenêtre sans bordure', optScreenOff: 'Éteindre l’écran du téléphone', optKeepActive: 'Garder la session active',
      optShowTouches: 'Afficher les appuis', optPowerOffClose: 'Éteindre le téléphone à la fermeture',
      optOnTop: 'Toujours au premier plan', optFullscreen: 'Plein écran',
      optRecord: 'Enregistrer l’écran', recordNote: 'Enregistré en vidéo MKV sûre', browse: 'Parcourir',
      logTitle: 'Journal de session', copy: 'Copier', clear: 'Effacer',
      emptyCmd: 'Connectez votre téléphone pour commencer', emptyHint: 'Appuyez sur « Démarrer le miroir » ; tous les messages scrcpy et ADB apparaîtront ici.',
      foot: { idle: 'En attente de démarrage', connecting: 'Connexion...', running: 'Session active', stopping: 'Arrêt...', ended: 'Session terminée', error: 'Échec du démarrage' },
      noDeviceOption: 'Aucun appareil — connectez un téléphone via USB',
      stateReady: 'Prêt', stateUnauthorized: 'Non autorisé', stateOffline: 'Hors ligne',
      stateAuthorizing: 'Autorisation...', stateNoPerm: 'Sans autorisation',
      transportUsb: 'USB', transportWifi: 'Wi-Fi',
      hNoDeviceSoft: 'Aucun téléphone détecté. Branchez-le en USB, activez « Débogage USB », puis cliquez sur Actualiser.',
      hNoDevice: 'Aucun appareil ADB disponible. Vérifiez le câble et le débogage USB.',
      hSelect: 'Sélectionnez d’abord un appareil dans la liste.',
      hUnauthorized: 'Téléphone non autorisé. Déverrouillez-le, acceptez « Autoriser le débogage USB », puis actualisez.',
      hOffline: 'Téléphone hors ligne. Rebranchez le câble ou la connexion sans fil, puis actualisez.',
      hWait: 'L’appareil se prépare... patientez un instant, puis cliquez sur Actualiser.',
      hWifiEmpty: 'Saisissez l’adresse du téléphone, par ex. 192.168.1.5:5555, puis cliquez sur Connecter.',
      hWifiFail: 'Échec de la connexion sans fil. Vérifiez que les deux appareils partagent le même réseau et que le débogage sans fil est activé.',
      hWifiOk: 'Connexion sans fil établie.',
      hMissingFiles: 'Fichiers d’exécution manquants (scrcpy.exe, adb.exe ou scrcpy-server). Extrayez à nouveau le paquet complet.',
      hRecordDir: 'Choisissez un dossier valide pour enregistrer.',
      hGeneric: 'Consultez le journal de session pour connaître la cause.',
      hDisconnected: 'La connexion au téléphone a été perdue. Vérifiez le câble ou le réseau puis réessayez.',
      hRecordSaved: 'Session terminée et enregistrement sauvegardé avec succès.',
      hVersion: 'La version du serveur ne correspond pas au client. Assurez-vous que scrcpy-server v5.1 se trouve à côté de l’application.',
      hRenderer: 'Échec du démarrage de l’affichage sur le PC. Mettez à jour le pilote graphique puis réessayez.',
      hAdbServer: 'Impossible de démarrer le serveur ADB. Fermez les autres programmes utilisant ADB puis réessayez.',
      hRecordFail: 'Échec de l’enregistrement. Choisissez un autre dossier ou vérifiez l’espace disque.',
      hBusy: 'Une session est déjà en cours.',
      hSpawn: 'Impossible de lancer scrcpy. Vérifiez les fichiers de l’application.',
      tCopied: 'Journal copié dans le presse-papiers', tNoLog: 'Rien à copier pour le moment', tCleared: 'Journal effacé',
      tRecordSaved: 'Enregistrement sauvegardé', openFolder: 'Ouvrir le dossier', tWifiOk: 'Connexion sans fil établie',
      quickSetup: 'Configuration rapide', quickSetupTitle: 'Assistant de configuration sans fil pas à pas', wifiTitle: 'Connexion sans fil',
      wizUsbTitle: 'Activation rapide via USB (toutes versions)',
      wizUsbDesc: 'Active tcpip 5555, lit l’adresse IP du téléphone automatiquement et se connecte sans aucune commande à taper.',
      wizNoUsb: 'Aucun appareil USB prêt. Branchez le téléphone, activez le débogage USB, puis actualisez.',
      wizUsing: 'Appareil utilisé : ', wizEnableBtn: 'Activer le sans-fil et connecter',
      wizStepTcpip: 'Activer le mode TCP (port 5555)', wizStepIp: 'Lire l’adresse IP du téléphone', wizStepConnect: 'Connecter via Wi-Fi', wizOr: 'ou',
      wizPairTitle: 'Associer Android 11+ (Débogage sans fil)',
      wizPairDesc: 'Sur le téléphone : Options pour les développeurs → Débogage sans fil → Associer l’appareil avec un code, puis copiez l’adresse et le code ici. L’adresse de connexion est détectée automatiquement si possible.',
      wizPairAddr: 'Adresse d’association (IP:port)', wizPairCode: 'Code d’association', wizPairBtn: 'Associer',
      wizConnectAddr: 'Adresse de connexion (IP:port de l’écran Débogage sans fil)', wizConnectBtn: 'Connecter',
      wizMaint: 'Maintenance ADB', wizRestartAdbBtn: 'Redémarrer le serveur ADB',
      wizRestarting: 'Redémarrage du serveur ADB...', wizRestarted: 'Serveur ADB redémarré',
      wizTcpipFail: 'Impossible d’activer le mode TCP. Vérifiez que le téléphone est autorisé et le câble stable, puis réessayez.',
      wizIpFail: 'Impossible de lire l’adresse IP. Vérifiez que le téléphone est connecté au Wi-Fi puis réessayez.',
      wizUsbDone: 'Connecté sans fil à {0}',
      wizPairAddrErr: 'Saisissez l’adresse d’association au format IP:port (ex. 192.168.1.23:37123).',
      wizPairCodeErr: 'Saisissez le code d’association à 6 chiffres.',
      wizPairOk: 'Association réussie.',
      wizPairFail: 'Échec de l’association. Vérifiez l’adresse, le code et que le téléphone est sur le même réseau.',
      wizPairWrongCode: 'Code d’association incorrect. Générez un nouveau code sur le téléphone et réessayez.',
      wizPairUnreachable: 'Téléphone injoignable. Vérifiez l’IP:port et le même réseau Wi-Fi.',
      wizPairNeedConnect: 'Associé ! Saisissez maintenant l’IP:port affiché sur l’écran principal Débogage sans fil puis appuyez sur Connecter.',
      wizConnectAddrErr: 'Saisissez l’adresse de connexion au format IP:port.',
      wizConnectFail: 'Échec de la connexion. Vérifiez l’IP:port (il change après chaque association) et le même réseau.',
      wizConnectOk: 'Connecté au téléphone via Wi-Fi.',
      promoTitle: 'Économisez plus, achetez plus intelligemment avec Couponier',
      promoDesc: 'Les meilleurs coupons et offres de boutiques du monde entier — 5 langues + assistant IA.',
      promoCta: 'Visiter le site', promoTitleAttr: 'Ouvrir www.couponier.net dans le navigateur', promoAd: 'Publicité',
      sessionStart: 'Nouvelle session',
      sessionEnd: function (code) { return 'Session terminée (code de sortie ' + code + ')'; },
      startAdb: function (host) { return '> adb connect ' + host; },
      codecs: ['H.264', 'H.265 (HEVC)', 'AV1']
    }
  };

  var LANG_LIST = [
    { code: 'ar', name: 'العربية' },
    { code: 'en', name: 'English' },
    { code: 'ur', name: 'اردو' },
    { code: 'id', name: 'Bahasa Indonesia' },
    { code: 'tr', name: 'Türkçe' },
    { code: 'fa', name: 'فارسی' },
    { code: 'fr', name: 'Français' }
  ];
  var RTL_LANGS = { ar: true, ur: true, fa: true };

  function T() { return I18N[S.lang]; }

  /* ------------------------------------------------------------------ */
  /* State                                                               */
  /* ------------------------------------------------------------------ */

  var S = {
    lang: 'ar', theme: 'dark',
    settings: clone(DEFAULTS),
    devices: [], selected: '', lastSerial: '', pendingHost: '',
    running: false, starting: false, stopping: false, adbBusy: false, pollBusy: false, manualPoll: false,
    recording: false, recordPath: '', recStart: 0, recTimer: null,
    status: 'idle', hint: { key: null, kind: 'info', custom: null },
    logs: [], lineBuf: '', lastErrorLine: '', renderInfo: '',
    init: null, windowMaximized: false,
    adbWait: {}, taskSeq: 0,
    promoHidden: false, promoDismissedAt: 0,
    wizard: { running: false, pairRunning: false, restarting: false, afterPoll: null }
  };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function $(id) { return document.getElementById(id); }

  function loadStore() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return;
      var data = JSON.parse(raw);
      if (typeof data.lang === 'string' && I18N[data.lang]) S.lang = data.lang;
      if (data.theme === 'dark' || data.theme === 'light') S.theme = data.theme;
      if (typeof data.lastSerial === 'string') S.lastSerial = data.lastSerial;
      if (typeof data.promoDismissedAt === 'number' && data.promoDismissedAt > 0) {
        S.promoDismissedAt = data.promoDismissedAt;
        if (Date.now() - data.promoDismissedAt < PROMO_SNOOZE_MS) S.promoHidden = true;
      }
      if (data.settings && typeof data.settings === 'object') {
        var s = data.settings;
        Object.keys(DEFAULTS).forEach(function (k) {
          if (typeof s[k] === typeof DEFAULTS[k]) S.settings[k] = s[k];
        });
        S.settings.size = clampInt(S.settings.size, 0, SIZE_VALUES.length - 1, DEFAULTS.size);
        S.settings.bitrate = clampInt(S.settings.bitrate, 0, BITRATE_VALUES.length - 1, DEFAULTS.bitrate);
        S.settings.fps = clampInt(S.settings.fps, 0, FPS_VALUES.length - 1, DEFAULTS.fps);
        S.settings.codec = clampInt(S.settings.codec, 0, CODEC_VALUES.length - 1, DEFAULTS.codec);
        S.settings.preset = clampInt(S.settings.preset, 0, 3, DEFAULTS.preset);
      }
    } catch (e) { /* ignore corrupted storage */ }
  }

  function clampInt(v, lo, hi, def) {
    v = parseInt(v, 10);
    if (isNaN(v) || v < lo || v > hi) return def;
    return v;
  }

  function persist() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({
        lang: S.lang, theme: S.theme, settings: S.settings, lastSerial: S.lastSerial,
        promoDismissedAt: S.promoDismissedAt || 0
      }));
    } catch (e) { /* ignore */ }
  }

  function post(msg) {
    if (wv) wv.postMessage(msg);
  }

  /* ------------------------------------------------------------------ */
  /* Theme / language                                                    */
  /* ------------------------------------------------------------------ */

  function applyTheme(notify) {
    document.documentElement.dataset.theme = S.theme;
    var u = $('themeIcon');
    if (u) u.setAttribute('href', S.theme === 'dark' ? '#i-sun' : '#i-moon');
    if (notify) post('ACTION:theme\nTHEME:' + S.theme);
  }

  function applyLang() {
    var rtl = !!RTL_LANGS[S.lang];
    document.documentElement.lang = S.lang;
    document.documentElement.dir = rtl ? 'rtl' : 'ltr';
    document.title = 'Screnova';
    var t = T();
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var k = el.getAttribute('data-i18n');
      if (typeof t[k] === 'string') el.textContent = t[k];
    });
    document.querySelectorAll('[data-i18n-title]').forEach(function (el) {
      var k = el.getAttribute('data-i18n-title');
      if (typeof t[k] === 'string') el.title = t[k];
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
      var k = el.getAttribute('data-i18n-placeholder');
      if (typeof t[k] === 'string') el.placeholder = t[k];
    });
    $('langCode').textContent = S.lang.toUpperCase();
    document.querySelectorAll('#langMenu .lang-item').forEach(function (b) {
      b.classList.toggle('active', b.dataset.lang === S.lang);
    });
    populateSelects();
    syncControls();
    renderDevices();
    renderStatus();
    renderAlert();
    renderInfoChip();
    rerenderLog();
    updateAvailability();
  }

  function buildLangMenu() {
    var menu = $('langMenu');
    if (!menu) return;
    menu.innerHTML = '';
    LANG_LIST.forEach(function (l) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'lang-item';
      b.dataset.lang = l.code;
      var nm = document.createElement('span');
      nm.className = 'lang-name';
      nm.setAttribute('dir', 'auto');
      nm.textContent = l.name;
      var cd = document.createElement('span');
      cd.className = 'lang-code';
      cd.textContent = l.code.toUpperCase();
      var ic = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      ic.setAttribute('class', 'icon');
      var use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
      use.setAttribute('href', '#i-check');
      ic.appendChild(use);
      b.appendChild(nm);
      b.appendChild(cd);
      b.appendChild(ic);
      b.addEventListener('click', function () { setLang(l.code); });
      menu.appendChild(b);
    });
  }

  function setLang(code) {
    if (!I18N[code]) return;
    S.lang = code;
    closeLangMenu();
    applyLang();
    persist();
  }

  function openLangMenu() {
    $('langMenu').hidden = false;
    $('langBtn').setAttribute('aria-expanded', 'true');
  }

  function closeLangMenu() {
    var menu = $('langMenu');
    if (!menu || menu.hidden) return;
    menu.hidden = true;
    $('langBtn').setAttribute('aria-expanded', 'false');
  }

  /* ------------------------------------------------------------------ */
  /* Devices                                                             */
  /* ------------------------------------------------------------------ */

  function parseDevices(text) {
    var out = [];
    var started = false;
    String(text || '').split(/\r?\n/).forEach(function (raw) {
      var line = raw.trim();
      if (!line) return;
      if (line.indexOf('List of devices attached') >= 0) { started = true; return; }
      if (!started) return;
      var parts = line.split(/\s+/);
      if (parts.length < 2) return;
      var serial = parts[0];
      var state = parts[1];
      var model = '';
      for (var i = 2; i < parts.length; i++) {
        if (parts[i].indexOf('model:') === 0) model = parts[i].slice(6).replace(/_/g, ' ');
      }
      out.push({ serial: serial, state: state, model: model || serial });
    });
    return out;
  }

  function stateInfo(dev) {
    var t = T();
    if (!dev) return null;
    switch (dev.state) {
      case 'device': return { label: t.stateReady, kind: 'ok' };
      case 'unauthorized': return { label: t.stateUnauthorized, kind: 'warn' };
      case 'offline': return { label: t.stateOffline, kind: 'err' };
      case 'authorizing':
      case 'connecting': return { label: t.stateAuthorizing, kind: 'warn' };
      case 'no permissions': return { label: t.stateNoPerm, kind: 'warn' };
      default: return { label: dev.state, kind: 'warn' };
    }
  }

  function isWifi(serial) {
    return serial.indexOf(':') >= 0 || /mdns/i.test(serial);
  }

  function currentDevice() {
    for (var i = 0; i < S.devices.length; i++) {
      if (S.devices[i].serial === S.selected) return S.devices[i];
    }
    return null;
  }

  function deviceReady() {
    var d = currentDevice();
    return !!d && d.state === 'device';
  }

  function pollDevices(manual) {
    if (S.pollBusy) { if (manual) { S.manualPoll = true; updateRefreshSpin(); } return; }
    S.pollBusy = true;
    S.manualPoll = !!manual;
    updateRefreshSpin();
    post('ACTION:adb\nTASK:devices\nARG:devices -l');
    clearTimeout(S.pollWatch);
    S.pollWatch = setTimeout(function () {
      if (S.pollBusy) { S.pollBusy = false; S.manualPoll = false; updateRefreshSpin(); }
    }, 7000);
  }

  function updateRefreshSpin() {
    var b = $('refreshBtn');
    if (b) b.classList.toggle('spinning', S.pollBusy && S.manualPoll);
  }

  function chooseDevice(list) {
    function find(q) {
      if (!q) return null;
      var i;
      for (i = 0; i < list.length; i++) if (list[i].serial === q) return list[i];
      for (i = 0; i < list.length; i++) {
        if (list[i].serial.indexOf(q + ':') === 0 || q.indexOf(list[i].serial + ':') === 0) return list[i];
      }
      return null;
    }
    var chosen = find(S.pendingHost) || find(S.selected) || find(S.lastSerial);
    if (!chosen) {
      for (var i = 0; i < list.length; i++) if (list[i].state === 'device') { chosen = list[i]; break; }
    }
    if (!chosen) chosen = list[0] || null;
    S.pendingHost = '';
    S.selected = chosen ? chosen.serial : '';
    if (chosen && chosen.state === 'device') S.lastSerial = chosen.serial;
  }

  function onDevices(result) {
    clearTimeout(S.pollWatch);
    S.pollBusy = false;
    S.manualPoll = false;
    updateRefreshSpin();
    if (!result.launched) {
      S.devices = [];
      S.selected = '';
      renderDevices();
      setHint('hMissingFiles', 'error');
      updateAvailability();
      return;
    }
    var list = parseDevices(result.output);
    chooseDevice(list);
    S.devices = list;
    persist();
    renderDevices();
    autoHint();
    updateAvailability();
    if (S.wizard.afterPoll) {
      var afterCb = S.wizard.afterPoll;
      S.wizard.afterPoll = null;
      afterCb();
    }
  }

  function renderDevices() {
    var sel = $('deviceSelect');
    var t = T();
    if (!sel) return;
    sel.innerHTML = '';
    if (!S.devices.length) {
      var o = document.createElement('option');
      o.value = '';
      o.textContent = t.noDeviceOption;
      sel.appendChild(o);
      S.selected = '';
    } else {
      var found = false;
      S.devices.forEach(function (d) {
        var opt = document.createElement('option');
        opt.value = d.serial;
        var si = stateInfo(d);
        opt.textContent = d.model + ' — ' + d.serial + (d.state === 'device' ? '' : '  (' + si.label + ')');
        if (d.serial === S.selected) found = true;
        sel.appendChild(opt);
      });
      if (!found) {
        S.selected = S.devices[0].serial;
      }
      sel.value = S.selected;
    }

    var dev = currentDevice();
    var si = stateInfo(dev);
    var connChip = $('connChip'), stateChip = $('stateChip');
    if (dev) {
      connChip.hidden = false;
      var wifi = isWifi(dev.serial);
      $('connChipText').textContent = wifi ? t.transportWifi : t.transportUsb;
      $('connIcon').setAttribute('href', wifi ? '#i-wifi' : '#i-usb');
      stateChip.hidden = false;
      stateChip.dataset.kind = si.kind;
      $('stateChipText').textContent = si.label;
    } else {
      connChip.hidden = true;
      stateChip.hidden = true;
    }
    $('deviceAvatar').classList.toggle('ready', !!dev && dev.state === 'device');
  }

  var DEVICE_HINTS = ['hNoDeviceSoft', 'hNoDevice', 'hUnauthorized', 'hOffline', 'hWait', 'hSelect'];

  function autoHint() {
    if (S.running || S.starting || S.stopping) return;
    var dev = currentDevice();
    if (!dev) {
      if (S.hint.key === 'hNoDeviceSoft') return;
      if (S.hint.key && DEVICE_HINTS.indexOf(S.hint.key) < 0 && S.hint.key !== 'hWifiOk') return;
      setHint('hNoDeviceSoft', 'info');
      return;
    }
    if (dev.state === 'device') {
      if (S.hint.key && DEVICE_HINTS.indexOf(S.hint.key) >= 0) clearHint();
    } else if (dev.state === 'unauthorized') {
      if (S.hint.key !== 'hUnauthorized') setHint('hUnauthorized', 'warn');
    } else if (dev.state === 'offline') {
      if (S.hint.key !== 'hOffline') setHint('hOffline', 'error');
    } else {
      if (S.hint.key !== 'hWait') setHint('hWait', 'warn');
    }
  }

  /* ------------------------------------------------------------------ */
  /* Hints / status                                                      */
  /* ------------------------------------------------------------------ */

  var HINT_ICONS = { info: '#i-info', ok: '#i-ok', warn: '#i-warn', error: '#i-err' };

  function setHint(key, kind) {
    S.hint = { key: key, kind: kind || 'info', custom: null };
    renderAlert();
  }

  function setHintCustom(text, kind) {
    S.hint = { key: null, kind: kind || 'error', custom: text || null };
    renderAlert();
  }

  function clearHint() {
    if (!S.hint.key && !S.hint.custom) return;
    S.hint = { key: null, kind: 'info', custom: null };
    renderAlert();
  }

  function renderAlert() {
    var box = $('alertBox');
    if (!box) return;
    var text = S.hint.custom || (S.hint.key && T()[S.hint.key]) || '';
    if (!text) { box.hidden = true; return; }
    box.hidden = false;
    box.dataset.kind = S.hint.kind;
    $('alertText').textContent = text;
    $('alertIcon').setAttribute('href', HINT_ICONS[S.hint.kind] || '#i-info');
  }

  var STATUS_MAP = {
    idle: { kind: 'idle', key: 'stIdle' },
    connecting: { kind: 'busy', key: 'stConnecting' },
    running: { kind: 'running', key: 'stRunning' },
    stopping: { kind: 'busy', key: 'stStopping' },
    ended: { kind: 'idle', key: 'stEnded' },
    error: { kind: 'error', key: 'stError' }
  };

  function setStatus(st) {
    S.status = st;
    renderStatus();
  }

  function renderStatus() {
    var m = STATUS_MAP[S.status] || STATUS_MAP.idle;
    var pill = $('statusPill');
    if (!pill) return;
    pill.dataset.kind = m.kind;
    $('statusText').textContent = T()[m.key];
    $('logDot').dataset.kind = m.kind === 'idle' ? 'idle' : m.kind;
    $('logFootText').textContent = T().foot[S.status] || T().foot.idle;
  }

  /* ------------------------------------------------------------------ */
  /* Controls sync / availability                                        */
  /* ------------------------------------------------------------------ */

  function fillSelect(el, labels, value) {
    el.innerHTML = '';
    labels.forEach(function (label, i) {
      var o = document.createElement('option');
      o.value = String(i);
      o.textContent = label;
      el.appendChild(o);
    });
    el.value = String(value);
  }

  function sizeLabel(i) { return SIZE_VALUES[i] === 0 ? T().sizeNative : String(SIZE_VALUES[i]); }
  function fpsLabel(i) { return FPS_VALUES[i] === 0 ? T().fpsDefault : String(FPS_VALUES[i]); }

  function populateSelects() {
    var t = T();
    fillSelect($('sizeSel'), SIZE_VALUES.map(function (_, i) { return sizeLabel(i); }), S.settings.size);
    fillSelect($('bitrateSel'), BITRATE_VALUES.map(function (v) { return v + ' Mbps'; }), S.settings.bitrate);
    fillSelect($('fpsSel'), FPS_VALUES.map(function (_, i) { return fpsLabel(i); }), S.settings.fps);
    fillSelect($('codecSel'), t.codecs, S.settings.codec);
  }

  function syncControls() {
    var s = S.settings;
    $('sizeSel').value = String(s.size);
    $('bitrateSel').value = String(s.bitrate);
    $('fpsSel').value = String(s.fps);
    $('codecSel').value = String(s.codec);
    document.querySelectorAll('[data-opt]').forEach(function (cb) {
      var k = cb.getAttribute('data-opt');
      cb.checked = !!s[k];
    });
    document.querySelectorAll('#presetSeg .seg-btn').forEach(function (b) {
      var active = parseInt(b.dataset.preset, 10) === s.preset;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    $('hostInput').value = s.hostText || '';
    updateSummary();
    updateRecordUI();
  }

  function updateSummary() {
    var s = S.settings;
    var parts = [];
    parts.push(SIZE_VALUES[s.size] === 0 ? T().sizeNative : SIZE_VALUES[s.size] + 'px');
    parts.push(BITRATE_VALUES[s.bitrate] + ' Mbps');
    parts.push(FPS_VALUES[s.fps] === 0 ? T().fpsDefault : FPS_VALUES[s.fps] + ' fps');
    parts.push(CODE_LABELS[s.codec]);
    $('qualitySummary').textContent = parts.join('  •  ');
  }

  function updateRecordUI() {
    var on = !!S.settings.record;
    $('recordPanel').classList.toggle('active', on);
    var dir = S.settings.recordDir || '';
    $('recordDir').value = dir;
    $('recordDir').title = dir;
  }

  function updateAvailability() {
    var busy = S.running || S.starting || S.stopping;
    var startBtn = $('startBtn'), stopBtn = $('stopBtn');
    startBtn.disabled = busy || !deviceReady();
    startBtn.classList.toggle('busy', S.starting);
    $('startLabel').textContent = S.starting ? T().startBusy : T().start;
    stopBtn.disabled = !S.running || S.stopping;
    stopBtn.classList.toggle('busy', S.stopping);

    var common = [$('deviceSelect'), $('refreshBtn'), $('sizeSel'), $('bitrateSel'), $('fpsSel'), $('codecSel'), $('browseBtn')];
    common.forEach(function (el) { if (el) el.disabled = busy; });
    document.querySelectorAll('.seg-btn').forEach(function (b) { b.disabled = busy; });
    document.querySelectorAll('.toggles-grid input, #recordChk').forEach(function (cb) { cb.disabled = busy; });
    $('hostInput').disabled = busy || S.adbBusy;
    $('connectBtn').disabled = busy || S.adbBusy;
    $('disconnectBtn').disabled = busy || S.adbBusy;
    $('connectBtn').classList.toggle('busy', S.adbBusy);
    $('refreshBtn').classList.toggle('spinning', S.pollBusy && S.manualPoll);
    updateWizardUi();
  }

  /* ------------------------------------------------------------------ */
  /* Recording badge                                                     */
  /* ------------------------------------------------------------------ */

  function fmtDuration(ms) {
    var sec = Math.floor(ms / 1000);
    var m = Math.floor(sec / 60), s = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  function updateRecBadge() {
    var el = $('recLive');
    if (!el) return;
    el.hidden = !S.recording;
    if (S.recording) $('recTimer').textContent = fmtDuration(Date.now() - S.recStart);
  }

  function startRecTimer() {
    stopRecTimer();
    S.recording = true;
    S.recStart = Date.now();
    updateRecBadge();
    S.recTimer = setInterval(function () {
      if (S.recording) $('recTimer').textContent = fmtDuration(Date.now() - S.recStart);
    }, 500);
  }

  function stopRecTimer() {
    if (S.recTimer) { clearInterval(S.recTimer); S.recTimer = null; }
    S.recording = false;
    updateRecBadge();
  }

  /* ------------------------------------------------------------------ */
  /* Session control                                                     */
  /* ------------------------------------------------------------------ */

  function onStart() {
    var dev = currentDevice();
    if (!dev || dev.state !== 'device' || S.running || S.starting || S.stopping) return;
    var s = S.settings;
    persist();
    S.starting = true;
    S.lastErrorLine = '';
    S.renderInfo = '';
    S.recordPath = '';
    renderInfoChip();
    clearHint();
    setStatus('connecting');
    appendSessionSeparator('start');
    updateAvailability();
    var lines = [
      'ACTION:start',
      'serial:' + dev.serial,
      'max_size:' + SIZE_VALUES[s.size],
      'bitrate:' + BITRATE_VALUES[s.bitrate],
      'fps:' + FPS_VALUES[s.fps],
      'codec:' + CODEC_VALUES[s.codec],
      'audio:' + (s.audio ? 1 : 0),
      'stay_awake:' + (s.stay_awake ? 1 : 0),
      'screen_off:' + (s.screen_off ? 1 : 0),
      'show_touches:' + (s.show_touches ? 1 : 0),
      'ontop:' + (s.on_top ? 1 : 0),
      'borderless:' + (s.borderless ? 1 : 0),
      'readonly:' + (s.readonly ? 1 : 0),
      'keep_active:' + (s.keep_active ? 1 : 0),
      'power_off_close:' + (s.power_off_close ? 1 : 0),
      'fullscreen:' + (s.fullscreen ? 1 : 0),
      'record:' + (s.record ? 1 : 0),
      'record_dir:' + (s.recordDir || (S.init && S.init.recordDefault) || '')
    ];
    post(lines.join('\n'));
  }

  function onStop() {
    if (!S.running || S.stopping) return;
    S.stopping = true;
    setStatus('stopping');
    updateAvailability();
    post('ACTION:stop');
  }

  function onStartResult(msg) {
    if (msg.ok) {
      S.starting = false;
      S.running = true;
      S.stopping = false;
      S.recordPath = msg.recordPath || '';
      if (S.recordPath) startRecTimer(); else stopRecTimer();
      // status stays "connecting" until renderer info shows up; if it already did, promote
      updateAvailability();
    } else {
      S.starting = false;
      S.running = false;
      setStatus('idle');
      var map = { missing_files: 'hMissingFiles', record_dir: 'hRecordDir', busy: 'hBusy', spawn_failed: 'hSpawn' };
      setHint(map[msg.error] || 'hGeneric', 'error');
      updateAvailability();
    }
  }

  function onSession(msg) {
    if (msg.state === 'stopping') {
      S.stopping = true;
      setStatus('stopping');
      updateAvailability();
      return;
    }
    if (msg.state === 'exited') {
      var wasStopping = S.stopping || msg.stopping;
      S.running = false;
      S.starting = false;
      S.stopping = false;
      stopRecTimer();
      appendSessionSeparator('end', msg.code);
      if (msg.code === 0) {
        setStatus('ended');
        if (msg.recorded) {
          setHint('hRecordSaved', 'ok');
          var folder = S.recordPath || S.settings.recordDir || '';
          toast(T().tRecordSaved, 'ok', { label: T().openFolder, action: function () { post('ACTION:open_folder\nPATH:' + folder); } });
        } else if (S.hint.kind === 'error' || S.hint.key === 'hWifiFail') {
          clearHint();
        }
      } else if (wasStopping) {
        setStatus('ended');
        if (msg.recorded) setHint('hRecordFail', 'error');
      } else {
        setStatus('error');
        if (S.hint.kind !== 'error') {
          if (S.lastErrorLine) setHintCustom(S.lastErrorLine, 'error');
          else setHint('hGeneric', 'error');
        }
      }
      S.recordPath = '';
      updateAvailability();
    }
  }

  /* ------------------------------------------------------------------ */
  /* ADB actions                                                         */
  /* ------------------------------------------------------------------ */

  function sanitizeHost(input) {
    var s = String(input || '').trim();
    s = s.replace(/^adb\s+connect\s+/i, '');
    s = s.replace(/["'\r\n\t]/g, '');
    s = s.replace(/\s+/g, '');
    return s;
  }

  function onConnect() {
    if (S.adbBusy) return;
    var host = sanitizeHost($('hostInput').value);
    if (!host) { setHint('hWifiEmpty', 'warn'); return; }
    S.settings.hostText = host;
    $('hostInput').value = host;
    persist();
    S.pendingHost = host;
    S.adbBusy = true;
    clearHint();
    appendLogLine(T().startAdb(host));
    updateAvailability();
    post('ACTION:adb\nTASK:connect\nARG:connect ' + host);
  }

  function onDisconnect() {
    if (S.adbBusy) return;
    var host = sanitizeHost($('hostInput').value);
    if (!host) {
      var d = currentDevice();
      if (d && isWifi(d.serial)) host = d.serial;
    }
    if (!host) { setHint('hWifiEmpty', 'warn'); return; }
    S.adbBusy = true;
    appendLogLine('> adb disconnect ' + host);
    updateAvailability();
    post('ACTION:adb\nTASK:disconnect\nARG:disconnect ' + host);
  }

  function onAdbResult(msg) {
    if (S.adbWait[msg.task]) {
      var waiter = S.adbWait[msg.task];
      delete S.adbWait[msg.task];
      waiter(msg);
      return;
    }
    if (msg.task === 'devices') { onDevices(msg); return; }
    if (msg.task === 'connect') {
      S.adbBusy = false;
      if (!msg.launched) {
        setHint('hMissingFiles', 'error');
        S.pendingHost = '';
        updateAvailability();
        return;
      }
      appendAdbOutput(msg.output);
      var ok = /(^|\n)\s*(already )?connected to /i.test(msg.output || '');
      if (ok) {
        setHint('hWifiOk', 'ok');
        pollDevices(true);
      } else {
        S.pendingHost = '';
        setHint('hWifiFail', 'error');
      }
      updateAvailability();
      return;
    }
    if (msg.task === 'disconnect') {
      S.adbBusy = false;
      appendAdbOutput(msg.output);
      pollDevices(true);
    }
  }

  function appendAdbOutput(output) {
    String(output || '').split(/\r?\n/).forEach(function (line) {
      if (line.trim()) appendAdbLine(line.trim());
    });
  }

  /* ------------------------------------------------------------------ */
  /* Log                                                                 */
  /* ------------------------------------------------------------------ */

  var MAX_LOG_LINES = 1400;

  function appendRawLine(line) {
    S.logs.push(line);
    if (S.logs.length > MAX_LOG_LINES + 200) S.logs.splice(0, S.logs.length - MAX_LOG_LINES);
  }

  function appendAdbLine(text) {
    appendRawLine(text);
    var term = $('logContent');
    var el = document.createElement('div');
    el.className = 'log-line l-dim';
    el.textContent = text;
    var stick = term.scrollHeight - term.scrollTop - term.clientHeight < 70;
    term.appendChild(el);
    trimLogDom();
    if (stick) term.scrollTop = term.scrollHeight;
    $('terminalEmpty').hidden = true;
  }

  function appendSessionSeparator(kind, code) {
    appendLogLine('\x01' + (kind === 'start' ? 'START' : 'END:' + code));
  }

  function decodeLogLine(line) {
    if (line.charAt(0) !== '\x01') return line;
    if (line === '\x01START') return '── ' + T().sessionStart + ' ──';
    var m = line.match(/^\x01END:(-?\d+)$/);
    if (m) return '── ' + T().sessionEnd(parseInt(m[1], 10)) + ' ──';
    return '';
  }

  function rerenderLog() {
    var term = $('logContent');
    if (!term) return;
    term.innerHTML = '';
    S.logs.forEach(function (line) {
      if (!line) return;
      if (line.charAt(0) !== '\x01' && !line.trim()) return;
      var el = document.createElement('div');
      el.className = 'log-line';
      styleLine(el, line);
      term.appendChild(el);
    });
    term.scrollTop = term.scrollHeight;
    $('terminalEmpty').hidden = S.logs.length > 0;
  }

  function appendLogLine(line) {
    appendRawLine(line);
    var term = $('logContent');
    var el = document.createElement('div');
    el.className = 'log-line';
    styleLine(el, line);
    var stick = term.scrollHeight - term.scrollTop - term.clientHeight < 70;
    term.appendChild(el);
    trimLogDom();
    if (stick || S.status === 'connecting') term.scrollTop = term.scrollHeight;
    $('terminalEmpty').hidden = true;
  }

  function trimLogDom() {
    var term = $('logContent');
    while (term.childElementCount > MAX_LOG_LINES) term.removeChild(term.firstChild);
  }

  function span(cls, text) {
    var s = document.createElement('span');
    if (cls) s.className = cls;
    s.textContent = text;
    return s;
  }

  function styleLine(el, line) {
    if (!line) return;
    if (line.indexOf('> ') === 0) {
      el.appendChild(span('l-cmd', line));
      return;
    }
    if (line.charAt(0) === '\x01') {
      el.classList.add('l-sep');
      var decoded = decodeLogLine(line);
      var s = span('l-sep-text', decoded.replace(/^─+\s*/, '').replace(/\s*─+$/, ''));
      s.setAttribute('dir', 'auto');
      el.appendChild(s);
      return;
    }
    var m = line.match(/^(\[server\]\s+)?(INFO|WARN|ERROR|DEBUG):\s?([\s\S]*)$/);
    if (m) {
      var lvl = m[2];
      if (m[1]) el.appendChild(span('l-tag-server', '[server] '));
      el.appendChild(span('l-tag-' + lvl.toLowerCase(), lvl + ': '));
      var msgCls = '';
      if (lvl === 'ERROR') msgCls = 'l-msg-err';
      else if (lvl === 'WARN') msgCls = 'l-msg-warn';
      else if (lvl === 'DEBUG') msgCls = 'l-dim';
      if (/Recording (started|complete)/i.test(m[3])) msgCls = 'l-msg-ok';
      el.appendChild(span(msgCls, m[3]));
      return;
    }
    if (/^\s*\[server\]/.test(line)) {
      var idx = line.indexOf(']') + 1;
      el.appendChild(span('l-tag-server', line.slice(0, idx) + ' '));
      el.appendChild(span('', line.slice(idx + 1)));
      return;
    }
    if (/file pushed|skipped\./i.test(line) && /scrcpy/i.test(line)) {
      el.appendChild(span('l-dim', line));
      return;
    }
    if (/Recording (started|complete)/i.test(line)) {
      el.appendChild(span('l-msg-ok', line));
      return;
    }
    el.appendChild(span('', line));
  }

  function processLine(line) {
    analyzeLine(line);
    if (line.trim()) appendLogLine(line);
  }

  function onLogText(text) {
    S.lineBuf += text;
    var m;
    while ((m = /\r?\n/.exec(S.lineBuf)) !== null) {
      var line = S.lineBuf.slice(0, m.index);
      S.lineBuf = S.lineBuf.slice(m.index + m[0].length);
      processLine(line);
    }
  }

  function analyzeLine(line) {
    if (!(S.running || S.starting)) return;
    var low = line.toLowerCase();

    var tm = line.match(/INFO: Texture \(([^)]+)\): (\d+)x(\d+)/i);
    if (tm) {
      S.renderInfo = tm[1] + ' • ' + tm[2] + '×' + tm[3];
      renderInfoChip();
      if (S.running && S.status === 'connecting') setStatus('running');
    }

    if ((low.indexOf('server version') >= 0 && low.indexOf('does not match') >= 0) ||
        low.indexOf('does not match the client') >= 0) setHint('hVersion', 'error');
    else if (/could not find any (matching )?adb device/.test(low)) setHint('hNoDevice', 'error');
    else if (low.indexOf('unauthorized') >= 0) setHint('hUnauthorized', 'warn');
    else if (/device offline|device not found|no such device|device disconnected/.test(low)) setHint('hOffline', 'error');
    else if (/could not (start|connect to) adb server/.test(low)) setHint('hAdbServer', 'error');
    else if (/failed to connect|connection refused|cannot connect|adb: error: connect/.test(low)) setHint('hWifiFail', 'error');
    else if (low.indexOf('recording failed') >= 0) setHint('hRecordFail', 'error');
    else if (/could not open video decoder|failed to initialize|could not create window|could not initialize/.test(low)) setHint('hRenderer', 'error');

    if (/error:/i.test(line) && !/0 error/i.test(line)) {
      var t = line.replace(/^\[server\]\s*/i, '').replace(/^ERROR:\s*/i, '').trim();
      if (t) S.lastErrorLine = t.length > 240 ? t.slice(0, 240) + '…' : t;
    }
  }

  function renderInfoChip() {
    var el = $('renderInfo');
    if (!el) return;
    el.hidden = !S.renderInfo;
    el.textContent = S.renderInfo || '';
  }

  function onCopyLog() {
    if (!S.logs.length) { toast(T().tNoLog, 'info'); return; }
    var text = S.logs.map(decodeLogLine).join('\n');
    post('ACTION:copy\nTEXT:' + text);
    toast(T().tCopied, 'ok');
  }

  function onClearLog() {
    S.logs = [];
    S.lineBuf = '';
    S.lastErrorLine = '';
    S.renderInfo = '';
    renderInfoChip();
    $('logContent').innerHTML = '';
    $('terminalEmpty').hidden = false;
    toast(T().tCleared, 'info');
  }

  /* ------------------------------------------------------------------ */
  /* Toasts                                                              */
  /* ------------------------------------------------------------------ */

  function toast(text, kind, action) {
    var box = $('toasts');
    if (!box) return;
    while (box.childElementCount >= 3) box.removeChild(box.firstChild);
    var el = document.createElement('div');
    el.className = 'toast';
    el.dataset.kind = kind || 'info';
    var ic = document.createElement('span');
    ic.className = 'toast-ico';
    ic.innerHTML = '<svg class="icon"><use href="' + (HINT_ICONS[kind] || '#i-info') + '"/></svg>';
    var msg = document.createElement('span');
    msg.className = 'toast-msg';
    msg.textContent = text;
    el.appendChild(ic);
    el.appendChild(msg);
    if (action) {
      var b = document.createElement('button');
      b.textContent = action.label;
      b.addEventListener('click', function () { action.action(); dismiss(); });
      el.appendChild(b);
    }
    box.appendChild(el);
    var timer = setTimeout(dismiss, 5200);
    function dismiss() {
      clearTimeout(timer);
      if (!el.parentNode) return;
      el.classList.add('out');
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 260);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Host messages                                                       */
  /* ------------------------------------------------------------------ */

  function onHostMessage(ev) {
    var msg = ev.data;
    if (!msg || typeof msg !== 'object') return;
    switch (msg.type) {
      case 'init':
        S.init = msg;
        if (!S.settings.recordDir) {
          S.settings.recordDir = msg.recordDefault || '';
          updateRecordUI();
        }
        setWindowMaximized(!!msg.maximized);
        break;
      case 'log':
        if (typeof msg.text === 'string') onLogText(msg.text);
        break;
      case 'start_result':
        onStartResult(msg);
        break;
      case 'session':
        onSession(msg);
        break;
      case 'adb':
        onAdbResult(msg);
        break;
      case 'folder':
        if (msg.path) {
          S.settings.recordDir = msg.path;
          S.settings.record = true;
          persist();
          syncControls();
        }
        break;
      case 'window':
        setWindowMaximized(!!msg.maximized);
        break;
    }
  }

  function setWindowMaximized(m) {
    S.windowMaximized = m;
    document.body.classList.toggle('maximized', m);
    var u = $('maxIcon');
    if (u) u.setAttribute('href', m ? '#i-restore' : '#i-maximize');
  }

  /* ------------------------------------------------------------------ */
  /* Wireless setup wizard                                               */
  /* ------------------------------------------------------------------ */

  function sleep(ms) { return new Promise(function (res) { setTimeout(res, ms); }); }

  function fmt(str) {
    var args = Array.prototype.slice.call(arguments, 1);
    return String(str).replace(/\{(\d+)\}/g, function (m, i) {
      return args[+i] !== undefined ? args[+i] : m;
    });
  }

  function adbRun(task, args) {
    return new Promise(function (resolve) {
      S.adbWait[task] = resolve;
      post('ACTION:adb\nTASK:' + task + '\nARG:' + args);
    });
  }

  function adbTaskId(prefix) { S.taskSeq += 1; return prefix + '_' + S.taskSeq; }

  function findUsbReadyDevice() {
    var cur = currentDevice();
    if (cur && cur.state === 'device' && !isWifi(cur.serial)) return cur;
    for (var i = 0; i < S.devices.length; i++) {
      if (S.devices[i].state === 'device' && !isWifi(S.devices[i].serial)) return S.devices[i];
    }
    return null;
  }

  function extractIp(text) {
    var re = /inet\s+(?:addr:)?(\d{1,3}(?:\.\d{1,3}){3})/g;
    var m;
    while ((m = re.exec(String(text || ''))) !== null) {
      if (m[1] !== '127.0.0.1' && m[1] !== '0.0.0.0') return m[1];
    }
    return null;
  }

  function extractRouteIp(text) {
    var m = /src\s+(\d{1,3}(?:\.\d{1,3}){3})/.exec(String(text || ''));
    return m && m[1] !== '127.0.0.1' ? m[1] : null;
  }

  function parseMdnsConnect(output, preferIp) {
    var lines = String(output || '').split(/\r?\n/);
    var fallback = null;
    for (var i = 0; i < lines.length; i++) {
      if (lines[i].indexOf('_adb-tls-connect._tcp') < 0) continue;
      var m = /(\d{1,3}(?:\.\d{1,3}){3}):(\d+)/.exec(lines[i]);
      if (!m) continue;
      var addr = m[1] + ':' + m[2];
      if (preferIp && m[1] === preferIp) return addr;
      if (!fallback) fallback = addr;
    }
    return fallback;
  }

  function clearWizardResult(id) {
    var el = $(id);
    if (el) { el.hidden = true; el.textContent = ''; }
  }

  function setWizardResult(id, text, kind) {
    var el = $(id);
    if (!el) return;
    if (!text) { el.hidden = true; return; }
    el.hidden = false;
    el.dataset.kind = kind || 'info';
    el.textContent = text;
  }

  function resetWizardSteps() {
    document.querySelectorAll('#wizSteps .wiz-step').forEach(function (s) {
      s.classList.remove('active', 'done', 'fail');
    });
  }

  function setWizardStep(step, state) {
    var el = document.querySelector('#wizSteps .wiz-step[data-step="' + step + '"]');
    if (!el) return;
    el.classList.remove('active', 'done', 'fail');
    if (state) el.classList.add(state);
  }

  function updateWizardUi() {
    var modal = $('wifiModal');
    if (!modal) return;
    var sessionBusy = S.running || S.starting || S.stopping;
    var opBusy = S.wizard.running || S.wizard.pairRunning || S.wizard.restarting;
    var usb = findUsbReadyDevice();
    $('wizTcpipBtn').disabled = sessionBusy || opBusy || !usb;
    $('wizTcpipBtn').classList.toggle('busy', S.wizard.running);
    $('wizPairBtn').disabled = sessionBusy || opBusy;
    $('wizPairBtn').classList.toggle('busy', S.wizard.pairRunning);
    $('wizConnectBtn').disabled = sessionBusy || opBusy;
    $('wizRestartAdb').disabled = sessionBusy || opBusy;
    $('wizRestartAdb').classList.toggle('spinning', S.wizard.restarting);
    var row = $('wizDeviceRow');
    if (usb) {
      row.dataset.kind = 'ok';
      $('wizDeviceText').textContent = T().wizUsing + usb.model + ' — ' + usb.serial;
    } else {
      row.dataset.kind = 'warn';
      $('wizDeviceText').textContent = T().wizNoUsb;
    }
  }

  function openWizard() {
    if (S.running || S.starting || S.stopping) return;
    $('wifiModal').hidden = false;
    clearWizardResult('wizUsbResult');
    clearWizardResult('wizPairResult');
    resetWizardSteps();
    $('wizConnectRow').hidden = true;
    $('wizConnectAddr').value = '';
    $('wizMaintStatus').textContent = '';
    var host = sanitizeHost($('hostInput').value);
    var ip = host.split(':')[0];
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(ip) && !$('wizPairAddr').value) $('wizPairAddr').value = ip + ':';
    updateWizardUi();
  }

  function closeWizard() {
    if (S.wizard.running || S.wizard.pairRunning || S.wizard.restarting) return;
    $('wifiModal').hidden = true;
  }

  function waitForDevices(timeout) {
    return new Promise(function (resolve) {
      var done = false;
      var finish = function () {
        if (done) return;
        done = true;
        if (S.wizard.afterPoll === finish) S.wizard.afterPoll = null;
        resolve();
      };
      S.wizard.afterPoll = finish;
      setTimeout(finish, timeout || 4500);
    });
  }

  async function wizDoConnect(addr) {
    appendLogLine('> adb connect ' + addr);
    var r = await adbRun(adbTaskId('wiz_connect'), 'connect ' + addr);
    appendAdbOutput(r.output);
    var ok = r.launched && /(^|\n)\s*(already )?connected to /i.test(r.output || '');
    if (!ok) return { ok: false, output: r.output || '' };
    S.settings.hostText = addr;
    $('hostInput').value = addr;
    persist();
    for (var i = 0; i < 40 && S.pollBusy; i++) await sleep(100);
    S.pendingHost = addr;
    pollDevices(true);
    await waitForDevices(4500);
    setHint('hWifiOk', 'ok');
    return { ok: true };
  }

  async function wizEnableUsb() {
    if (S.wizard.running || S.running || S.starting || S.stopping) return;
    var dev = findUsbReadyDevice();
    if (!dev) { setWizardResult('wizUsbResult', T().wizNoUsb, 'warn'); return; }
    S.wizard.running = true;
    clearWizardResult('wizUsbResult');
    resetWizardSteps();
    updateWizardUi();
    var succeeded = false;
    try {
      var serialArg = '-s "' + dev.serial.replace(/"/g, '') + '"';

      /* Step 1: adb -s SERIAL tcpip 5555 */
      setWizardStep('tcpip', 'active');
      appendLogLine('> adb -s ' + dev.serial + ' tcpip 5555');
      var r = await adbRun(adbTaskId('wiz_tcpip'), serialArg + ' tcpip 5555');
      appendAdbOutput(r.output);
      if (!r.launched) {
        setWizardStep('tcpip', 'fail');
        setWizardResult('wizUsbResult', T().hMissingFiles, 'error');
        return;
      }
      var tcpOk = /restarting in TCP mode/i.test(r.output || '') ||
                  (r.exitCode === 0 && !/error:/i.test(r.output || ''));
      if (!tcpOk) {
        setWizardStep('tcpip', 'fail');
        setWizardResult('wizUsbResult', T().wizTcpipFail, 'error');
        return;
      }
      setWizardStep('tcpip', 'done');

      /* Step 2: adb -s SERIAL shell ip -f inet addr show wlan0 (with retries) */
      setWizardStep('ip', 'active');
      var ip = null;
      for (var attempt = 0; attempt < 3 && !ip; attempt++) {
        await sleep(attempt === 0 ? 650 : 700);
        appendLogLine('> adb -s ' + dev.serial + ' shell ip -f inet addr show wlan0');
        r = await adbRun(adbTaskId('wiz_ip'), serialArg + ' shell ip -f inet addr show wlan0');
        appendAdbOutput(r.output);
        ip = extractIp(r.output);
      }
      if (!ip) {
        appendLogLine('> adb -s ' + dev.serial + ' shell ip route');
        r = await adbRun(adbTaskId('wiz_route'), serialArg + ' shell ip route');
        appendAdbOutput(r.output);
        ip = extractRouteIp(r.output);
      }
      if (!ip) {
        setWizardStep('ip', 'fail');
        setWizardResult('wizUsbResult', T().wizIpFail, 'error');
        return;
      }
      setWizardStep('ip', 'done');

      /* Step 3: adb connect IP:5555 */
      var addr = ip + ':5555';
      setWizardStep('connect', 'active');
      var res = await wizDoConnect(addr);
      if (!res.ok) {
        setWizardStep('connect', 'fail');
        setWizardResult('wizUsbResult', T().hWifiFail, 'error');
        return;
      }
      setWizardStep('connect', 'done');
      setWizardResult('wizUsbResult', fmt(T().wizUsbDone, addr), 'ok');
      toast(T().tWifiOk, 'ok');
      succeeded = true;
    } finally {
      S.wizard.running = false;
      updateWizardUi();
    }
    if (succeeded) {
      await sleep(1300);
      closeWizard();
    }
  }

  async function wizPair() {
    if (S.wizard.pairRunning || S.wizard.running || S.running || S.starting || S.stopping) return;
    var addr = sanitizeHost($('wizPairAddr').value);
    var code = $('wizPairCode').value.replace(/\D/g, '');
    if (!/^[^:\s]+:\d{1,5}$/.test(addr)) {
      setWizardResult('wizPairResult', T().wizPairAddrErr, 'warn');
      return;
    }
    if (code.length < 4) {
      setWizardResult('wizPairResult', T().wizPairCodeErr, 'warn');
      return;
    }
    S.wizard.pairRunning = true;
    clearWizardResult('wizPairResult');
    $('wizConnectRow').hidden = true;
    updateWizardUi();
    var succeeded = false;
    try {
      appendLogLine('> adb pair ' + addr + ' ' + code);
      var r = await adbRun(adbTaskId('wiz_pair'), 'pair ' + addr + ' ' + code);
      appendAdbOutput(r.output);
      if (!r.launched) {
        setWizardResult('wizPairResult', T().hMissingFiles, 'error');
        return;
      }
      var out = r.output || '';
      var ok = /Successfully paired/i.test(out) ||
               (r.exitCode === 0 && /paired/i.test(out) && !/failed/i.test(out));
      if (!ok) {
        var msg = T().wizPairFail;
        if (/wrong password|wrong code/i.test(out)) msg = T().wizPairWrongCode;
        else if (/timed out|refused|unreachable|no route|failed to connect|cannot connect|protocol fault|couldn't read|unable to start/i.test(out)) msg = T().wizPairUnreachable;
        setWizardResult('wizPairResult', msg, 'error');
        return;
      }
      setWizardResult('wizPairResult', T().wizPairOk, 'ok');
      $('wizPairCode').value = '';

      /* Try to discover the connect port via mDNS */
      var ip = addr.split(':')[0];
      appendLogLine('> adb mdns services');
      var m = await adbRun(adbTaskId('wiz_mdns'), 'mdns services');
      appendAdbOutput(m.output);
      var connAddr = m.launched ? parseMdnsConnect(m.output, ip) : null;

      $('wizConnectRow').hidden = false;
      if (!connAddr) {
        if (!/^\d/.test($('wizConnectAddr').value)) $('wizConnectAddr').value = ip + ':';
        setWizardResult('wizPairResult', T().wizPairNeedConnect, 'info');
        $('wizConnectAddr').focus();
        return;
      }

      $('wizConnectAddr').value = connAddr;
      var res = await wizDoConnect(connAddr);
      if (res.ok) {
        setWizardResult('wizPairResult', fmt(T().wizUsbDone, connAddr), 'ok');
        toast(T().tWifiOk, 'ok');
        succeeded = true;
      } else {
        setWizardResult('wizPairResult', T().wizConnectFail, 'error');
        $('wizConnectAddr').focus();
      }
    } finally {
      S.wizard.pairRunning = false;
      updateWizardUi();
    }
    if (succeeded) {
      await sleep(1300);
      closeWizard();
    }
  }

  async function wizConnectManual() {
    if (S.wizard.pairRunning || S.wizard.running || S.running || S.starting || S.stopping) return;
    var addr = sanitizeHost($('wizConnectAddr').value);
    if (!/^[^:\s]+:\d{1,5}$/.test(addr)) {
      setWizardResult('wizPairResult', T().wizConnectAddrErr, 'warn');
      return;
    }
    S.wizard.pairRunning = true;
    clearWizardResult('wizPairResult');
    updateWizardUi();
    var succeeded = false;
    try {
      var res = await wizDoConnect(addr);
      if (res.ok) {
        setWizardResult('wizPairResult', fmt(T().wizUsbDone, addr), 'ok');
        toast(T().tWifiOk, 'ok');
        succeeded = true;
      } else {
        setWizardResult('wizPairResult', T().wizConnectFail, 'error');
      }
    } finally {
      S.wizard.pairRunning = false;
      updateWizardUi();
    }
    if (succeeded) {
      await sleep(1300);
      closeWizard();
    }
  }

  async function wizRestartAdb() {
    if (S.wizard.restarting || S.wizard.running || S.wizard.pairRunning ||
        S.running || S.starting || S.stopping) return;
    S.wizard.restarting = true;
    $('wizMaintStatus').textContent = T().wizRestarting;
    updateWizardUi();
    try {
      appendLogLine('> adb kill-server');
      var r = await adbRun(adbTaskId('wiz_kill'), 'kill-server');
      appendAdbOutput(r.output);
      await sleep(250);
      appendLogLine('> adb start-server');
      r = await adbRun(adbTaskId('wiz_start'), 'start-server');
      appendAdbOutput(r.output);
      $('wizMaintStatus').textContent = T().wizRestarted;
      toast(T().wizRestarted, 'ok');
      pollDevices(true);
    } finally {
      S.wizard.restarting = false;
      updateWizardUi();
    }
  }

  /* ------------------------------------------------------------------ */
  /* Events                                                              */
  /* ------------------------------------------------------------------ */

  function bindEvents() {
    // Titlebar
    $('titlebar').addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      if (e.target.closest('button, input, select, a')) return;
      post('ACTION:drag');
    });
    $('themeBtn').addEventListener('click', function () {
      S.theme = S.theme === 'dark' ? 'light' : 'dark';
      applyTheme(true);
      persist();
    });
    $('langBtn').addEventListener('click', function (e) {
      e.stopPropagation();
      if ($('langMenu').hidden) openLangMenu(); else closeLangMenu();
    });
    document.addEventListener('click', function (e) {
      if (!$('langMenu').hidden && !e.target.closest('#langWrap')) closeLangMenu();
    });
    $('minBtn').addEventListener('click', function () { post('ACTION:window_minimize'); });
    $('maxBtn').addEventListener('click', function () { post('ACTION:window_maximize'); });
    $('closeBtn').addEventListener('click', function () { post('ACTION:window_close'); });

    // Device
    $('refreshBtn').addEventListener('click', function () { pollDevices(true); });
    $('deviceSelect').addEventListener('change', function () {
      S.selected = $('deviceSelect').value;
      var d = currentDevice();
      if (d && d.state === 'device') S.lastSerial = d.serial;
      persist();
      renderDevices();
      autoHint();
      updateAvailability();
    });

    // Wireless
    $('connectBtn').addEventListener('click', onConnect);
    $('disconnectBtn').addEventListener('click', onDisconnect);
    $('hostInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); onConnect(); }
    });
    $('hostInput').addEventListener('change', function () {
      S.settings.hostText = $('hostInput').value;
      persist();
    });

    // Start / stop
    $('startBtn').addEventListener('click', onStart);
    $('stopBtn').addEventListener('click', onStop);

    // Presets
    $('presetSeg').addEventListener('click', function (e) {
      var b = e.target.closest('.seg-btn');
      if (!b || b.disabled) return;
      var p = parseInt(b.dataset.preset, 10);
      S.settings.preset = p;
      if (p < 3) {
        var pr = PRESETS[p];
        S.settings.size = pr.size;
        S.settings.bitrate = pr.bitrate;
        S.settings.fps = pr.fps;
        S.settings.codec = pr.codec;
      }
      persist();
      syncControls();
    });

    // Quality selects
    function bindSelect(id, key) {
      $(id).addEventListener('change', function () {
        S.settings[key] = parseInt($(id).value, 10);
        S.settings.preset = 3;
        persist();
        syncControls();
      });
    }
    bindSelect('sizeSel', 'size');
    bindSelect('bitrateSel', 'bitrate');
    bindSelect('fpsSel', 'fps');
    bindSelect('codecSel', 'codec');

    // Toggles
    document.querySelectorAll('[data-opt]').forEach(function (cb) {
      cb.addEventListener('change', function () {
        var k = cb.getAttribute('data-opt');
        S.settings[k] = cb.checked;
        if (k === 'record' && cb.checked && !S.settings.recordDir) {
          S.settings.recordDir = (S.init && S.init.recordDefault) || '';
        }
        persist();
        if (k === 'record') updateRecordUI();
      });
    });

    // Record folder
    $('browseBtn').addEventListener('click', function () { post('ACTION:browse_folder'); });

    // Log tools
    $('copyLogBtn').addEventListener('click', onCopyLog);
    $('clearLogBtn').addEventListener('click', onClearLog);
    $('alertClose').addEventListener('click', clearHint);

    // Wireless setup wizard
    $('wifiSetupBtn').addEventListener('click', openWizard);
    $('wifiClose').addEventListener('click', closeWizard);
    $('wifiModal').addEventListener('mousedown', function (e) {
      if (e.target === $('wifiModal')) closeWizard();
    });
    $('wizTcpipBtn').addEventListener('click', wizEnableUsb);
    $('wizPairBtn').addEventListener('click', wizPair);
    $('wizConnectBtn').addEventListener('click', wizConnectManual);
    $('wizRestartAdb').addEventListener('click', wizRestartAdb);
    $('wizPairCode').addEventListener('input', function () {
      this.value = this.value.replace(/\D/g, '').slice(0, 8);
    });
    $('wizPairAddr').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); $('wizPairCode').focus(); }
    });
    $('wizPairCode').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); wizPair(); }
    });
    $('wizConnectAddr').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); wizConnectManual(); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (!$('langMenu').hidden) { closeLangMenu(); return; }
      if (!$('wifiModal').hidden) closeWizard();
    });

    // Promo card (Couponier)
    $('promoBtn').addEventListener('click', function () {
      post('ACTION:open_url\nURL:https://www.couponier.net');
    });
    $('promoClose').addEventListener('click', function () {
      S.promoHidden = true;
      S.promoDismissedAt = Date.now();
      $('promoCard').classList.add('dismissed');
      persist();
    });

    // Terminal: ensure links not needed; keep caret scroll
  }

  /* ------------------------------------------------------------------ */
  /* Boot                                                                */
  /* ------------------------------------------------------------------ */

  function init() {
    loadStore();
    applyTheme(false);
    buildLangMenu();
    bindEvents();
    if (S.promoHidden) $('promoCard').classList.add('dismissed');
    applyLang();
    renderStatus();
    updateAvailability();
    updateRecordUI();

    if (wv) {
      wv.addEventListener('message', onHostMessage);
      wv.postMessage('ACTION:hello');
      wv.postMessage('ACTION:theme\nTHEME:' + S.theme);
    } else {
      // Browser preview (development only)
      S.devices = [{ serial: 'DEMO123456', state: 'device', model: 'Pixel 9 Pro' }];
      S.selected = S.devices[0].serial;
      renderDevices();
      clearHint();
      updateAvailability();
    }
    pollDevices(false);
    setInterval(function () { if (!S.pollBusy) pollDevices(false); }, 2600);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
