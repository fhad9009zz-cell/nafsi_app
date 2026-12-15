# بطاقة تسليم مشروع «نفسي» (HANDOFF)

## 1. الحالة الراهنة (محدّثة)
- التطبيق: «صحبة القرآن» (`app.nafsi.serenity`) | Expo SDK 58 (`~58.1.3`) | React Native `0.88.2` | React `19.3.0` | TypeScript `~6.0.3`.
- المراحل المنجزة: T-01 إلى T-19.9 + حزمة التطوير الشامل (الدفعات 1–3) + الدفعات 1–4 (T-20.1 إلى T-20.4) + الدفعة 1 الشاملة (T-20.1) + T-20.6 (التجويد والخطوط والمكتبة) + T-20.7 (الأذان فوق التطبيقات + ستريك الصلاة وخانة القضاء) + المرحلة 22 (ثبات سؤال الصلاة في SQLite، إدراك ساعة التثبيت، مدير تحميل القراء أوفلاين، allowBackup=false، تصفير الجهاز الجديد، جاهزية Samsung Galaxy Store) (اكتمال المرحلة 19 + كامل خطة التطوير الشامل 2026: الصدقات، تتابع الصلوات، النطق البشري، المشاركة، واجهة 2026 الفاتحة + Lottie، إصلاح الترديد، المحاكي النبوي الحي في نفسي + قسم الأحاديث الموثقة في الاكتشاف + مشاهد سؤال وجواب + السنن المهجورة + التدقيق الإملائي، البحث الذكي، وإشعار Chronometer).
- آخر تحقق: `tsc --noEmit` + `verify-handoff.mjs` + `audit-app.mjs` (`BROKEN ROUTES === NONE`, `EMPTY HANDLERS === NONE`, `ZUSTAND_SELECTORS_CLEAN`, `0 GPL/AGPL`).
- **قفل البناء والنشر:** `build_and_publish_locked: true` (للنشر العام فقط؛ مع تفويض المالك لبناء APK تجريبي عبر `build-preview-apk.yml`).

## 2. بروتوكول الاستلام والتسليم لكل وكيل
1. اقرأ عند البدء: `AGENTS.md` ثم `.ai/state.json` و`.ai/decisions.md` و`TASKS.md` و`NAFSI_MASTER_2026.md`.
2. عند انتهاء أي مهمة: حدّث `.ai/state.json` و`HANDOFF.md` و`TASKS.md` (و`.ai/decisions.md` عند اللزوم)، وشغّل `node scripts/sync-rules.mjs` عند تعديل `AGENTS.md`.
3. اختم دائماً بفحص: `node scripts/verify-handoff.mjs` و`node scripts/audit-app.mjs`.
