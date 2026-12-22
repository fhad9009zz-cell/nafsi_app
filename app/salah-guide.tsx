import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  HelpCircle,
  Moon,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SectionLinksStrip } from '@/components/SectionLinksStrip';
import { useNafsiTheme } from '@/constants/theme';

type SalahTabId = 'salah' | 'witr' | 'qiyam' | 'sujud_sahw';
type ModalKind = 'evidence' | 'wisdom';

interface SalahStepItem {
  id: string;
  stepNumber: number;
  titleAr: string;
  actionAndSpeechAr: string;
  recitationBoxAr?: string;
  simpleSaudiAr: string;
  evidenceAr: string;
  sourceAr: string;
  wisdomAr: string;
}

interface PostureTableRow {
  id: string;
  positionOrSittingAr: string;
  sunnahFormAr: string;
  referenceAr: string;
}

interface QiyamTermItem {
  id: string;
  termAr: string;
  meaningAr: string;
}

interface SahwTableRow {
  id: string;
  caseAr: string;
  actionAr: string;
  bestPlaceAr: string;
  isBeforeSalam: boolean;
  referenceAr: string;
}

interface ActiveModalState {
  step: SalahStepItem;
  kind: ModalKind;
}

const SALAH_PROGRESS_STORAGE_KEY = '@nafsi_progress_salah_guide_v1';

const SALAH_TABS: { id: SalahTabId; label: string }[] = [
  { id: 'salah', label: 'صفة صلاة النبي ﷺ' },
  { id: 'witr', label: 'صلاة الوتر' },
  { id: 'qiyam', label: 'قيام الليل والتهجد' },
  { id: 'sujud_sahw', label: 'سجود السهو' },
];

