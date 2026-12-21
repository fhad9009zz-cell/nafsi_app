import { Platform } from 'react-native';
import { getDeviceManufacturerRaw } from '@/lib/deviceCapability';

export type OemBrandFamily = 'samsung' | 'xiaomi' | 'huawei' | 'oppo' | 'vivo' | 'tecno' | 'generic';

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
      brandTitleAr: 'أجهزة Apple (iPhone / iPad)',
      restrictionCauseAr: 'كتم الأصوات داخل أنماط التركيز (Focus) أو تقييد إذن المنبّه في iOS 26+.',
      stepsAr: [
        'الإعدادات ← الإشعارات ← صحبة القرآن ← تفعيل السماح بالإشعارات والأصوات',
        'الإعدادات ← التركيز (Focus) ← أضف «صحبة القرآن» ضمن التطبيقات المستثناة',
        'على iOS 26+: فعّل إذن منبهات AlarmKit ليصدح الأذان حتى في الوضع الصامت',
      ],
    };
  }
  const raw = getDeviceManufacturerRaw().toLowerCase();
  if (raw.includes('samsung')) {
    return {
      family: 'samsung',
      brandTitleAr: 'Samsung (واجهة One UI)',
      restrictionCauseAr: 'إدراج التطبيق تلقائياً ضمن «التطبيقات النائمة» أو إعادة ضبط الاستثناء بعد تحديثات النظام.',
      stepsAr: [
        'الإعدادات ← التطبيقات ← صحبة القرآن ← البطارية ← اختر «غير مقيد»',
        'الإعدادات ← البطارية ← حدود استخدام الخلفية ← أضف «صحبة القرآن» إلى «تطبيقات لا تدخل السكون أبداً» (Never sleeping apps)',
      ],
    };
  }
  if (raw.includes('xiaomi') || raw.includes('redmi') || raw.includes('poco')) {
    return {
      family: 'xiaomi',
      brandTitleAr: 'Xiaomi / Redmi / POCO (MIUI / HyperOS)',
      restrictionCauseAr: 'إيقاف الخدمات الخلفية بقوة وإعادة ضبط إذن التشغيل التلقائي بعد تحديثات النظام.',
      stepsAr: [
        'الإعدادات ← التطبيقات ← إدارة التطبيقات ← صحبة القرآن ← التشغيل التلقائي (Autostart): مفعّل',
        'موفر البطارية ← اختر «بلا قيود»',
        'من شاشة التطبيقات المفتوحة، اقفل بطاقة التطبيق بعلامة القفل',
      ],
    };
  }
  if (raw.includes('huawei') || raw.includes('honor')) {
    return {
      family: 'huawei',
      brandTitleAr: 'Huawei / Honor (EMUI / HarmonyOS)',
      restrictionCauseAr: 'نظام PowerGenie يراقب تكرار إيقاظ الجهاز ويجمّد التطبيقات غير المستثناة.',
      stepsAr: [
        'الإعدادات ← البطارية ← تشغيل التطبيقات (App launch) ← ابحث عن «صحبة القرآن»',
        'أوقف «الإدارة تلقائياً» واختر «إدارة يدوياً»',
        'فعّل الثلاثة: التشغيل التلقائي + التشغيل الثانوي + العمل بالخلفية',
      ],
      huaweiNoGmsNoteAr: 'يعمل الأذان والأذكار والمصحف محلياً 100% عبر AlarmManager دون الاعتماد على خدمات جوجل.',
    };
  }
  if (raw.includes('oppo') || raw.includes('realme') || raw.includes('oneplus')) {
    return {
      family: 'oppo',
      brandTitleAr: 'OPPO / realme / OnePlus (ColorOS)',
      restrictionCauseAr: 'تجميد المهام المجدولة عند غياب تصريح الإطلاق التلقائي.',
      stepsAr: [
        'الإعدادات ← التطبيقات ← صحبة القرآن ← السماح بالإطلاق التلقائي (Allow auto launch)',
        'استخدام البطارية ← فعّل «السماح بالنشاط في الخلفية»',
      ],
    };
  }
  if (raw.includes('vivo') || raw.includes('iqoo')) {
    return {
      family: 'vivo',
      brandTitleAr: 'vivo / iQOO (Funtouch / OriginOS)',
      restrictionCauseAr: 'منع العمل بالخلفية لحفظ الطاقة.',
      stepsAr: [
        'الإعدادات ← التطبيقات ← تفعيل Autostart لتطبيق صحبة القرآن',
        'البطارية ← إدارة استهلاك الطاقة بالخلفية ← اختر «السماح باستهلاك الطاقة المرتفع»',
      ],
    };
  }
  if (raw.includes('tecno') || raw.includes('infinix') || raw.includes('itel')) {
    return {
      family: 'tecno',
      brandTitleAr: 'Tecno / Infinix / itel (HiOS / XOS)',
      restrictionCauseAr: 'تجميد المنبهات عبر Phone Master حتى لو مُنحت استثناءات أندرويد القياسية.',
      stepsAr: [
        'تطبيق Phone Master ← التشغيل التلقائي وApp Booster ← فعّل «صحبة القرآن»',
        'Power Marathon / Battery Lab ← أوقف تحسين السكون لتطبيق صحبة القرآن',
      ],
    };
  }
  return {
    family: 'generic',
    brandTitleAr: 'أجهزة أندرويد القياسية',
    restrictionCauseAr: 'تحسين البطارية التلقائي قد يؤخر منبه الأذان.',
    stepsAr: ['الإعدادات ← التطبيقات ← صحبة القرآن ← البطارية ← اختر «غير مقيد»', 'تفعيل إذن «المنبّهات والتذكيرات الدقيقة»'],
  };
}
