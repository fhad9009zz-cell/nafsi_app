# سجل القرارات المعمارية والشرعية — تطبيق نفسي (2026)

1. **بروتوكول .ai/ بديلاً عن نسخ ملف الجرد الكامل:** استبدال النسخ المطوّل بـ `AGENTS.md` + `.ai/state.json` + `.ai/decisions.md` + `scripts/verify-handoff.mjs`.
2. **LargeSecureStore عبر AES-256-GCM الأصلي (`expo-crypto`):** تجنب حد 2048 بايت في `SecureStore` دون `aes-js` أو `Counter(1)` الثابت، مع توليد nonce متجدد وإزالة البايتات الصفرية الزائدة في أندرويد.
3. **الالتزام الكامل بمتطلبات Apple 5.1.1(v) و2.1:** إتاحة الدخول كزائر بلا حائط إجباري، وإلزامية Apple Sign-In، وزر حذف الحساب النهائي وإبطال رمز Apple (`/auth/revoke`).
4. **Google Play للمنبهات والودجات:** استخدام `SCHEDULE_EXACT_ALARM` اختيارياً بدل `USE_EXACT_ALARM`، والانتباه لقواعد R8 عند تفعيل `expo-widgets`.
5. **المجالس والرسومات بميزانية $0:** حظر `RECORD_AUDIO` وذوات الأرواح ولوحات التفاخر؛ واعتماد Skia + Rive + `react-native-filament`، وتشغيل المجالس عبر `Supabase Broadcast/Presence` وإرسال `question_id` فقط.
6. **تأجيل plugin Nitro Google Sign-In في app.json:** تم كشف عدم وجود `google-services.json` بعد (`NO_FIREBASE_FILES_YET`)؛ لذا بقي التنفيذ محمياً عبر التحميل الكسول والرجوع التلقائي لـ OAuth حتى تتوفر ملفات المتاجر.
7. **الوصية الموحّدة والمزامنة التلقائية (`AGENTS.md` + `scripts/sync-rules.mjs`):** أي تعديل على `AGENTS.md` يُزامن فوراً مع `CLAUDE.md` و`GEMINI.md` و`.cursorrules` و`.cursor/rules/nafsi.mdc` و`.github/copilot-instructions.md` وتتحقق بوابة `verify-handoff.mjs` من تطابقها، مع إلزام تحديث `.ai/state.json` و`HANDOFF.md` و`TASKS.md` بعد كل عمل.
8. **توحيد إيقاف الصوت ومنع التخمين:** إيقاف كل المشغّلات المتنافسة (`player0`/`player1`/معاينة الأذان) مع حارس `playSeq` و`completedPlaySeq`، وتنظيف الأصول الميتة، وحظر التخمين نهائياً في `AGENTS.md`.

9. **إصلاح المصادقة والمزامنة السحابية ($0):** تغليف fetch بمهلة 15ث وربط AppState في `supabase.ts`، تأجيل استعلامات `onAuthStateChange` بـ `setTimeout(..., 0)`، تعافي `LargeSecureStore` دون مسح عابر، دعم استعادة كلمة المرور وOTP 6 أرقام، وبناء جدول `user_sync_state` (RLS) بدمج تراكمي وتغييرات debounced 20ث.
10. **منظومة الأذان وإيقاظ النائم عبر Android/iOS:** نغمات `.caf` قصيرة (<28ث) لـ iOS مع تكامل `AlarmKit` لـ iOS 26+ عبر `modules/nafsi-adhan-alarm`، وعلى أندرويد `AlarmManager.setAlarmClock` + `ForegroundService` بمجرى `STREAM_ALARM` + `setDeleteIntent` + `dispatchKeyEvent` و`ContentObserver` على الصوت + `BOOT_COMPLETED`.
11. **تغطية الهيئات العالمية والحقوق والامتثال:** دعم 12 هيئة حسابية و`HighLatitudeRule`، حظر `USE_EXACT_ALARM` مع إبقاء `SCHEDULE_EXACT_ALARM` اختيارياً، إضافة شاشة `/licenses` وGDPR في `/privacy`، وإصلاح `activeLockPlayerId` لثبات تلاوة القرآن بالخلفية.
12. **إصلاح `withNafsiAdhanSounds.js` وبناء APK تجريبي بدون EXPO_TOKEN (`build-preview-apk.yml`):** تضمين 10 أصوات أندرويد `@raw/` و10 iOS `_ios.caf`، وتشغيل Gradle release بأمر المالك للتجربة مع بقاء النشر العام مقفلاً.