const PROPHETIC_SALAH_STEPS: SalahStepItem[] = [
  {
    id: 'salah-1',
    stepNumber: 1,
    titleAr: 'تكبيرة الإحرام ورفع اليدين (الموضع الأول للرفع)',
    actionAndSpeechAr:
      'تقف متجهاً إلى القبلة، وترفع يديك حذو منكبيك أو حيال أذنيك موجهةً أصابعك للقبلة وتقول:',
    recitationBoxAr: '«اللَّهُ أَكْبَرُ»',
    simpleSaudiAr:
      'أول ما تدخل الصلاة ارفع يدينك يا قدام كتوفك يا قدام أذانيك وقل «الله أكبر».',
    evidenceAr:
      'ثبت أن هذا هو الموضع الأول من المواضع الأربعة الثابتة لرفع اليدين في الصلاة عند افتتاحها.',
    sourceAr:
      'حديث عبد الله بن عمر وأبي حميد الساعدي رضي الله عنهما (متفق عليه / البخاري ومسلم).',
    wisdomAr:
      'استفتاح الصلاة بتعظيم الله تعالى والدخول في إحرامها، وتحريم ما كان مباحاً قبلها من الكلام والأفعال، والتأسي التام بهيئة النبي ﷺ عند الشروع في الصلاة.',
  },
  {
    id: 'salah-2',
    stepNumber: 2,
    titleAr: 'وضع اليدين على الصدر (دون إرسال)',
    actionAndSpeechAr:
      'فور انتهاء التكبير تضع يدك اليمنى على ظهر كفك اليسرى أو على ذراعك اليسرى فوق صدرك (فوق السرة)، ولا ترسل يديك أولاً ثم ترفعهما.',
    simpleSaudiAr:
      'بعد التكبيرة على طول حط يدك اليمين فوق يدك اليسار على صدرك، لا تنزّلها تحت وبعدين ترفعها.',
    evidenceAr:
      'ثبت في السنة صفة وضع اليد اليمنى على اليسرى على الصدر في القيام، دون إرسالٍ يسبق الوضع.',
    sourceAr:
      'حديث وائل بن حجر وسهل بن سعد رضي الله عنهما (صحيح البخاري وصحيح ابن خزيمة).',
    wisdomAr:
      'وضع اليمنى على اليسرى على الصدر هيئةُ ذلٍّ وخشوعٍ وأدبٍ بين يدي الله تعالى، وفي ترك الإرسال مبادرةٌ إلى السنة الثابتة دون حركة زائدة لم ترد.',
  },
  {
    id: 'salah-3',
    stepNumber: 3,
    titleAr: 'دعاء الاستفتاح (سنة مهجورة: التنويع)',
    actionAndSpeechAr:
      'تقرأ في الركعة الأولى فقط (أو أول ركعة من كل تسليمة في النوافل) أحد أدعية الاستفتاح الثابتة وتنوّع بينها أحياناً:',
    recitationBoxAr:
      '• «سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ، وَتَبَارَكَ اسْمُكَ، وَتَعَالَى جَدُّكَ، وَلَا إِلَهَ غَيْرُكَ» (المختصر والأفضل في الفريضة)\n• أو: «اللَّهُمَّ بَاعِدْ بَيْنِي وَبَيْنَ خَطَايَايَ كَمَا بَاعَدْتَ بَيْنَ الْمَشْرِقِ وَالْمَغْرِبِ، اللَّهُمَّ نَقِّنِي مِنْ خَطَايَايَ كَمَا يُنَقَّى الثَّوْبُ الْأَبْيَضُ مِنَ الدَّنَسِ...»\n• أو في صلاة الليل: «وَجَّهْتُ وَجْهِيَ لِلَّذِي فَطَرَ السَّمَاوَاتِ وَالْأَرْضَ حَنِيفًا...»',
    simpleSaudiAr:
      'استفتاح الصلاة سنة، كل فترة نوّع بين هالأدعية عشان تحيي السنة ويحضر قلبك وما يصير كلامك مجرد عادة.',
    evidenceAr:
      'ثبت أن النبي ﷺ كان يستفتح صلاته بأدعية متنوعة من التسبيح والتمجيد وطلب تنقية الخطايا، ووردت هذه الصيغ بأسانيد صحيحة.',
    sourceAr:
      'صحيح البخاري ومسلم (حديث أبي هريرة وعلي) والسنن (حديث عائشة وأبي سعيد).',
    wisdomAr:
      'التنويع بين أدعية الاستفتاح الثابتة يحيي السنة المهجورة ويجدد حضور القلب وتدبر الألفاظ؛ ولا يُشرع تكرار دعاء الاستفتاح في الركعة الثانية أو الثالثة من نفس التسليمة.',
  },
  {
    id: 'salah-4',
    stepNumber: 4,
    titleAr: 'التعوذ والبسملة وقراءة الفاتحة وما تيسر',
    actionAndSpeechAr:
      'تتعوذ من الشيطان الرجيم في الركعة الأولى فقط، ثم تبسمل وتقرأ سورة الفاتحة ثم سورة أو ما تيسر من القرآن؛ وفي بقية الركعات تبسمل وتقرأ دون إعادة التعوذ.',
    recitationBoxAr:
      '«أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ» (في الأولى) ثم «بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ» ثم الفاتحة وما تيسر.',
    simpleSaudiAr:
      'في أول ركعة قل «أعوذ بالله من الشيطان الرجيم» و«بسم الله الرحمن الرحيم» واقرأ الفاتحة والسورة، وبالركعات الثانية بس بسمل واقرأ.',
    evidenceAr:
      'عملاً بقول الله تعالى: ﴿فَإِذَا قَرَأْتَ الْقُرْآنَ فَاسْتَعِذْ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ﴾، وقد رجّح الشيخ ابن باز رحمه الله الاكتفاء بالتعوذ في الركعة الأولى فقط.',
    sourceAr:
      'سورة النحل [آية: 98]، وفتاوى سماحة الشيخ عبد العزيز بن باز رحمه الله.',
    wisdomAr:
      'لأن القراءة في الصلاة متصلة كالشيء الواحد؛ فيكفي التعوذ في أولها لطرد وسوسة الشيطان عند البدء، وتُشرع البسملة في بقية الركعات عند افتتاح سورة جديدة.',
  },
  {
    id: 'salah-5',
    stepNumber: 5,
    titleAr: 'الركوع مع رفع اليدين (الموضع الثاني للرفع)',
    actionAndSpeechAr:
      'ترفع يديك حذو منكبيك أو أذنيك وأنت تقول: «اللَّهُ أَكْبَرُ»، ثم تركع مطمئناً مسوّياً ظهرك وتسبّح:',
    recitationBoxAr: '«سُبْحَانَ رَبِّيَ الْعَظِيمِ» (ثلاثاً أو أكثر)',
    simpleSaudiAr:
      'إذا جيت تركع ارفع يدينك مثل تكبيرة الإحرام وقل «الله أكبر» وانحنِ مطمئن.',
    evidenceAr:
      'ثبت أن النبي ﷺ كان يرفع يديه حذو منكبيه أو أذنيه إذا كبّر للركوع، وهو الموضع الثاني من المواضع الأربعة.',
    sourceAr:
      'صحيح البخاري ومسلم من حديث ابن عمر ومالك بن الحويرث رضي الله عنهما.',
    wisdomAr:
      'اتباع هدي النبي ﷺ في رفع اليدين عند الركوع، وتحقيق الخشوع البدني والقلبي بالطمأنينة وتسوية الظهر وتعظيم الرب سبحانه في هذا الركن.',
  },
  {
    id: 'salah-6',
    stepNumber: 6,
    titleAr: 'الرفع من الركوع (الموضع الثالث للرفع) ووضع اليدين على الصدر',
    actionAndSpeechAr:
      'ترفع رأسك رافعاً يديك حذو منكبيك أو أذنيك، ثم تضع يديك على صدرك كما قبل الركوع وتقول التحميد دون زيادة «والشكر»:',
    recitationBoxAr:
      'عند الرفع: «سَمِعَ اللَّهُ لِمَنْ حَمِدَهُ»\nبعد الاعتدال: «رَبَّنَا وَلَكَ الْحَمْدُ حَمْدًا كَثِيرًا طَيِّبًا مُبَارَكًا فِيهِ، مِلْءَ السَّمَاوَاتِ وَالْأَرْضِ...»',
    simpleSaudiAr:
      'لا قمت من الركوع ارفع يدينك، وإذا وقفت رجّع يدينك على صدرك وقل «ربنا ولك الحمد حمداً كثيراً طيباً مباركاً فيه» بدون زيادة «والشكر».',
    evidenceAr:
      'ثبت الرفع من الركوع مع رفع اليدين (الموضع الثالث)، وصح وضع اليمنى على اليسرى حال القيام مطلقاً، كما ثبتت صيغة التحميد في السنة ولم ترد زيادة «والشكر».',
    sourceAr:
      'الصحيحان (حديث ابن عمر وأبي حميد الساعدي ووائل بن حجر)، وفتاوى ابن باز.',
    wisdomAr:
      'إعادة وضع اليدين على الصدر بعد الركوع اقتداءً بسنة القيام في الصلاة، والوقوف على الألفاظ النبوية المأثورة في التحميد دون إحداث زيادة لم ترد.',
  },
  {
    id: 'salah-7',
    stepNumber: 7,
    titleAr: 'السجود الأول (دون رفع اليدين)',
    actionAndSpeechAr:
      'تهوي إلى السجود قائلاً «اللَّهُ أَكْبَرُ» دون رفع اليدين، وتسجد مطمئناً على الأعضاء السبعة وتسبّح وتدعو بما تيسر:',
    recitationBoxAr:
      '«سُبْحَانَ رَبِّيَ الْأَعْلَى» (ثلاثاً)، و«سُبْحَانَكَ اللَّهُمَّ رَبَّنَا وَبِحَمْدِكَ، اللَّهُمَّ اغْفِرْ لِي»',
    simpleSaudiAr:
      'إذا نزلت تسجد لا ترفع يدينك، بس قل «الله أكبر» وانزل، وسبّح وادعِ ربك في السجود.',
    evidenceAr:
      'ثبت في حديث ابن عمر رضي الله عنهما في الصحيحين أن النبي ﷺ كان يرفع يديه عند الإحرام والركوع والرفع منه، ولا يفعل ذلك في السجود؛ وبيّن الشيخ ابن باز أن أحاديث رفع اليدين عند السجود ضعيفة شاذة.',
    sourceAr:
      'صحيح البخاري ومسلم، وتحقيقات وفتاوى الشيخ عبد العزيز بن باز رحمه الله.',
    wisdomAr:
      'الالتزام بمواضع رفع اليدين الصحيحة واجتناب الروايات الشاذة، واغتنام أقرب موضع للعبد من ربه بالإكثار من الدعاء والتسبيح في طمأنينة تامة.',
  },
  {
    id: 'salah-8',
    stepNumber: 8,
    titleAr: 'الجلسة بين السجدتين (الافتراش)',
    actionAndSpeechAr:
      'ترفع رأسك مكبّراً وتجلس مفترشاً (تفرش رجلك اليسرى وتجلس عليها وتنصب اليمنى)، وتطيل الاعتدال قائلاً:',
    recitationBoxAr: '«رَبِّ اغْفِرْ لِي، رَبِّ اغْفِرْ لِي»',
    simpleSaudiAr:
      'بين السجدتين اقعد على رجلك اليسرى وخلّك مطمئن وقل «رب اغفر لي، رب اغفر لي».',
    evidenceAr:
      'ثبتت صفة الافتراش في الجلوس بين السجدتين والتشهد الأول، مع تطويل الاعتدال والدعاء بالمغفرة.',
    sourceAr:
      'حديث أبي حميد الساعدي رضي الله عنه (صحيح البخاري)، والسنن (حديث حذيفة وابن عباس).',
    wisdomAr:
      'تحقيق الطمأنينة الكاملة في ركنٍ يغفل كثير من المصلين عن إتمام اعتداله، والتوسل إلى الله بطلب المغفرة بين السجدتين.',
  },
  {
    id: 'salah-9',
    stepNumber: 9,
    titleAr: 'السجود الثاني ثم جلسة الاستراحة (سنة مهجورة)',
    actionAndSpeechAr:
      'تسجد السجدة الثانية مكبّراً كما في الأولى، ثم قبل أن تقوم إلى الركعة الثانية أو الرابعة تجلس جلسة خفيفة بغير ذكر (جلسة الاستراحة) ثم تنهض قائماً.',
    simpleSaudiAr:
      'إذا خلّصت السجدة الثانية في الركعة الأولى أو الثالثة، لا تفز واقف على طول؛ اقعد ثانية وحدة خفيفة بدون ذكر ثم قم، وهذي سنة يغفل عنها كثير من الناس.',
    evidenceAr:
      'ثبت أن النبي ﷺ كان إذا كان في وتر من صلاته (أي نهاية الأولى والثالثة) لم ينهض حتى يستوي قاعداً؛ وقرر الشيخ ابن باز أن الصواب ثبوتها من صفة الصلاة للصغير والكبير وليست خاصة بكبره ﷺ.',
    sourceAr:
      'صحيح البخاري (حديث مالك بن الحويرث رضي الله عنه)، وفتاوى الشيخ ابن باز.',
    wisdomAr:
      'إحياء سنة مهجورة من صفة الصلاة النبوية، وتمكين الجسد من الاستقرار والاتزان قبل النهوض إلى الركعة التالية دون عجلة.',
  },
  {
    id: 'salah-10',
    stepNumber: 10,
    titleAr:
      'التشهد الأول (الافتراش والإشارة بالسبابة) والقيام للثالثة (الموضع الرابع للرفع)',
    actionAndSpeechAr:
      'تجلس مفترشاً، وتقبض أصابع يدك اليمنى وتشير بالسبابة محنيةً قليلاً من أول الجلوس وتحركها قليلاً عند الدعاء وتقرأ التشهد (ويستحب عند ابن باز الصلاة على النبي ﷺ فيه)، ثم تقوم للثالثة رافعاً يديك حذو منكبيك أو أذنيك (الموضع الرابع للرفع).',
    recitationBoxAr:
      '«التَّحِيَّاتُ لِلَّهِ وَالصَّلَوَاتُ وَالطَّيِّبَاتُ، السَّلَامُ عَلَيْكَ أَيُّهَا النَّبِيُّ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ، السَّلَامُ عَلَيْنَا وَعَلَى عِبَادِ اللَّهِ الصَّالِحِينَ، أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ» (أو صيغة ابن عباس: «التَّحِيَّاتُ الْمُبَارَكَاتُ الصَّلَوَاتُ الطَّيِّبَاتُ لِلَّهِ...»)',
    simpleSaudiAr:
      'بالتشهد الأول اقعد مفترش واشِر بالسبابة وحركها شوي عند الدعاء، وقل التحيات وصلّ على النبي، وإذا جيت تقوم للثالثة ارفع يدينك حذو كتوفك أو أذانيك.',
    evidenceAr:
      'ثبتت صيغتا التشهد عن ابن مسعود وابن عباس، وثبت الافتراش والإشارة بالسبابة، وثبت رفع اليدين عند القيام من الركعتين الأوليين وهو الموضع الرابع في السنة.',
    sourceAr:
      'صحيح البخاري ومسلم، وفتاوى سماحة الشيخ عبد العزيز بن باز رحمه الله.',
    wisdomAr:
      'عقدُ اليد اليمنى والإشارة بالسبابة يجمعان القلب على معنى التوحيد والإخلاص، ورفع اليدين عند القيام للثالثة يُكمل المواضع الأربعة الثابتة في الصلاة.',
  },
  {
    id: 'salah-11',
    stepNumber: 11,
    titleAr:
      'التشهد الأخير (التورك في الثلاثية والرباعية، والافتراش في الثنائية)',
    actionAndSpeechAr:
      'في الثلاثية والرباعية تتورك فتجلس بمقعدتك على الأرض وتخرج رجلك اليسرى من جهة اليمين تحت فخذك وساقك وتنصب اليمنى؛ أما في الثنائية (الفجر، الجمعة، النوافل) فالسنة الافتراش. وتقرأ التشهد ثم الصلاة الإبراهيمية:',
    recitationBoxAr:
      '«اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ، اللَّهُمَّ بَارِكْ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ كَمَا بَارَكْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ»',
    simpleSaudiAr:
      'لو الصلاة ثنتين (زي الفجر والسنن) اقعد مفترش، ولو ثلاث أو أربع (الظهر والعصر والمغرب والعشاء) قعدتك الأخيرة تورّك، طلّع رجلك اليسرى من تحت ساقك اليمين واقعد على الأرض واقرأ التشهد والصلاة الإبراهيمية.',
    evidenceAr:
      'ثبت التورك في الجلسة الأخيرة في الصلاة ذات التشهدين من حديث أبي حميد الساعدي، وبحسب فتاوى الشيخ ابن باز فالسنة في الصلاة الثنائية الافتراش في تشهدها الأخير. والصلاة الإبراهيمية ثابتة في الصحيحين.',
    sourceAr:
      'صحيح البخاري (حديث أبي حميد الساعدي وكعب بن عجرة) وفتاوى ابن باز.',
    wisdomAr:
      'الافتراش أليق بالتشهد الأول والثنائية لقصر الجلسة أو التهيؤ للقيام، بينما التورك أريح وأثبت للمصلي في الجلسة الأخيرة الطويلة في الثلاثية والرباعية مع الدعاء بعد الصلاة الإبراهيمية.',
  },
  {
    id: 'salah-12',
    stepNumber: 12,
    titleAr: 'التعوذ من الأربع والدعاء قبل السلام (سنة مؤكدة)',
    actionAndSpeechAr:
      'قبل أن تسلم تستعيذ بالله من الأربع، ثم تتخير من الدعاء أعجبه إليك:',
    recitationBoxAr:
      '«اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ عَذَابِ جَهَنَّمَ، وَمِنْ عَذَابِ الْقَبْرِ، وَمِنْ فِتْنَةِ الْمَحْيَا وَالْمَمَاتِ، وَمِنْ فِتْنَةِ الْمَسِيحِ الدَّجَّالِ»',
    simpleSaudiAr:
      'لا تسلم على طول بعد الصلاة على النبي؛ تعوّذ بالله من الأربع وادعِ لنفسك بما تحب من خير الدنيا والآخرة.',
    evidenceAr:
      'أمر النبي ﷺ بالتعوذ من هذه الأربع بعد التشهد الأخير قبل السلام، وكان يفعل ذلك في الفريضة والنافلة ويرشد إلى التخير من الدعاء بعده.',
    sourceAr:
      'صحيح مسلم (حديث أبي هريرة رضي الله عنه) وصحيح البخاري (حديث ابن مسعود).',
    wisdomAr:
      'تُعد من آكد السنن في ختام الصلاة؛ فتحصّن المسلم من أعظم الفتن والعذاب في الدنيا والآخرة، وهي من أرجى مواطن استجابة الدعاء لأن المصلي لا يزال في صلاته.',
  },
  {
    id: 'salah-13',
    stepNumber: 13,
    titleAr: 'التسليم',
    actionAndSpeechAr: 'تلتفت عن يمينك ثم عن يسارك وتقول في كل جهة:',
    recitationBoxAr:
      'عن اليمين: «السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ»\nعن اليسار: «السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ»',
    simpleSaudiAr:
      'اختم صلاتك بالتسليم يمين ويسار وقل «السلام عليكم ورحمة الله» ثم ابدأ أذكار ما بعد الصلاة.',
    evidenceAr:
      'ثبت في صفة تسليم النبي ﷺ من صلاته عن يمينه وعن يساره؛ والمحفوظ في السنة عند الشيخ ابن باز هو «السلام عليكم ورحمة الله» فقط، مع وجود خلاف معتبر في زيادة «وبركاته» في بعض الروايات.',
    sourceAr:
      'سنن أبي داود والترمذي والنسائي (حديث ابن مسعود) وفتاوى ابن باز.',
    wisdomAr:
      'التسليم هو التحليل الذي ينهي به المصلي إحرام صلاته، وفيه إلقاء السلام والدعاء بالرحمة على من عن يمينه وشماله من المصلين والملائكة الكرام.',
  },
];

