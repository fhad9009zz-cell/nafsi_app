# سجل القرارات المعمارية والشرعية — تطبيق نفسي (2026)

1. **بروتوكول .ai/ بديلاً عن نسخ ملف الجرد الكامل:** استبدال النسخ المطوّل بـ `AGENTS.md` + `.ai/state.json` + `.ai/decisions.md` + `scripts/verify-handoff.mjs`.
2. **LargeSecureStore عبر AES-256-GCM الأصلي (`expo-crypto`):** تجنب حد 2048 بايت في `SecureStore` دون `aes-js` أو `Counter(1)` الثابت، مع توليد nonce متجدد وإزالة البايتات الصفرية الزائدة في أندرويد.
3. **الالتزام الكامل بمتطلبات Apple 5.1.1(v) و2.1:** إتاحة الدخول كزائر بلا حائط إجباري، وإلزامية Apple Sign-In، وزر حذف الحساب النهائي وإبطال رمز Apple (`/auth/revoke`).
4. **Google Play للمنبهات والودجات:** استخدام `SCHEDULE_EXACT_ALARM` اختيارياً بدل `USE_EXACT_ALARM`، والانتباه لقواعد R8 عند تفعيل `expo-widgets`.
5. **المجالس والرسومات بميزانية $0:** حظر `RECORD_AUDIO` وذوات الأرواح ولوحات التفاخر؛ واعتماد Skia + Rive + `react-native-filament`، وتشغيل المجالس عبر `Supabase Broadcast/Presence` وإرسال `question_id` فقط.
6. **تأجيل plugin Nitro Google Sign-In في app.json:** تم كشف عدم وجود `google-services.json` بعد (`NO_FIREBASE_FILES_YET`)؛ لذا بقي التنفيذ محمياً عبر التحميل الكسول والرجوع التلقائي لـ OAuth حتى تتوفر ملفات المتاجر.