13. **قرار المالك (تحديث 2026):** إزالة `SkiaStickman` لصالح واجهة فاتحة حديثة و`lottie-react-native` دون ذوات أرواح، واعتماد إشعار `Chronometer` في `nafsi-adhan-alarm` بدل `SYSTEM_ALERT_WINDOW`، وإبراز دخول جوجل مع إبقاء دخول الزائر الكريم.
14. **توحيد عدد القراء:** التحقق الفعلي من مصفوفة `QURAN_RECITERS` في `lib/quranAudioTimings.ts` أكد أنها تضم 16 قارئاً نقياً معتمداً.

15. **إقفال التدقيق البرمجي والمعماري (الدفعات 1–6 / 2026-12-12):** إزالة مخلفات وحزم Three.js و`react-native-webview` ومزامنة `package-lock.json` لـ CI، توحيد `"scheme": "nafsi"` في `app.json`، إصلاح محدّدات Zustand 5 في `QuranNavigatorModal`/`TafsirBottomSheet`، استعادة وضع الخلفية في `voiceReminder.ts`، تدوير أسئلة المجالس وتصفير النقاط، وإلزام بقاء `build_and_publish_locked: true` حتى يُكمل المالك إضافاته المستقبلية ويأمر بالنشر.

16. **حزمة التطوير الشامل (الدفعات 1–3 / 2026-12-12):** توحيد مسار OAuth على auth-callback بمهلة 15ث وحارس useRef وعدم تخزين الفشل المؤقت؛ توسيع الأحاديث في data/hadiths.ts وضمها للبحث وإلغاء سقف 36 نتيجة؛ استبدال Nafsi3DStage بـ NafsiSerenityStage (Skia + Lottie) مع شريط التسبيح واستئناف القراءة؛ وربط أزرار الإشعار التفاعلي مع إزالة USE_FULL_SCREEN_INTENT.

17. **إلغاء الحسابات والبريد الإلكتروني نهائياً (2026-12-12):** تنفيذ أمر المالك بإلغاء كل مسارات تسجيل الدخول والبريد والحسابات السحابية، وتحويل التطبيق إلى تجربة محلية خالصة 100% مع النسخ الاحتياطي المحلي المشفّر.
18. **الدفعة 1 الشاملة (2026-12-13):** تفعيل البث المتصل `preferStream` لكل قراء `qcom`/`mp3Quran` دون تعطيله بـ `everyAyahFolder`، التبديل المسبق لـ `standbyPlayer.replace`، تنفيذ `skipAyah` كأمر متزامن فوري، إضافة خيارات الإخفاء الكثيرة وملء الشاشة للمصحف، وتوحيد كبسولات شريط التبويبات الخمسة.
19. **إصلاحات اختبار S25 Ultra واعتماد اسم «صحبة القرآن» (2026-12-14):** حراسة onLayout ومحدد AchievementDashboardModal لمنع Maximum update depth، إضافة SYSTEM_ALERT_WINDOW مع فتح NafsiAdhanAlertActivity فوق التطبيقات، ربط سؤال وجواب بـ QuranEnc وHadeethEnc، وتوليد أيقونة #F7F3E9 عبر Node zlib (.cjs).
20. **الدفعة 20.7 (2026-12-14):** إطلاق شاشة الأذان + السؤال فوق الواتساب والتطبيقات عبر `PendingIntent.MODE_BACKGROUND_ACTIVITY_START_ALLOWED` + `WindowManager TYPE_APPLICATION_OVERLAY` الاحتياطي، وبناء ستريك الصلاة التفاعلي (هل صليت + التلاشي + الترحيل التلقائي لخانة القضاء عند خروج الوقت + موسوعة الأحكام والتفاسير والأحاديث).
21. **الدفعة 20.8 (2026-12-14):** تخصيص أزرار وضع الإخفاء في المصحف (`immersiveShowZoom`/`Audio`/`PageNav`)، وتحويل شرح التلوين الموضوعي لمرة واحدة + زر علامة استفهام «؟»، وتحرير لون خط المصحف في كل نمط دون إجبار، وتنقية الأسماء الأدبية والفصحى في كافة الأقسام، وإعادة تصميم `/welcome` بمظهر 2026 مع تفعيل الأذونات المتسلسل وتحديث الحالة فوراً.
22. **الدفعة 20.9 (2026-12-14):** توسيع أنماط المصحف إلى 14 نمطاً (منها أبيض وأسود ناصع) و12 لون خط حراً، وربط جميع نوافذ المصحف الـ 10 بـ `useMushafModalTheme()` لمنع تبدّل اللون للبني، وإيقاف `syncMushafWithAppTheme` افتراضياً، وتنقية النصوص الظاهرة من أي ألفاظ دخيلة أو تقنية قبل النشر.