const POSTURE_SUMMARY_TABLE: PostureTableRow[] = [
  {
    id: 'pos-1',
    positionOrSittingAr: 'مواضع رفع اليدين الأربعة',
    sunnahFormAr:
      'الإحرام، الركوع، الرفع منه، القيام من التشهد الأول (حذو المنكبين أو الأذنين)',
    referenceAr: 'حديث ابن عمر وأبي حميد وفتاوى ابن باز',
  },
  {
    id: 'pos-2',
    positionOrSittingAr: 'الجلوس بين السجدتين والتشهد الأول',
    sunnahFormAr: 'الافتراش',
    referenceAr: 'حديث أبي حميد الساعدي',
  },
  {
    id: 'pos-3',
    positionOrSittingAr: 'التشهد الأخير في الثنائية (الفجر، الجمعة، النفل)',
    sunnahFormAr: 'الافتراش (هو الأفضل)',
    referenceAr: 'فتاوى ابن باز',
  },
  {
    id: 'pos-4',
    positionOrSittingAr: 'التشهد الأخير في الثلاثية والرباعية',
    sunnahFormAr: 'التورك (إخراج اليسرى من تحت الساق والفخذ على الأرض)',
    referenceAr: 'حديث أبي حميد الساعدي',
  },
];

const WITR_STEPS: SalahStepItem[] = [
  {
    id: 'witr-1',
    stepNumber: 1,
    titleAr: 'اختيار عدد الركعات وصفة السرد أو الفصل',
    actionAndSpeechAr:
      'يمكنك الإيتار بركعة، أو بثلاث، أو بخمس، أو بسبع، أو بتسع، أو بإحدى عشرة. وإذا أوترت بثلاث فالأيسر والأفضل أن تصلي ركعتين وتسلّم ثم تصلي ركعة واحدة، وإن سردتها ثلاثاً بتسليمة واحدة فلتكن بجلسة واحدة وتشهد واحد (لئلا تُشبَّه بصلاة المغرب).',
    simpleSaudiAr:
      'إن صليت ثلاث وتر، الأفضل تصلي ثنتين وتسلم ثم وحدة وتسلم، أو تسردها ثلاث ورا بعض بس بتشهد واحد بالأخير عشان ما تشبه المغرب.',
    evidenceAr:
      'ثبت أن النبي ﷺ أوتر بأعداد فردية متنوعة، وورد النهي عن الإيتار بثلاثٍ تشبَّه بصلاة المغرب (أي بجلستين وتشهدين).',
    sourceAr:
      'صحيح البخاري ومسلم، ومستدرك الحاكم وسنن البيهقي (النهي عن التشبيه بالمغرب).',
    wisdomAr:
      'فسحة الشريعة في اختيار العدد المناسب لهمة المصلي وحاله، والبعد عن مشابهة صلاة الفريضة (المغرب) في الهيئة بالفصل بتسليمتين أو بالاقتصار على تشهد واحد في آخرها.',
  },
  {
    id: 'witr-2',
    stepNumber: 2,
    titleAr: 'القراءة في صلاة الوتر',
    actionAndSpeechAr:
      'إذا أوترت بواحدة فاقرأ بعد الفاتحة ما شئت (وإن قرأت «قل هو الله أحد» فلا حرج). وإذا أوترت بثلاث فالسنة أن تقرأ بعد الفاتحة بالترتيب:',
    recitationBoxAr:
      '• الركعة الأولى: سورة ﴿سَبِّحِ اسْمَ رَبِّكَ الْأَعْلَى﴾\n• الركعة الثانية: سورة ﴿قُلْ يَا أَيُّهَا الْكَافِرُونَ﴾\n• الركعة الثالثة: سورة ﴿قُلْ هُوَ اللَّهُ أَحَدٌ﴾ فقط',
    simpleSaudiAr: 'إذا أوترت بثلاث اقرأ بالترتيب: الأعلى، الكافرون، الإخلاص.',
    evidenceAr:
      'ثبت في السنة قراءة هذه السور الثلاث في ركعات الوتر الثلاث؛ ونبّه الشيخ ابن باز رحمه الله على ضعف رواية قراءة المعوذتين مع الإخلاص في الثالثة وأن المحفوظ الإخلاص فقط.',
    sourceAr:
      'سنن أبي داود والترمذي والنسائي (حديث أبي بن كعب وابن عباس) وتنبيه ابن باز.',
    wisdomAr:
      'ختم صلاة الليل بهذه السور التي تجمع تنزيه الله وتسبيحه، والبراءة من الشرك، وتحقيق التوحيد الخالص، مع التحري في اتباع الرواية المحفوظة دون الزيادة الضعيفة.',
  },
  {
    id: 'witr-3',
    stepNumber: 3,
    titleAr: 'موضع القنوت ورفع اليدين',
    actionAndSpeechAr:
      'بعد الرفع من ركوع الركعة الأخيرة (ويمكن قبل الركوع أحياناً لكن الأكثر بعد الركوع) ترفع يديك وتقنت؛ والقنوت في الوتر مستحب وليس بواجب (ولو أوترت بدونه فالصلاة صحيحة).',
    simpleSaudiAr:
      'بعد ما ترفع من الركوع بالركعة الأخيرة ارفع يدينك وادعِ القنوت، ولو كنت مستعجل أو نسيت القنوت صلاتك صحيحة وما عليك شي.',
    evidenceAr:
      'ثبتت صفة القنوت بعد الركوع وقبله في السنن، والأكثر والأرجح بعد الرفع من الركوع، وقررت الفتاوى أن القنوت في الوتر مستحب غير واجب.',
    sourceAr:
      'الصحيحان والسنن، وفتاوى اللجنة الدائمة والإمامين ابن باز وابن عثيمين رحمهما الله.',
    wisdomAr:
      'بيان استحباب القنوت دون إيجاب حتى لا يتحرج المسلم من أداء الوتر إذا نسي القنوت أو كان مستعجلاً في ختام ليله.',
  },
  {
    id: 'witr-4',
    stepNumber: 4,
    titleAr: 'دعاء القنوت (بالتشكيل)',
    actionAndSpeechAr:
      'تدعو بدعاء القنوت المأثور، ويمكن الزيادة عليه بما تيسر من جوامع الدعاء دون إطالة شاقة (وبقنوت عمر: «اللَّهُمَّ إِنَّا نَسْتَعِينُكَ وَنَسْتَهْدِيكَ...»)، ثم تسجد سجدتين وتتشهد وتسلّم:',
    recitationBoxAr:
      '«اللَّهُمَّ اهْدِنِي فِيمَنْ هَدَيْتَ، وَعَافِنِي فِيمَنْ عَافَيْتَ، وَتَوَلَّنِي فِيمَنْ تَوَلَّيْتَ، وَبَارِكْ لِي فِيمَا أَعْطَيْتَ، وَقِنِي شَرَّ مَا قَضَيْتَ، فَإِنَّكَ تَقْضِي وَلَا يُقْضَى عَلَيْكَ، وَإِنَّهُ لَا يَذِلُّ مَنْ وَالَيْتَ، تَبَارَكْتَ رَبَّنَا وَتَعَالَيْتَ»',
    simpleSaudiAr:
      'اقنت بدعاء «اللهم اهدني فيمن هديت...» وزد عليه من الأدعية الجامعة اللي بقلبك بدون تكلف ولا تطويل ممل، وبعدها كمل سجدتينك والتشهد والسلام.',
    evidenceAr:
      'علّمه النبي ﷺ الحسن بن علي رضي الله عنهما (رواه أبو داود برقم 1425، وصححه الألباني في صحيح أبي داود برقم 1281 و1425 وصفة الصلاة ص 95، مع الإشارة إلى وجود خلاف حديثي إذ ذهب بعض المعاصرين كالشيخ العلوان إلى عدم صحته).',
    sourceAr: 'سنن أبي داود (1425) وتحقيق الشيخ الألباني رحمه الله.',
    wisdomAr:
      'جمع هذا الدعاء جوامع خيري الدنيا والآخرة: الهداية والعافية والولاية والبركة والوقاية من الشر مع الثناء على الله، والاقتصار عليه أو الزيادة اليسيرة يحفظ الخشوع دون مشقة.',
  },
];

