# خطة حفظ مفتاح التوقيع (Upload Keystore) وإطلاق المتاجر الخمسة — تطبيق «نفسي»

## 1) القاعدة الذهبية قبل أول بناء إنتاجي
- معرف الحزمة المعتمد والفريد: `app.nafsi.serenity`.
- يُدار التوقيع عبر **EAS Build**؛ وفقدان مفتاح التوقيع (`Upload Keystore`) يمنع إرسال التحديثات للمستخدمين على المتاجر المباشرة، لذلك يُحفظ المفتاح احتياطياً قبل أي نشر إنتاجي.

## 2) خطوات استخراج وحفظ النسخة الاحتياطية (EAS)
1. تنفيذ أمر إدارة الاعتمادات من جهاز التطوير الموثوق:
   `npx eas-cli credentials -p android`
2. اختيار `production` ← `Keystore: Manage everything needed to build your project` ← تنزيل نسخة `.jks` مع تدوين:
   - `Keystore Password`
   - `Key Alias`
   - `Key Password`
   - بصمات `SHA-1` و`SHA-256` عبر:
     `keytool -list -v -keystore nafsi-upload.jks -alias <ALIAS>`
3. تطبيق قاعدة النسخ الاحتياطي **3-2-1**:
   - نسخة مشفرة محلياً داخل مدير كلمات مرور موثوق.
   - نسخة على وسيط تخزين خارجي غير متصل بالإنترنت.
   - **ممنوع قطعياً** حفظ ملفات `.jks` أو `.keystore` أو كلمات المرور داخل مستودع GitHub (`*.jks` و`*.keystore` محجوبة في `.gitignore`).

## 3) مصفوفة التوقيع للمتاجر الخمسة
- **Google Play:** تفعيل **Play App Signing**؛ يحتفظ جوجل بمفتاح النشر وتوقَّع التحديثات بـ Upload Key المحفوظ.
- **Samsung Galaxy Store / Xiaomi GetApps / Uptodown:** توقيع الحزمة بنفس الشهادة لتوافق التحديثات مستقبلاً.
- **Huawei AppGallery (بلا GMS):** تسجيل بصمة `SHA-256` في لوحة مطوري هواوي مع استمرار الاعتماد الكامل على الإشعارات المحلية في الخلفية.

## 4) فحص الحزمة النهائية (.aab) قبل الإرسال
- التحقق من إعدادات `plugins/withNafsi16KbAndRelease.js`: `API 35+`، `NDK r28+`، و`useLegacyPackaging = false`.
- فحص محاذاة صفحات الذاكرة **16 KB** في الحزمة قبل الرفع:
  - `zipalign -c -P 16 -v 4 app-release.aab`
  - فحص الحزمة عبر أداة `Analyze App Bundle` في Android Studio وتجربتها على محاكي 16 KB.
