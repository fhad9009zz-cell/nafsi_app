# بطاقة تسليم مشروع «نفسي» (HANDOFF)

## 1. الحالة الراهنة (محدّثة)
- التطبيق: «أفق التزكية» (`app.nafsi.serenity`) | Expo SDK 58 (`~58.1.2`) | React Native `0.88.2` | React `19.3.0` | TypeScript `~6.0.3`.
- المراحل المنجزة: T-01 إلى T-18 (اكتملت المرحلة 19 بالكامل: جميع إصلاحات P0-1 وP0-2 وP0-3 وP1).
- آخر تحقق: `tsc --noEmit` + `verify-handoff.mjs` + `audit-app.mjs` (`BROKEN ROUTES === NONE`, `EMPTY HANDLERS === NONE`, `ZUSTAND_SELECTORS_CLEAN`, `0 GPL/AGPL`).
- **قفل البناء والنشر:** `build_and_publish_locked: true` (للنشر العام فقط؛ مع تفويض المالك لبناء APK تجريبي عبر `build-preview-apk.yml`).

## 2. بروتوكول الاستلام والتسليم لكل وكيل
1. اقرأ عند البدء: `AGENTS.md` ثم `.ai/state.json` و`.ai/decisions.md` و`TASKS.md` و`NAFSI_MASTER_2026.md`.
2. عند انتهاء أي مهمة: حدّث `.ai/state.json` و`HANDOFF.md` و`TASKS.md` (و`.ai/decisions.md` عند اللزوم)، وشغّل `node scripts/sync-rules.mjs` عند تعديل `AGENTS.md`.
3. اختم دائماً بفحص: `node scripts/verify-handoff.mjs` و`node scripts/audit-app.mjs`.