const QIYAM_TERMS: QiyamTermItem[] = [
  {
    id: 'term-qiyam',
    termAr: 'قيام الليل',
    meaningAr:
      'هو الأعم ويشمل الصلاة وتلاوة القرآن والذكر ولو ساعة في أي جزء من الليل بعد العشاء.',
  },
  {
    id: 'term-tahajjud',
    termAr: 'التهجّد',
    meaningAr: 'خاص بالصلاة في الليل (وقيّده بعضهم بكونه بعد نوم).',
  },
  {
    id: 'term-tarawih',
    termAr: 'التراويح',
    meaningAr: 'تُطلق على قيام الليل أول الليل في رمضان مع التخفيف.',
  },
];

const QIYAM_STEPS: SalahStepItem[] = [
  {
    id: 'qiyam-1',
    stepNumber: 1,
    titleAr: 'التوقيت والنية',
    actionAndSpeechAr:
      'يبدأ وقت قيام الليل والتهجد بعد صلاة العشاء وسنتها البعدية وينتهي بطلوع الفجر الصادق، وأفضله في الثلث الأخير من الليل وقت النزول الإلهي.',
    simpleSaudiAr:
      'من بعد العشاء لين أذان الفجر كله وقت قيام ليل، وأفضل وقت إذا نمت وقمت آخر الليل.',
    evidenceAr:
      'ثبت أن صلاة الليل والوتر ما بين صلاة العشاء إلى طلوع الفجر، وثبت حديث النزول الإلهي في الثلث الأخير من الليل كل ليلة (مع إثبات صفة النزول بلا كيف ولا تمثيل لقوله تعالى: ﴿لَيْسَ كَمِثْلِهِ شَيْءٌ وَهُوَ السَّمِيعُ الْبَصِيرُ﴾).',
    sourceAr: 'صحيح البخاري ومسلم، وسورة الشورى [آية: 11].',
    wisdomAr:
      'التوسعة على المسلم في إحياء أي جزء من الليل حسب استطاعته، والترغيب في الثلث الأخير لكونه أشرف أوقات الليل وأرجاها لإجابة الدعاء.',
  },
  {
    id: 'qiyam-2',
    stepNumber: 2,
    titleAr: 'الافتتاح بركعتين خفيفتين',
    actionAndSpeechAr:
      'يسن أن تبدأ قيامك بركعتين خفيفتين ثم تتابع صلاتك، مع الاستفتاح في كل تسليمة جديدة (لأن كل ركعتين صلاة مستقلة).',
    simpleSaudiAr:
      'أول ما تقوم الليل صلِّ ركعتين خفيفات تنشطك، وبعدها صلِّ على راحتك وتأنّك.',
    evidenceAr:
      'ثبت أن النبي ﷺ كان إذا قام من الليل افتتح صلاته بركعتين خفيفتين وأمر بذلك في أحاديث صحيحة.',
    sourceAr: 'صحيح مسلم (حديث عائشة وأبي هريرة رضي الله عنهما).',
    wisdomAr:
      'لتهيئة البدن وتنشيط النفس عند القيام من النوم قبل التطويل في الركعات التالية، وباعتبار كل ركعتين صلاة مستقلة يُشرع لها الاستفتاح.',
  },
  {
    id: 'qiyam-3',
    stepNumber: 3,
    titleAr: 'أداء الصلاة مثنى مثنى',
    actionAndSpeechAr:
      'تصلي ركعتين ركعتين وتسلّم بعد كل ركعتين، وأفضل العدد ما وافق فعل النبي ﷺ: إحدى عشرة ركعة (ثمان ركعات ثم الوتر بثلاث) أو ثلاث عشرة ركعة مع التأني والركود في القراءة والركوع والسجود، ولا حد لأكثره وأقله ركعتان (وإن أوتر بواحدة فقط أجزأه).',
    simpleSaudiAr:
      'لا تحصر نفسك برقم صعب تترك الصلاة بسببه؛ الأفضل 11 ركعة بتأنٍّ وخشوع، بس لو ما قدرت إلا على ركعتين مع الوتر وداومت عليها، فأحب العمل إلى الله أدومه وإن قل.',
    evidenceAr:
      'قال النبي ﷺ: «صَلَاةُ اللَّيْلِ مَثْنَى مَثْنَى»، وثبتت صلاته إحدى عشرة ركعة أو ثلاث عشرة ركعة في رمضان وغيره مع التطويل والخشوع.',
    sourceAr: 'صحيح البخاري ومسلم (حديث ابن عمر وعائشة رضي الله عنهم).',
    wisdomAr:
      'العبرة في قيام الليل بالخشوع والركود والمداومة على العمل وإن قل، لا بالتعجل في عدد كثير يؤدي إلى السآمة أو الانقطاع.',
  },
  {
    id: 'qiyam-4',
    stepNumber: 4,
    titleAr: 'ختام الصلاة بالوتر (وحكم من أوتر قبل النوم)',
    actionAndSpeechAr:
      'تختم قيامك بركعة الوتر أو ثلاث كما سبق. وإن كنت قد أوترت قبل النوم ثم استيقظت آخر الليل للتهجد، فصلِّ ما تيسر مثنى مثنى ولا تعد الوتر لأن وترك الأول يكفيك.',
    simpleSaudiAr:
      'إذا كنت موتر قبل تنام وصحيت الفجر بدري، صلِّ شفع (ثنتين ثنتين) لين الأذان ولا توتر مرة ثانية.',
    evidenceAr:
      'قال النبي ﷺ: «اجْعَلُوا آخِرَ صَلَاتِكُمْ بِاللَّيْلِ وِتْرًا»، وقال ﷺ: «لَا وِتْرَانِ فِي لَيْلَةٍ».',
    sourceAr:
      'صحيح البخاري ومسلم، وسنن أبي داود والترمذي (وصححه الألباني).',
    wisdomAr:
      'إزالة الحرج عمن أوتر قبل نومه احتياطاً ثم تيسر له الاستيقاظ آخر الليل؛ فلا ينقض وتره ولا يعيده بل يتنفل شفعاً حتى الفجر.',
  },
];

