import { Platform } from 'react-native';
import { getDeviceManufacturerRaw } from '@/lib/deviceCapability';

export type OemBrandFamily = 'samsung' | 'xiaomi' | 'huawei' | 'oppo' | 'vivo' | 'generic';

export interface OemBatteryGuideInfo {
  family: OemBrandFamily;
  brandTitleAr: string;
  restrictionCauseAr: string;
  stepsAr: string[];
  huaweiNoGmsNoteAr?: string;
}

export function detectOemBatteryGuide(): OemBatteryGuideInfo {
  if (Platform.OS === 'ios') {
    return {
      family: 'generic',
      brandTitleAr: 'أجهزة iPhone / iPad',
      restrictionCauseAr: 'إيقاف الإشعارات أو تفعيل نمط التركيز الصامت.',
      stepsAr: ['الإعدادات ← الإشعارات ← نفسي ← تفعيل السماح بالإشعارات والأصوات', 'تأكد من استثناء التطبيق من أوضاع التركيز عند وقت الصلاة'],
    };
  }
  const raw = getDeviceManufacturerRaw().toLowerCase();
  if (raw.includes('samsung')) {
    return {
      family: 'samsung',
      brandTitleAr: 'Samsung (واجهة One UI)',
      restrictionCauseAr: 'إدخال التطبيق غير المفتوح في السكون العميق بعد ٣ أيام وتقييد البطارية التكيفية.',
      stepsAr: [
        'الإعدادات ← التطبيقات ← نفسي ← البطارية ← اختر «غير مقيد»',
        'العناية بالجهاز ← البطارية ← حدود استخدام الخلفية ← أضف «نفسي» إلى «التطبيقات التي لا توضع في السكون أبداً»',
      ],
    };
  }
  if (raw.includes('xiaomi') || raw.includes('redmi') || raw.includes('poco')) {
    return {
      family: 'xiaomi',
      brandTitleAr: 'Xiaomi / Redmi / POCO (HyperOS وMIUI)',
      restrictionCauseAr: 'حجب التشغيل التلقائي ومنظف تطبيق الحماية وإغلاق البطاقة في الخلفية.',
      stepsAr: [
        'معلومات التطبيق ← تفعيل «التشغيل التلقائي في الخلفية» (Autostart)',
        'توفير البطارية داخل معلومات التطبيق ← اختر «بلا قيود»',
        'من شاشة التطبيقات المفتوحة، اسحب بطاقة «نفسي» وقفلها بعلامة القفل',
      ],
    };
  }
  if (raw.includes('huawei') || raw.includes('honor')) {
    return {
      family: 'huawei',
      brandTitleAr: 'Huawei / Honor (واجهة EMUI)',
      restrictionCauseAr: 'إيقاف العمليات الخلفية بصرامة عالية حتى مع التنبيهات المستمرة.',
      stepsAr: [
        'الإعدادات ← البطارية ← تشغيل التطبيقات ← ابحث عن «نفسي»',
        'أوقف خيار «الإدارة تلقائياً»',
        'فعّل الخيارات الثلاثة معاً: التشغيل التلقائي + التشغيل الثانوي + التشغيل في الخلفية',
      ],
      huaweiNoGmsNoteAr: 'يعمل الأذان والأذكار والورد اليومي في «نفسي» محلياً على جهازك ١٠٠٪ دون الاعتماد على خدمات جوجل.',
    };
  }
  if (raw.includes('oppo') || raw.includes('realme') || raw.includes('oneplus')) {
    return {
      family: 'oppo',
      brandTitleAr: 'Oppo / Realme / OnePlus (ColorOS)',
      restrictionCauseAr: 'تجميد النشاط في الخلفية وحظر البدء التلقائي.',
      stepsAr: [
        'معلومات التطبيق ← استخدام البطارية ← فعّل «السماح بالنشاط في الخلفية» و«التشغيل التلقائي»',
        'أوقف خيار «إدارة التطبيق إذا لم يُستخدم»',
      ],
    };
  }
  if (raw.includes('vivo') || raw.includes('iqoo')) {
    return {
      family: 'vivo',
      brandTitleAr: 'Vivo / iQOO (Funtouch OS)',
      restrictionCauseAr: 'منع استهلاك الطاقة المرتفع في الخلفية.',
      stepsAr: [
        'الإعدادات ← البطارية ← استهلاك الطاقة في الخلفية ← اختر «السماح باستهلاك الطاقة المرتفع في الخلفية» لتطبيق نفسي',
        'تفعيل «التشغيل التلقائي» من إدارة التطبيقات',
      ],
    };
  }
  return {
    family: 'generic',
    brandTitleAr: 'أجهزة أندرويد القياسية',
    restrictionCauseAr: 'تحسين البطارية التلقائي قد يؤخر منبه الأذان.',
    stepsAr: ['الإعدادات ← التطبيقات ← نفسي ← البطارية ← اختر «غير مقيد»', 'تفعيل إذن «المنبّهات والتذكيرات الدقيقة»'],
  };
}
