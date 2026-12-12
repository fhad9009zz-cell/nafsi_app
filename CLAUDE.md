<!-- متزامن تلقائياً من AGENTS.md — عدّل AGENTS.md ثم شغّل: node scripts/sync-rules.mjs -->

دستور ووصية تطبيق «أفق التزكية» الشاملة الكاملة (2026 Constitution)
0. بروتوكول الوعي ومنع التخمين والتحديث الإلزامي
• منع التخمين نهائياً: تحقّق فعلياً من الكود والأصول وتوقيعات node_modules بأمر node قصير قبل أي تعديل أو حكم.
• إرسال الوصية في المحادثة دائماً: أرفق في كل رد بالمحادثة نسخة محدّثة من الوصية وآخر حالة مُنجزة في صندوق ظاهر بزر Copy تحسباً لانقطاع الاشتراك.
• الاستلام والتسليم: اقرأ عند البدء AGENTS.md ثم .ai/state.json و.ai/decisions.md وHANDOFF.md وTASKS.md وNAFSI_MASTER_2026.md؛ وقبل التسليم حدّثها، وإذا عدّلت AGENTS.md شغّل node scripts/sync-rules.mjs لمزامنة (CLAUDE.md, GEMINI.md, .cursorrules, .cursor/rules/nafsi.mdc, .github/copilot-instructions.md)، ثم افحص دائماً بـ node scripts/verify-handoff.mjs وnode scripts/audit-app.mjs.
1. فكرة التطبيق وهويته والمكدس الفعلي
• الهوية والاسم التجاري: الاسم التجاري المعتمد من المالك هو «أفق التزكية» (وصيغة المتاجر المركّبة: «أفق التزكية: القرآن والأذان والتزكية») مع الإبقاء التقني على معرّف الحزمة app.nafsi.serenity.
• الرسالة: رفيق إسلامي تربوي تزكوي أوفلاين-أولاً مع مزامنة سحابية اختيارية ($0 سحابة)، يجمع تزكية النفس وحراسة الجوارح والقرآن بالتلاوة والتجويد والحفظ ومحاكي اليوم النبوي والأذكار الموثقة وقسم سؤال وجواب الأوفلاين لاختبار المعلومات؛ يعمل كـ «زائر كريم» بلا تسجيل إجباري وبلا إعلانات وبالعربية الفصحى 100%.
• البيئة الفعلية: Expo SDK 58 (~58.1.3), React Native 0.88.2, React 19.3.0, TypeScript ~6.0.3 (strict: true), Fabric إجبارياً, @shopify/react-native-skia 2.14.0, react-native-reanimated 4.7.1, react-native-worklets 0.13.0, zustand ^5.1.0, expo-sqlite ~58.0.19, expo-audio ~58.0.12, expo-asset ~58.0.21, expo-notifications, expo-crypto (LargeSecureStore AES-256-GCM), expo-navigation-bar, adhan, nativewind, @supabase/supabase-js ^2.120.0, react-native-svg.
• الأصول والتهيئة: حجم assets/ 25.95 MB (خط UthmanicHafs.ttf، quran_bundle.json، 9 أذانات .mp3 + 9 قصيرة _ios.caf + nafsi_adhan_chime.wav بـ withNafsiAdhanSounds.js، والأيقونات)؛ expo-splash-screen plugin، حظر RECORD_AUDIO وACCESS_BACKGROUND_LOCATION وUSE_EXACT_ALARM، ومنع newArchEnabled وenableSceneSupport، وتوحيد scheme: "nafsi"، وإزالة حزم Three.js وWebView.
2. الضوابط الشرعية والحقوقية والأمنية وامتثال المتاجر (خطوط حمراء)
1. ذوات الأرواح: منع رسم الوجوه والعيون والأنف والفم والأصابع وصور الأنمي/الحسابات؛ تم إلغاء شخصية الستيك مان (SkiaStickman) بقرار المالك لصالح واجهة إسلامية فاتحة حديثة (2026) ورسوميات lottie-react-native (Apache-2.0، متوافقة مع Fabric) خالية تماماً من ذوات الأرواح، مع الاعتماد على العقد بالأنامل (FingerTasbihHand).
2. الميكروفون والمجالس: حظر RECORD_AUDIO والغرف الصوتية نهائياً؛ المجالس نصية منضبطة فقط بلا عملات وهمية ولا تفاخر ولا بوتات، وبحماية Broadcast/Presence (untrack() عند الخروج وAppState background).
3. التوثيق الشرعي والحقوق الفكرية:
• مصحف المدينة KFGQPC UthmanicHafs V2.2 دون تعديل ملف الخط، مع إسناد مجمع الملك فهد وإخلاء مسؤولية المصحف الرقمي في شاشة «الحقوق والتراخيص».
• تلاوات EveryAyah الـ 16 بالبث والتخزين المؤقت الشخصي فقط مع إسناد القارئ والمصدر وبريد إزالة الحقوق؛ وفحص مصدر ملفات الأذان الـ 9 وتوليد قائمة تراخيص package.json (بلا GPL/AGPL).
• الفتاوى السعودية الموثقة، التصنيف الحديثي الثلاثي، أحوال النفس الثلاثة لابن القيم، الأسماء الحسنى التوقيفية، وإخلاء المسؤولية الطبية الصريح (ليس تطبيقاً طبياً ولا نفسياً علاجياً).
4. امتثال المتاجر العالمية والخصوصية: العربية 100% داخلياً (مع وصف متجر إنجليزي للإطلاق العالمي)، 0 إعلانات، منع «تبرع»، دخول الزائر (2.1)، Apple Sign-In (usesAppleSignIn: true) على iOS وإخفاء Google Sign-In عند غياب GMS على Huawei، حذف الحساب الفوري وإبطال رمز Apple REST API (5.1.1(v)) + رابط حذف ويب + Data Safety + GDPR في /privacy، وSCHEDULE_EXACT_ALARM اختيارياً مع اعتماد الإشعار المحلي التفاعلي بمؤقت تنازلي (Chronometer) في وحدة nafsi-adhan-alarm بديلاً عن SYSTEM_ALERT_WINDOW وUSE_FULL_SCREEN_INTENT.
3. خريطة الأنظمة والشاشات والتحديثات الإلزامية (ما بعد المرحلة 18)
• الترحيب (/welcome): app/welcome.tsx بـ 3 خطوات انسيابية (التعريف، الموقع بالمدينة اليدوية كبديل فوري والأذونات الاختيارية، دخول الزائر أولاً ثم خيار المزامنة) محمي بـ SkiaSafeBox + ErrorBoundary + WelcomeEmblem.native.tsx.
• المصادقة (/auth، /auth-callback) والمزامنة السحابية:
◦ supabase.ts: detectSessionInUrl: false، persistSession: true، autoRefreshToken: true، react-native-url-polyfill/auto، ربط AppState بـ startAutoRefresh/stopAutoRefresh، وتغليف عمل onAuthStateChange بـ setTimeout(..., 0) منعاً للتعليق (deadlock).
◦ LargeSecureStore: تعافٍ آمن (try/catch) من تلف مفاتيح Keystore دون تعليق أو مسح غير مبرر، ومهلة 15ث لطلبات الدخول.
◦ واجهة /auth: إضافة زر «نسيت كلمة المرور؟» (resetPasswordForEmail + معالجة PASSWORD_RECOVERY في /auth-callback)، السماح بالدخول الفوري عند التسجيل/الدخول دون حبس المستخدم، وإتاحة OTP/إعادة إرسال التأكيد بوضوح مع توجيه فوري router.replace('/(tabs)')، وإدراج ScrollView + KeyboardAvoidingView.
◦ المزامنة السحابية (cloudSync.ts + جدول user_sync_state محمي بـ RLS): رفع ودمج تقدم الختمة والحفظ والأوراد والإحصائيات والإعدادات تلقائياً عند تغيير الهاتف.
• منظومة المواقيت والأذان وإيقاظ النائم (كل الأجهزة وOEMs):
◦ حسابات adhan العالمية (أم القرى + MWL + ISNA + المصرية + كراتشي + طهران + خطوط العرض العليا + السفر 80كم travelFiqh.ts) وإعادة الجدولة التلقائية عند تغير الزمن/السفر/إعادة التشغيل (BOOT_COMPLETED).
◦ Android: وحدة أصلية (ForegroundService mediaPlayback + AlarmManager.setAlarmClock عند توفر الإذن + STREAM_ALARM لإيقاظ النائم في الصامت + setDeleteIntent وزر إجراء لإيقاف الأذان فوراً عند مسح الإشعار + dispatchKeyEvent وContentObserver على مستوى الصوت وAudioFocus لإيقاف الأذان عند خفض الصوت + registerExternalAudioStopper لمنع التداخل مع القرآن).
◦ iOS: ملفات تنبيه .wav/.caf أقل من 30 ثانية لـ expo-notifications لتجنب قطع النظام، وتكامل AlarmKit لـ iOS 26+ لإيقاظ النائم في الوضع الصامت، مع بديل timeSensitive للنسخ الأقدم.
◦ توافق الهواتف والبطارية: ترقية OemAdhanGuideModal إلى «تشخيص جاهزية الأذان» (إشعارات، منبه دقيق، استثناء بطارية، عدم إزعاج، وإرشادات Xiaomi/Samsung/Huawei/OPPO/Vivo/Tecno) مع زر «اختبار الأذان الآن».
• الأنظمة الأساسية المستقرة: تبويب «نفسي» (واجهة 2026 الفاتحة، LottieSerenityScene، المحرك الاستباقي الموحد lib/proactiveEngine.ts، تتابع الصلوات، seasonAtmosphere بـ hijriDayOffset، وNafsi3DStage بـ ErrorBoundary)، قسم الصدقات (/sadaqah)، والنطق العربي عبر المسار الصوتي الهجين (expo-audio مع احتياطي expo-speech)، تبويب «القرآن» (nafsi_quran_v2.db WAL+LRU بـ singleton init، useDualQuranAudioEngine مع setActiveForLockScreen لمنع توقف الخلفية بعد 3 دقائق، tajweed.tsx)، تبويب «الاكتشاف» بفروعه الـ 7 وبطاقة خطة الختمة والورد اليومي، تبويب «سؤال وجواب» الأوفلاين المتكامل، وتبويب «أنا» (BiometricLockGate, localBackup, 10 ثيمات).
• الحالة والتنظيف والقفل والمؤجل: قاعدة Zustand 5 قراءة القيم البدائية فقط مع useMemo/useShallow؛ البناء والنشر مقفلان (build_and_publish_locked: true) حتى أمر المالك بعد استكمال: الاسم النهائي، SMTP، إعداد Confirm email/OTP في Supabase، google-services.json/GoogleService-Info.plist، مفاتيح Apple/HMS/Passkeys، ورابط سياسة الخصوصية والحذف العام.
4. قيود Termux والتنفيذ
• bash --norc --noediting + PS2='' + Paste، بحد <= 6 صناديق و<= 105 أسطر، ومنع /tmp/ وset -e وgit log بدون --no-pager.
• لا تُخفِ الأوامر والأكواد داخل <details>؛ ضع كل أمر في صندوق ظاهر مباشرة ليكون زر النسخ (Copy) مرئياً.