23. **تثبيت إجابة الصلاة في SQLite WAL وإدراك ساعة التثبيت ومدير القراء أوفلاين (2026-12-15):** إضافة `lib/prayerPromptDb.ts` (حفظ متزامن فوري عند اللمس قبل حركة الاختفاء)، تخزين `trackingStartAtMs` و`preInstallSkippedPrayers`، منع سقوط `activeStation` إلى `pending`، تفعيل `android:allowBackup="false"` في `withNafsi16KbAndRelease.js`، توحيد الورد على 4 صفحات، وبناء `QuranOfflineDownloadModal.tsx` لاختيار أي قارئ (16) وتحميل سورة/جزء/مصحف أوفلاين، وإضافة `resetAllLocalUserDataAsync()` وتثبيت قاعدة المالك لتحديث الوصية بنسبة الإنجاز.

24. **إغلاق جولة 22.1 (2026-12-15):** إثبات معرّف الحذيفي بحفص (`74` بدل `305`) والمعيقلي (`133`) وكافة القرّاء الـ 16 في `ayat_timing`/`qcom`، تفعيل البث وتنزيل السورة كملف واحد متصل أوفلاين، إصلاح تداخل `QuranPagePlayerBar` بصفين متوازنين، استبدال كافة `Alert.alert` بـ `NafsiConfirmModal`، وضبط `stopWithTask="true"` ومنع تعارض مشغّلَي شاشة القفل لاستقرار أندرويد 15/16.

25. **إصلاح صوت الأذان واستقراره في أندرويد 14/15/16 (2026-12-15):** حماية `startForeground`/`startForegroundService` في `NafsiAdhanService` و`NafsiAlarmReceiver` بإشعار احتياطي يحمل نغمة `res/raw` عند غياب إذن المنبهات الدقيقة، بديل `USAGE_MEDIA` التلقائي عند كتم صوت المنبه (`STREAM_ALARM == 0`)، تصفية بث تغير الصوت وحظر إيقاف الأذان عند `AUDIOFOCUS_LOSS_TRANSIENT`، وضمان عمل `triggerTestAlarm` خلال 5ث.

26. **إلغاء seekTo عند الآية 1 لمنع قص «ألف» في الم (2026-12-15):** فحص رؤوس MP3 أثبت غياب `Xing/Info` في `mp3quran` (وVBR متغير `[112,48,96]` للحذيفي) مع ترويسة `ID3` 6.7–19.3 KB؛ فجُعل بدء الآية 1 من الثانية `0` دائماً مع هامش `0.75ث` للآيات `> 1`.