const SUJUD_SAHW_STEPS: SalahStepItem[] = [
  {
    id: 'sahw-1',
    stepNumber: 1,
    titleAr: 'تحديد السبب (الزيادة، النقص، الشك)',
    actionAndSpeechAr:
      'شرع الله سجود السهو لجبر الخلل الحاصل في الصلاة سهواً؛ وأسبابه ثلاثة فقط: الزيادة (مثل ركعة أو ركوع أو سلام في غير محله)، أو النقص (مثل ترك واجب كالتشهد الأول أو ركن)، أو الشك (لم يدرِ كم صلى).',
    simpleSaudiAr:
      'السهو يقع بسبب واحد من ثلاث أشياء: زدت شي بالصلاة، أو نقصت شي، أو شكيت في عدد الركعات.',
    evidenceAr:
      'حُصرت أسباب سجود السهو في الزيادة والنقص والشك استقراءً من أحاديث السهو النبوية كما فصّلها الشيخ ابن عثيمين رحمه الله في «رسالة سجود السهو».',
    sourceAr:
      'رسالة سجود السهو للشيخ محمد بن صالح العثيمين رحمه الله وأحاديث الصحيحين.',
    wisdomAr:
      'من رحمة الله وتيسيره ألا تبطل الصلاة بالسهو البشري المعتاد، بل تُجبر بسجدتين خفيفتين ترغمان الشيطان وتكملان الصلاة.',
  },
  {
    id: 'sahw-2',
    stepNumber: 2,
    titleAr: 'تطبيق قاعدة التعامل مع ترك التشهد الأول',
    actionAndSpeechAr:
      'إذا نسيت التشهد الأول: فإن تذكرت قبل أن ينهض فخذاك عن ساقيك فاستقر جالساً وتشهد ولا سجود عليك؛ وإن تذكرت بعد نهوضك وقبل أن تستتم قائماً فارجع واجلس وتشهد؛ أما إن استتممت قائماً فاستمر في صلاتك ولا ترجع للتشهد، واسجد للسهو قبل السلام.',
    simpleSaudiAr:
      'إذا نسيت التشهد الأول وقمت؛ لو لسه ما استقريت واقف ارجع واجلس، بس لو وقفت كامل خلاص كمل صلاتك واسجد للسهو قبل ما تسلم.',
    evidenceAr:
      'ثبت في حديث عبد الله بن بحينة رضي الله عنه أن النبي ﷺ قام من اثنتين ولم يجلس، فمضى في صلاته وسجد سجدتين قبل السلام؛ وورد التفصيل قبل استتمام القيام في حديث المغيرة.',
    sourceAr:
      'صحيح البخاري ومسلم، وسنن أبي داود وابن ماجه، وفتاوى ابن باز وابن عثيمين.',
    wisdomAr:
      'لأن التشهد الأول واجب والقيام للركعة التالية ركن؛ فإذا انتقل المصلي وتلبّس بالركن واستتم قائماً لم يجز له ترك الركن للعودة إلى الواجب بل يجبره بسجود السهو.',
  },
  {
    id: 'sahw-3',
    stepNumber: 3,
    titleAr: 'تحديد موضع السجود (قبل السلام أم بعده؟)',
    actionAndSpeechAr:
      'الأمر فيه سعة؛ فمن سجد قبل السلام أو بعده فلا حرج في الجميع. لكن الأفضل قبل السلام في جميع الأحوال إلا في حالتين يكون الأفضل فيهما بعد السلام: إذا سلّم عن نقص ركعة فأكثر ثم أتم صلاته وسلّم، أو إذا شك وغلب على ظنه أحد الأمرين (النقص أو التمام) فيبني على غالب ظنه ويسجد بعد السلام.',
    simpleSaudiAr:
      'غالباً سجود السهو يكون قبل السلام، إلا لو سلمت بدري وكملت الركعة الناقصة أو شكيت وبنيت على ظنك الغالب فالأفضل تسجده بعد السلام.',
    evidenceAr:
      'قرّر الإمام عبد العزيز بن باز رحمه الله سعة الأمر مع تفضيل السجود قبل السلام إلا في هاتين الحالتين: حديث ذي اليدين (أبي هريرة) وعمران بن حصين في السلام عن نقص، وحديث ابن مسعود في الشك مع التحري وغلبة الظن.',
    sourceAr:
      'الصحيحان، ومجموع فتاوى سماحة الشيخ عبد العزيز بن باز رحمه الله.',
    wisdomAr:
      'رفع المشقة والحيرة عن المصلين ببيان سعة الأمر، مع ضبط الأفضلية بحسب فعل النبي ﷺ في جبر النقص قبل السلام والزيادة أو تمام التحري بعده.',
  },
  {
    id: 'sahw-4',
    stepNumber: 4,
    titleAr: 'كيفية أداء سجدتي السهو',
    actionAndSpeechAr:
      'لا تحتاج سجدتا السهو إلى تكبيرة إحرام؛ بل تكبر للخفض (السجود الأول)، وتقول «سُبْحَانَ رَبِّيَ الْأَعْلَى»، ثم تكبر للرفع وتجلس بين السجدتين قائلاً «رَبِّ اغْفِرْ لِي»، ثم تكبر وتسجد الثانية، ثم ترفع وتجلس وتسلّم (التسليم ثابت بعد سجدتي السهو سواء كانتا قبل السلام أو بعده).',
    simpleSaudiAr:
      'إذا جا وقت سجود السهو، كبّر واسجد سجدتين عاديتين وبينهم جلسة خفيفة، وبعدها سلّم يمين ويسار وبكذا تكون صلاتك انْجَبَرت بإذن الله.',
    evidenceAr:
      'ثبت في الصحيحين والسنن التكبير عند الخفض والرفع بين سجدتي السهو، وثبوت التسليم بعدهما سواء وقعتا قبل السلام أو بعده.',
    sourceAr:
      'صحيح البخاري ومسلم، وفتاوى الشيخ ابن باز ورسالة سجود السهو لابن عثيمين.',
    wisdomAr:
      'لأن سجدتي السهو تابعتان للصلاة وجابرتان لها فلا تفتقران إلى إحرام جديد، ويكون التسليم ختاماً للخروج منهما في الحالتين.',
  },
];

const SAHW_CASES_TABLE: SahwTableRow[] = [
  {
    id: 'sahw-case-1',
    caseAr: 'نسيان التشهد الأول (بعد استتمام القيام)',
    actionAr: 'يمضي في صلاته ولا يرجع للتشهد',
    bestPlaceAr: 'قبل السلام',
    isBeforeSalam: true,
    referenceAr: 'ابن عثيمين / ابن باز',
  },
  {
    id: 'sahw-case-2',
    caseAr: 'السلام عن نقص ركعة فأكثر',
    actionAr: 'يأتي بما نقص ثم يتشهد ويسلّم',
    bestPlaceAr: 'بعد السلام (اقتداءً بحديث أبي هريرة وعمران بن حصين)',
    isBeforeSalam: false,
    referenceAr: 'ابن باز',
  },
  {
    id: 'sahw-case-3',
    caseAr: 'الشك مع غلبة الظن (النقص أو التمام)',
    actionAr: 'يبني على غالب ظنه ويتم صلاته ويسلّم',
    bestPlaceAr: 'بعد السلام (لحديث ابن مسعود)',
    isBeforeSalam: false,
    referenceAr: 'ابن باز',
  },
  {
    id: 'sahw-case-4',
    caseAr: 'الشك المتساوي (دون غلبة ظن)',
    actionAr: 'يطرح الشك ويبني على الأقل (اليقين)',
    bestPlaceAr: 'قبل السلام (لحديث أبي سعيد الخدري)',
    isBeforeSalam: true,
    referenceAr: 'ابن باز / رسالة سجود السهو',
  },
];

const ALL_STEP_IDS = new Set<string>([
  ...PROPHETIC_SALAH_STEPS.map((s) => s.id),
  ...WITR_STEPS.map((s) => s.id),
  ...QIYAM_STEPS.map((s) => s.id),
  ...SUJUD_SAHW_STEPS.map((s) => s.id),
]);

const TOTAL_STEPS_COUNT = ALL_STEP_IDS.size;

function SalahStepCard({
  item,
  isCompleted,
  onToggleComplete,
  onOpenModal,
  theme,
}: {
  item: SalahStepItem;
  isCompleted: boolean;
  onToggleComplete: (id: string) => void;
  onOpenModal: (step: SalahStepItem, kind: ModalKind) => void;
  theme: ReturnType<typeof useNafsiTheme>;
}) {
  return (
    <View
      style={{
        backgroundColor: theme.surface,
        borderColor: isCompleted ? theme.sage : theme.border,
      }}
      className="rounded-3xl border p-4 mb-3.5"
    >
      <View className="flex-row items-center gap-2.5 mb-2.5">
        <View
          style={{
            backgroundColor: isCompleted ? theme.sage : theme.sageSoftBg,
          }}
          className="w-8 h-8 rounded-full items-center justify-center"
        >
          <Text
            style={{ color: isCompleted ? '#FFFFFF' : theme.sage }}
            className="text-xs font-black"
          >
            {item.stepNumber}
          </Text>
        </View>

        <Text
          style={{ color: theme.textPrimary, lineHeight: 22 }}
          className="flex-1 text-base font-bold text-right"
        >
          {item.titleAr}
        </Text>
      </View>

      <Text
        style={{ color: theme.textPrimary }}
        className="text-xs text-right leading-6 mb-2.5"
      >
        {item.actionAndSpeechAr}
      </Text>

      {item.recitationBoxAr ? (
        <View
          style={{
            backgroundColor: theme.goldSoftBg,
            borderColor: theme.border,
          }}
          className="rounded-2xl border p-3 mb-2.5"
        >
          <Text
            style={{ color: theme.textPrimary }}
            className="text-xs font-semibold text-right leading-6"
          >
            {item.recitationBoxAr}
          </Text>
        </View>
      ) : null}

      <View
        style={{ backgroundColor: theme.surfaceElevated }}
        className="rounded-2xl p-3 mb-3"
      >
        <Text
          style={{ color: theme.sage }}
          className="text-xs font-bold text-right leading-5"
        >
          ببساطة ووش تسوي: {item.simpleSaudiAr}
        </Text>
      </View>

      <View
        style={{ borderTopColor: theme.border }}
        className="border-t pt-3 gap-2"
      >
        <View className="flex-row items-center gap-2">
          <Pressable
            onPress={() => onOpenModal(item, 'evidence')}
            style={{
              backgroundColor: theme.goldSoftBg,
              borderColor: theme.border,
            }}
            className="flex-1 flex-row items-center justify-center gap-1.5 rounded-xl border py-2 px-3 active:opacity-80"
          >
            <BookOpen size={14} color={theme.gold} />
            <Text style={{ color: theme.gold }} className="text-xs font-bold">
              الدليل
            </Text>
          </Pressable>

          <Pressable
            onPress={() => onOpenModal(item, 'wisdom')}
            style={{
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.border,
            }}
            className="flex-1 flex-row items-center justify-center gap-1.5 rounded-xl border py-2 px-3 active:opacity-80"
          >
            <HelpCircle size={14} color={theme.textSecondary} />
            <Text
              style={{ color: theme.textPrimary }}
              className="text-xs font-bold"
            >
              لماذا؟
            </Text>
          </Pressable>
        </View>

        <Pressable
          onPress={() => onToggleComplete(item.id)}
          style={{
            backgroundColor: isCompleted ? theme.sage : theme.sageSoftBg,
            borderColor: isCompleted ? theme.sage : theme.border,
          }}
          className="w-full flex-row items-center justify-center gap-2 rounded-xl border py-2.5 px-3 active:opacity-85"
        >
          <CheckCircle2
            size={15}
            color={isCompleted ? '#FFFFFF' : theme.sage}
          />
          <Text
            style={{ color: isCompleted ? '#FFFFFF' : theme.sage }}
            className="text-xs font-bold"
          >
            أتقنتُ هذه الخطوة ✓
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function SalahGuideScreen() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();

  const mainScrollRef = useRef<any>(null);

  const [activeTab, setActiveTab] = useState<SalahTabId>('salah');
  const [completedSteps, setCompletedSteps] = useState<Record<string, boolean>>(
    {}
  );
  const [isProgressLoaded, setIsProgressLoaded] = useState(false);
  const [modalState, setModalState] = useState<ActiveModalState | null>(null);
  const [isResetModalVisible, setIsResetModalVisible] = useState(false);

  useEffect(() => {
    const t = params.tab;
    if (
      t === 'salah' ||
      t === 'witr' ||
      t === 'qiyam' ||
      t === 'sujud_sahw'
    ) {
      setActiveTab(t);
    }
  }, [params.tab]);

  useEffect(() => {
    let isMounted = true;

    const loadSavedProgress = async () => {
      try {
        const raw = await AsyncStorage.getItem(SALAH_PROGRESS_STORAGE_KEY);
        if (!isMounted || !raw) return;

        const parsed: unknown = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          const sanitized: Record<string, boolean> = {};
          for (const [key, value] of Object.entries(parsed)) {
            if (value === true && ALL_STEP_IDS.has(key)) {
              sanitized[key] = true;
            }
          }
          setCompletedSteps((prev) => ({ ...sanitized, ...prev }));
        }
      } catch {
        // Ignore storage read or JSON parse errors gracefully
      } finally {
        if (isMounted) {
          setIsProgressLoaded(true);
        }
      }
    };

    void loadSavedProgress();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isProgressLoaded) return;

    const persistProgress = async () => {
      try {
        const hasCompletedSteps = Object.values(completedSteps).some(Boolean);
        if (hasCompletedSteps) {
          await AsyncStorage.setItem(
            SALAH_PROGRESS_STORAGE_KEY,
            JSON.stringify(completedSteps)
          );
        } else {
          await AsyncStorage.removeItem(SALAH_PROGRESS_STORAGE_KEY);
        }
      } catch {
        // Ignore storage write errors gracefully
      }
    };

    void persistProgress();
  }, [completedSteps, isProgressLoaded]);

  const currentTabSteps = useMemo(() => {
    switch (activeTab) {
      case 'salah':
        return PROPHETIC_SALAH_STEPS;
      case 'witr':
        return WITR_STEPS;
      case 'qiyam':
        return QIYAM_STEPS;
      case 'sujud_sahw':
        return SUJUD_SAHW_STEPS;
    }
  }, [activeTab]);

  const completedInCurrentTab = useMemo(
    () => currentTabSteps.filter((s) => Boolean(completedSteps[s.id])).length,
    [currentTabSteps, completedSteps]
  );

  const totalCompletedCount = useMemo(
    () =>
      Object.entries(completedSteps).filter(
        ([id, done]) => Boolean(done) && ALL_STEP_IDS.has(id)
      ).length,
    [completedSteps]
  );

  const progressRatio =
    currentTabSteps.length > 0
      ? completedInCurrentTab / currentTabSteps.length
      : 0;

  const handleSelectTab = (tabId: SalahTabId) => {
    setActiveTab(tabId);
    mainScrollRef.current?.scrollTo?.({ y: 0, animated: true });
  };

  const handleToggleStepComplete = (stepId: string) => {
    const nextValue = !completedSteps[stepId];
    if (Platform.OS !== 'web') {
      if (nextValue) {
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success
        ).catch(() => {});
      } else {
        void Haptics.selectionAsync().catch(() => {});
      }
    }
    setCompletedSteps((prev) => {
      const updated = { ...prev };
      if (!prev[stepId]) {
        updated[stepId] = true;
      } else {
        delete updated[stepId];
      }
      return updated;
    });
  };

  const handleResetCurrentTab = () => {
    if (Platform.OS !== 'web') {
      void Haptics.selectionAsync().catch(() => {});
    }
    setCompletedSteps((prev) => {
      const updated = { ...prev };
      for (const step of currentTabSteps) {
        delete updated[step.id];
      }
      return updated;
    });
  };

  const handleOpenResetModal = () => {
    if (Platform.OS !== 'web') {
      void Haptics.selectionAsync().catch(() => {});
    }
    setIsResetModalVisible(true);
  };

  const handleConfirmResetAll = async () => {
    if (Platform.OS !== 'web') {
      void Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Warning
      ).catch(() => {});
    }
    setIsResetModalVisible(false);
    setCompletedSteps({});
    try {
      await AsyncStorage.removeItem(SALAH_PROGRESS_STORAGE_KEY);
    } catch {
      // Ignore storage removal errors gracefully
    }
  };

  const handleOpenModal = (step: SalahStepItem, kind: ModalKind) => {
    if (Platform.OS !== 'web') {
      void Haptics.selectionAsync().catch(() => {});
    }
    setModalState({ step, kind });
  };

  const tabMeta = useMemo(() => {
    switch (activeTab) {
      case 'salah':
        return {
          title: 'صفة صلاة النبي ﷺ (١٣ خطوة)',
          subtitle:
            'من تكبيرة الإحرام إلى التسليم بتسلسل عملي يشمل حركة الجوارح وقول اللسان والسنن المهجورة.',
        };
      case 'witr':
        return {
          title: 'صفة صلاة الوتر (٤ خطوات)',
          subtitle:
            'تُختم بها صلاة الليل، مع بيان السور المسنونة ونص دعاء القنوت المأثور بالتشكيل.',
        };
      case 'qiyam':
        return {
          title: 'قيام الليل والتهجد (٤ خطوات)',
          subtitle:
            'الفرق الشرعي بين القيام والتهجد والتراويح، وكيفية افتتاح الليل وأدائه مثنى مثنى.',
        };
      case 'sujud_sahw':
        return {
          title: 'صفة سجود السهو (٤ خطوات)',
          subtitle:
            'أسباب السهو الثلاثة، وقاعدة التشهد الأول، وموضع السجود قبل السلام أو بعده.',
        };
    }
  }, [activeTab]);

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: theme.background }}
      edges={['top', 'bottom', 'left', 'right']}
    >
      <View
        style={{ borderBottomColor: theme.border }}
        className="flex-row items-center justify-between px-4 py-3.5 border-b"
      >
        <Pressable
          onPress={() => {
            if (router.canGoBack()) router.back();
            else router.replace('/(tabs)' as never);
          }}
          style={{ backgroundColor: theme.surfaceElevated }}
          className="w-9 h-9 rounded-full items-center justify-center"
        >
          <ArrowRight size={18} color={theme.textPrimary} />
        </Pressable>

        <View className="flex-row items-center justify-center gap-2 flex-1 px-2">
          <Compass size={18} color={theme.sage} />
          <Text
            style={{ color: theme.textPrimary, lineHeight: 24, flexShrink: 1 }}
            className="text-base font-black text-center"
          >
            صفة الصلاة وقيام الليل والوتر خطوة بخطوة
          </Text>
        </View>

        <View className="w-9 h-9" />
      </View>

      <View
        style={{
          backgroundColor: theme.surface,
          borderBottomColor: theme.border,
        }}
        className="flex-row items-center justify-between px-4 py-2 border-b gap-2"
      >
        <View className="flex-row items-center gap-1.5 flex-1">
          <CheckCircle2
            size={14}
            color={totalCompletedCount > 0 ? theme.sage : theme.textMuted}
          />
          <Text
            style={{
              color:
                totalCompletedCount > 0
                  ? theme.textPrimary
                  : theme.textSecondary,
            }}
            className="text-xs font-bold"
          >
            إجمالي التقدّم المحفوظ: {totalCompletedCount} من {TOTAL_STEPS_COUNT}
          </Text>
        </View>

        <Pressable
          onPress={handleOpenResetModal}
          disabled={!isProgressLoaded || totalCompletedCount === 0}
          accessibilityRole="button"
          accessibilityLabel="إعادة ضبط التقدم"
          style={{
            backgroundColor:
              totalCompletedCount > 0
                ? theme.goldSoftBg
                : theme.surfaceElevated,
            borderColor: theme.border,
            opacity: totalCompletedCount > 0 ? 1 : 0.5,
          }}
          className="flex-row items-center gap-1.5 rounded-full border px-3 py-1.5 active:opacity-75"
        >
          <RotateCcw
            size={12}
            color={totalCompletedCount > 0 ? theme.gold : theme.textMuted}
          />
          <Text
            style={{
              color: totalCompletedCount > 0 ? theme.gold : theme.textMuted,
            }}
            className="text-[11px] font-bold"
          >
            إعادة ضبط التقدم
          </Text>
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{
          flexGrow: 0,
          borderBottomWidth: 1,
          borderBottomColor: theme.border,
        }}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingVertical: 10,
          gap: 8,
          alignItems: 'center',
        }}
      >
        {SALAH_TABS.map((t) => {
          const active = activeTab === t.id;
          return (
            <Pressable
              key={t.id}
              onPress={() => handleSelectTab(t.id)}
              style={{
                backgroundColor: active ? theme.sage : theme.surface,
                borderColor: active ? theme.sage : theme.border,
                minHeight: 40,
              }}
              className="rounded-full border px-4 py-2 justify-center items-center"
            >
              <Text
                style={{
                  color: active ? '#FFFFFF' : theme.textPrimary,
                  lineHeight: 20,
                }}
                className="text-xs font-bold"
              >
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView
        ref={mainScrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 18, paddingBottom: 36 }}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={{ backgroundColor: theme.surface, borderColor: theme.sage }}
          className="rounded-3xl border p-4 mb-4"
        >
          <View className="flex-row items-center justify-between mb-1.5">
            <View
              style={{ backgroundColor: theme.sageSoftBg }}
              className="w-10 h-10 rounded-2xl items-center justify-center"
            >
              {activeTab === 'qiyam' || activeTab === 'witr' ? (
                <Moon size={20} color={theme.sage} />
              ) : (
                <Sparkles size={20} color={theme.sage} />
              )}
            </View>

            <View className="flex-1 mr-3">
              <Text
                style={{ color: theme.textPrimary }}
                className="text-base font-black text-right"
              >
                {tabMeta.title}
              </Text>
              <Text
                style={{ color: theme.textSecondary }}
                className="text-xs text-right leading-5 mt-0.5"
              >
                {tabMeta.subtitle}
              </Text>
            </View>
          </View>

          <View
            style={{ backgroundColor: theme.surfaceElevated }}
            className="rounded-2xl p-3 mt-2"
          >
            <View className="flex-row items-center justify-between mb-2">
              <Text
                style={{ color: theme.textPrimary }}
                className="text-xs font-bold"
              >
                تقدّم الإتقان: {completedInCurrentTab} من{' '}
                {currentTabSteps.length} خطوات
              </Text>

              {completedInCurrentTab > 0 ? (
                <Pressable
                  onPress={handleResetCurrentTab}
                  className="flex-row items-center gap-1 active:opacity-75"
                >
                  <RotateCcw size={12} color={theme.textMuted} />
                  <Text
                    style={{ color: theme.textMuted }}
                    className="text-[11px] font-bold"
                  >
                    إعادة التحديد
                  </Text>
                </Pressable>
              ) : (
                <Text
                  style={{ color: theme.sage }}
                  className="text-[11px] font-bold"
                >
                  اضغط «الدليل» أو «لماذا؟» للتفاصيل
                </Text>
              )}
            </View>

            <View
              style={{ backgroundColor: theme.border }}
              className="w-full h-2 rounded-full overflow-hidden"
            >
              <View
                style={{
                  backgroundColor: theme.sage,
                  width: `${Math.round(progressRatio * 100)}%`,
                }}
                className="h-full rounded-full"
              />
            </View>
          </View>
        </View>

        {activeTab === 'qiyam' ? (
          <View
            style={{ backgroundColor: theme.surface, borderColor: theme.border }}
            className="rounded-3xl border p-4 mb-4"
          >
            <Text
              style={{ color: theme.textPrimary }}
              className="text-sm font-black text-right mb-2.5"
            >
              الفرق الشرعي بين القيام والتهجد والتراويح
            </Text>

            <View className="gap-2">
              {QIYAM_TERMS.map((term) => (
                <View
                  key={term.id}
                  style={{
                    backgroundColor: theme.surfaceElevated,
                    borderColor: theme.border,
                  }}
                  className="rounded-2xl border p-3"
                >
                  <Text
                    style={{ color: theme.sage }}
                    className="text-xs font-black text-right mb-0.5"
                  >
                    {term.termAr}
                  </Text>
                  <Text
                    style={{ color: theme.textPrimary }}
                    className="text-xs text-right leading-5"
                  >
                    {term.meaningAr}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        <View>
          {currentTabSteps.map((step) => (
            <SalahStepCard
              key={step.id}
              item={step}
              isCompleted={Boolean(completedSteps[step.id])}
              onToggleComplete={handleToggleStepComplete}
              onOpenModal={handleOpenModal}
              theme={theme}
            />
          ))}
        </View>

        {activeTab === 'salah' ? (
          <View
            style={{ backgroundColor: theme.surface, borderColor: theme.border }}
            className="rounded-3xl border overflow-hidden mt-1 mb-4"
          >
            <View
              style={{
                backgroundColor: theme.sageSoftBg,
                borderBottomColor: theme.border,
              }}
              className="px-4 py-3 border-b"
            >
              <Text
                style={{ color: theme.textPrimary }}
                className="text-sm font-black text-right"
              >
                ملخص مواضع رفع اليدين وهيئات الجلوس في الصلاة
              </Text>
            </View>

            <View
              style={{
                backgroundColor: theme.surfaceElevated,
                borderBottomColor: theme.border,
              }}
              className="flex-row px-3 py-2.5 border-b gap-2"
            >
              <Text
                style={{ color: theme.textPrimary, flex: 1.05 }}
                className="text-[11px] font-black text-right"
              >
                الجلسة أو الموضع
              </Text>
              <Text
                style={{ color: theme.textPrimary, flex: 1.35 }}
                className="text-[11px] font-black text-right"
              >
                الهيئة المسنونة
              </Text>
              <Text
                style={{ color: theme.textPrimary, flex: 0.9 }}
                className="text-[11px] font-black text-right"
              >
                الدليل / المرجعية
              </Text>
            </View>

            {POSTURE_SUMMARY_TABLE.map((row, idx) => (
              <View
                key={row.id}
                style={{
                  borderBottomColor: theme.border,
                  borderBottomWidth:
                    idx < POSTURE_SUMMARY_TABLE.length - 1 ? 1 : 0,
                }}
                className="flex-row px-3 py-3 gap-2"
              >
                <Text
                  style={{ color: theme.sage, flex: 1.05 }}
                  className="text-[11px] font-bold text-right leading-5"
                >
                  {row.positionOrSittingAr}
                </Text>
                <Text
                  style={{ color: theme.textPrimary, flex: 1.35 }}
                  className="text-[11px] text-right leading-5"
                >
                  {row.sunnahFormAr}
                </Text>
                <Text
                  style={{ color: theme.textSecondary, flex: 0.9 }}
                  className="text-[11px] text-right leading-5"
                >
                  {row.referenceAr}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        {activeTab === 'sujud_sahw' ? (
          <View
            style={{ backgroundColor: theme.surface, borderColor: theme.border }}
            className="rounded-3xl border overflow-hidden mt-1 mb-4"
          >
            <View
              style={{
                backgroundColor: theme.goldSoftBg,
                borderBottomColor: theme.border,
              }}
              className="px-4 py-3 border-b"
            >
              <Text
                style={{ color: theme.textPrimary }}
                className="text-sm font-black text-right"
              >
                جدول حالات سجود السهو (قبل السلام وبعده)
              </Text>
            </View>

            {SAHW_CASES_TABLE.map((row, idx) => (
              <View
                key={row.id}
                style={{
                  borderBottomColor: theme.border,
                  borderBottomWidth: idx < SAHW_CASES_TABLE.length - 1 ? 1 : 0,
                }}
                className="p-4"
              >
                <View className="flex-row items-start justify-between gap-2 mb-1.5">
                  <View
                    style={{
                      backgroundColor: row.isBeforeSalam
                        ? theme.sageSoftBg
                        : theme.goldSoftBg,
                    }}
                    className="rounded-full px-2.5 py-1"
                  >
                    <Text
                      style={{
                        color: row.isBeforeSalam ? theme.sage : theme.gold,
                      }}
                      className="text-[10px] font-black"
                    >
                      {row.isBeforeSalam ? 'قبل السلام' : 'بعد السلام'}
                    </Text>
                  </View>

                  <Text
                    style={{ color: theme.textPrimary }}
                    className="flex-1 text-xs font-black text-right leading-5"
                  >
                    {row.caseAr}
                  </Text>
                </View>

                <Text
                  style={{ color: theme.textPrimary }}
                  className="text-xs text-right leading-5 mb-1"
                >
                  الإجراء العملي: {row.actionAr}
                </Text>
                <Text
                  style={{ color: theme.sage }}
                  className="text-[11px] font-bold text-right leading-5 mb-1"
                >
                  الموضع الأفضل: {row.bestPlaceAr}
                </Text>
                <Text
                  style={{ color: theme.textMuted }}
                  className="text-[10px] text-right"
                >
                  المرجعية: {row.referenceAr}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        <SectionLinksStrip
          titleAr="أقسام مرتبطة بالصلاة والذكر"
          links={[
            {
              labelAr: 'الأذكار والأدعية',
              pathname: '/duas',
              params: { tab: 'duas' },
              tone: 'sage',
            },
            { labelAr: 'التسبيح بالأنامل', pathname: '/tasbih', tone: 'sky' },
            { labelAr: 'المصحف الشريف', pathname: '/quran', tone: 'gold' },
            {
              labelAr: 'غض البصر وحفظ الجوارح',
              pathname: '/gaze',
              tone: 'sage',
            },
          ]}
        />
      </ScrollView>

      <Modal
        transparent
        animationType="fade"
        visible={modalState !== null}
        onRequestClose={() => setModalState(null)}
      >
        <View className="flex-1 justify-center items-center px-5">
          <Pressable
            onPress={() => setModalState(null)}
            style={{
              position: 'absolute',
              top: 0,
              right: 0,
              bottom: 0,
              left: 0,
              backgroundColor: 'rgba(0, 0, 0, 0.55)',
            }}
          />

          {modalState ? (
            <View
              style={{
                backgroundColor: theme.surface,
                borderColor: theme.border,
                maxHeight: '80%',
                width: '100%',
                maxWidth: 440,
              }}
              className="rounded-3xl border p-5"
            >
              <View className="flex-row items-center justify-between mb-3">
                <Pressable
                  onPress={() => setModalState(null)}
                  style={{ backgroundColor: theme.surfaceElevated }}
                  className="w-8 h-8 rounded-full items-center justify-center"
                >
                  <X size={16} color={theme.textPrimary} />
                </Pressable>

                <View className="flex-row items-center gap-2 flex-1 justify-end">
                  <Text
                    style={{
                      color:
                        modalState.kind === 'evidence'
                          ? theme.gold
                          : theme.sage,
                    }}
                    className="text-sm font-black text-right"
                  >
                    {modalState.kind === 'evidence'
                      ? 'الدليل الشرعي ومصدره'
                      : 'لماذا شُرعت؟ (الحكمة والفائدة)'}
                  </Text>
                  <View
                    style={{
                      backgroundColor:
                        modalState.kind === 'evidence'
                          ? theme.goldSoftBg
                          : theme.sageSoftBg,
                    }}
                    className="w-9 h-9 rounded-xl items-center justify-center"
                  >
                    {modalState.kind === 'evidence' ? (
                      <BookOpen size={18} color={theme.gold} />
                    ) : (
                      <HelpCircle size={18} color={theme.sage} />
                    )}
                  </View>
                </View>
              </View>

              <View
                style={{
                  backgroundColor: theme.surfaceElevated,
                  borderColor: theme.border,
                }}
                className="rounded-2xl border px-3 py-2 mb-3"
              >
                <Text
                  style={{ color: theme.textPrimary }}
                  className="text-xs font-bold text-right"
                >
                  الخطوة {modalState.step.stepNumber}: {modalState.step.titleAr}
                </Text>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} className="mb-4">
                {modalState.kind === 'evidence' ? (
                  <View className="gap-3">
                    <Text
                      style={{ color: theme.textPrimary }}
                      className="text-xs text-right leading-6"
                    >
                      {modalState.step.evidenceAr}
                    </Text>

                    <View
                      style={{
                        backgroundColor: theme.goldSoftBg,
                        borderColor: theme.border,
                      }}
                      className="rounded-2xl border p-3"
                    >
                      <Text
                        style={{ color: theme.gold }}
                        className="text-[11px] font-black text-right mb-1"
                      >
                        المصدر والمرجعية:
                      </Text>
                      <Text
                        style={{ color: theme.textPrimary }}
                        className="text-xs font-semibold text-right leading-5"
                      >
                        {modalState.step.sourceAr}
                      </Text>
                    </View>
                  </View>
                ) : (
                  <View
                    style={{
                      backgroundColor: theme.sageSoftBg,
                      borderColor: theme.border,
                    }}
                    className="rounded-2xl border p-3.5"
                  >
                    <Text
                      style={{ color: theme.textPrimary }}
                      className="text-xs text-right leading-6"
                    >
                      {modalState.step.wisdomAr}
                    </Text>
                  </View>
                )}
              </ScrollView>

              <View className="flex-row items-center gap-2">
                <Pressable
                  onPress={() =>
                    setModalState({
                      step: modalState.step,
                      kind:
                        modalState.kind === 'evidence' ? 'wisdom' : 'evidence',
                    })
                  }
                  style={{
                    backgroundColor: theme.surfaceElevated,
                    borderColor: theme.border,
                  }}
                  className="flex-1 rounded-2xl border py-3 px-3 items-center justify-center active:opacity-80"
                >
                  <Text
                    style={{ color: theme.textPrimary }}
                    className="text-xs font-bold"
                  >
                    {modalState.kind === 'evidence'
                      ? 'اعرض «لماذا؟»'
                      : 'اعرض «الدليل»'}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setModalState(null)}
                  style={{ backgroundColor: theme.sage }}
                  className="flex-1 rounded-2xl py-3 px-3 items-center justify-center active:opacity-85"
                >
                  <Text className="text-white text-xs font-bold">
                    حسناً، إغلاق
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : null}
        </View>
      </Modal>

      <Modal
        transparent
        animationType="fade"
        visible={isResetModalVisible}
        onRequestClose={() => setIsResetModalVisible(false)}
      >
        <View className="flex-1 justify-center items-center px-5">
          <Pressable
            onPress={() => setIsResetModalVisible(false)}
            style={{
              position: 'absolute',
              top: 0,
              right: 0,
              bottom: 0,
              left: 0,
              backgroundColor: 'rgba(0, 0, 0, 0.55)',
            }}
          />

          <View
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.border,
              width: '100%',
              maxWidth: 400,
            }}
            className="rounded-3xl border p-5"
          >
            <View className="flex-row items-center justify-between mb-3">
              <Pressable
                onPress={() => setIsResetModalVisible(false)}
                style={{ backgroundColor: theme.surfaceElevated }}
                className="w-8 h-8 rounded-full items-center justify-center"
              >
                <X size={16} color={theme.textPrimary} />
              </Pressable>

              <View className="flex-row items-center gap-2 flex-1 justify-end">
                <Text
                  style={{ color: theme.gold }}
                  className="text-sm font-black text-right"
                >
                  إعادة ضبط التقدم
                </Text>
                <View
                  style={{ backgroundColor: theme.goldSoftBg }}
                  className="w-9 h-9 rounded-xl items-center justify-center"
                >
                  <RotateCcw size={18} color={theme.gold} />
                </View>
              </View>
            </View>

            <View
              style={{
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.border,
              }}
              className="rounded-2xl border p-3.5 mb-4"
            >
              <Text
                style={{ color: theme.textPrimary }}
                className="text-xs font-bold text-right leading-6 mb-1"
              >
                هل تريد مسح جميع الخطوات المنجزة والبدء من جديد؟
              </Text>
              <Text
                style={{ color: theme.textSecondary }}
                className="text-xs text-right leading-5"
              >
                سيتم مسح التقدّم المحفوظ ({totalCompletedCount} من{' '}
                {TOTAL_STEPS_COUNT} خطوات) في جميع الأقسام.
              </Text>
            </View>

            <View className="flex-row items-center gap-2">
              <Pressable
                onPress={() => setIsResetModalVisible(false)}
                style={{
                  backgroundColor: theme.surfaceElevated,
                  borderColor: theme.border,
                }}
                className="flex-1 rounded-2xl border py-3 px-3 items-center justify-center active:opacity-80"
              >
                <Text
                  style={{ color: theme.textPrimary }}
                  className="text-xs font-bold"
                >
                  إلغاء
                </Text>
              </Pressable>

              <Pressable
                onPress={() => void handleConfirmResetAll()}
                style={{
                  backgroundColor: theme.goldSoftBg,
                  borderColor: theme.gold,
                }}
                className="flex-1 rounded-2xl border py-3 px-3 items-center justify-center active:opacity-85"
              >
                <Text
                  style={{ color: theme.gold }}
                  className="text-xs font-black"
                >
                  نعم، ابدأ من جديد
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}