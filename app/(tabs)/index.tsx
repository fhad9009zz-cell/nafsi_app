import { useFocusEffect, useRouter } from 'expo-router';
import { BookOpen, ChevronLeft, Clock, CloudRain, MapPin, Sparkles, X } from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, AppState, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { CitySelectorModal } from '@/components/nafsi/CitySelectorModal';
import { EvidenceModal, type EvidencePayload } from '@/components/nafsi/EvidenceModal';
import { NafsiLiquidStageUI, type LivePopupSpec } from '@/components/nafsi/NafsiLiquidStageUI';
import { NafsiMasterHubModal } from '@/components/nafsi/NafsiMasterHubModal';
import { LiveAdhkarReaderModal, ProactiveWirdModal } from '@/components/nafsi/NafsiPopupsAndHub';
import { QuickWirdPickerModal } from '@/components/nafsi/QuickWirdPickerModal';
import { TravelStatusBanner } from '@/components/nafsi/TravelStatusBanner';
import { CONTEXTUAL_DAILY_ADHKAR, PROPHETIC_12_STATIONS } from '@/components/nafsi/propheticDayData';
import { readPrayerUiSnapshotSync, saveDismissedWindowSync, savePrayerLogSync, savePromptAnswerSync } from '@/lib/prayerPromptDb';
import { evaluatePropheticStations, stationIdToPrayerKey } from '@/components/nafsi/propheticDayEval';
import { useNafsiWeather } from '@/components/nafsi/useNafsiWeather';
import { NafsiSerenityStage, type SceneInteractionTarget } from '@/components/stage/NafsiSerenityStage';
import { useNafsiTheme } from '@/constants/theme';
import { buildEncyclopediaSeedBundle } from '@/data/adhkarDaily';
import { getCityPresetById } from '@/data/cities';
import { getOrCreateDeviceId } from '@/lib/device';
import { evaluateProactiveContext } from '@/lib/proactiveEngine';
import { useUmmahPulse } from '@/lib/ummahPulse';
import { formatGregorianDateKey, formatTimeAr, getTaskCompletionPraiseAr } from '@/lib/propheticTimeEngine';
import { completeTodayWirdManuallyAsync, getWirdDailySummaryAsync, type WirdDailySummary } from '@/lib/quranPlannerDb';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useEncyclopediaStore } from '@/store/useEncyclopediaStore';
import { useFastingStore } from '@/store/useFastingStore';
import { computeEnvironmentEvolution, useNafsiStore } from '@/store/useNafsiStore';
import { computePendingQadaPrayers, FIVE_PRAYER_KEYS, PRAYER_LABELS_AR, shiftPrayerDateKey, usePrayerStreakStore, type DailyPrayerKey, type PendingQadaEntry } from '@/store/usePrayerStreakStore';
import { useQuranAudioStore } from '@/store/useQuranAudioStore';
import type { DhikrPeriod } from '@/types/adhkar';
import type { PropheticWindowId } from '@/types/phase2';

const EMPTY_IDS: PropheticWindowId[] = [];

type TimeSunnahItem = {
  id: string;
  titleAr: string;
  badgeAr: string;
  timeWindowAr: string;
  evidenceAr: string;
  sourceAr: string;
  whyAr: string;
  howTodayAr: string;
};

const TIME_SUNNAH_CATALOG: Record<string, TimeSunnahItem> = {
  fajr_sunnah: {
    id: 'fajr_sunnah',
    titleAr: 'سنة الفجر القبلية (الراتبة)',
    badgeAr: 'آكد الرواتب',
    timeWindowAr: 'من طلوع الفجر الصادق إلى صلاة الفريضة (في الحضر والسفر)',
    evidenceAr:
      'عَنِ ابْنِ عُمَرَ رَضِيَ اللَّهُ عَنْهُمَا أَنَّ النَّبِيَّ ﷺ كَانَ يُصَلِّي فِي الْيَوْمِ وَاللَّيْلَةِ عَشْرَ رَكَعَاتٍ يُوَاظِبُ عَلَيْهَا، مِنْهَا: «ثِنْتَيْنِ قَبْلَ صَلَاةِ الصُّبْحِ» (متفق عليه)، وثبت أنَّه ﷺ كانَ «يَقْرَأُ فِيهِمَا بِـ ﴿قُلْ يَا أَيُّهَا الْكَافِرُونَ﴾ فِي الأُولَى، وَ﴿قُلْ هُوَ اللَّهُ أَحَدٌ﴾ فِي الثَّانِيَةِ» مع الفاتحة.',
    sourceAr: 'متفق عليه (البخاري ومسلم)',
    whyAr:
      'لأنها آكد السنن الرواتب، وبسبب عظمها حافظ عليها النبي ﷺ حتى في السفر حين ترك غيرها من الرواتب، وفي قراءة الإخلاص والكافرون فيها استفتاح للنهار بتحقيق التوحيد والبراءة من الشرك.',
    howTodayAr:
      'أول ما يأذن الفجر، قم صلِّ ركعتين خفيفتين بالبيت قبل ما تطلع للمسجد، واقرأ في الأولى بعد الفاتحة «الكافرون» وفي الثانية «الإخلاص». ولو تأخرت ورحت للمسجد على طول، صلِّها فيه وتغنيك عن تحية المسجد، ولا تتركها حتى لو كنت مسافر.',
  },
  fajr_lie_right: {
    id: 'fajr_lie_right',
    titleAr: 'الاضطجاع على الشق الأيمن بعد ركعتي الفجر',
    badgeAr: 'سنة مهجورة',
    timeWindowAr: 'بعد الفراغ من ركعتي الفجر في البيت فقط حتى القيام للفريضة',
    evidenceAr:
      'عَنْ عَائِشَةَ رَضِيَ اللَّهُ عَنْهَا قَالَتْ: «كَانَ النَّبِيُّ ﷺ إِذَا صَلَّى رَكْعَتَيِ الْفَجْرِ، اضْطَجَعَ عَلَى شِقِّهِ الْأَيْمَنِ» (رواه البخاري)، وعَنْ أَبِي هُرَيْرَةَ رَضِيَ اللَّهُ عَنْهُ قَالَ: قَالَ رَسُولُ اللَّهِ ﷺ: «إِذَا صَلَّى أَحَدُكُمْ رَكْعَتَيِ الْفَجْرِ فَلْيَضْطَجِعْ عَلَى يَمِينِهِ» (رواه أبو داود والترمذي بأسانيد صحيحة).',
    sourceAr: 'صحيح البخاري • أبو داود والترمذي (صحيح)',
    whyAr:
      'هي سنة مستحبة وليست واجبة، وتُشرع عامةً لمن تهجّد بالليل ومن لم يتهجّد، بخلاف من قصرها على المتهجد للراحة فقط؛ كما قرر الشيخ ابن باز رحمه الله أن فعلها في البيت فقط ولا أصل لفعلها في المسجد.',
    howTodayAr:
      'إذا صليت سنة الفجر في بيتك وباقي وقت على الإقامة، تمدّد على جنبك اليمين دقايق بسيطة ترتاح قبل تروح للمسجد (مو شرط تكون قايم الليل)، وإذا كنت بالمسجد فلا تسويها لأن السنة مكانها البيت بس.',
  },
  morning_juwayriyah: {
    id: 'morning_juwayriyah',
    titleAr: 'أذكار الصباح وذكر جويرية المهجور',
    badgeAr: 'سنة مهجورة',
    timeWindowAr: 'من طلوع الفجر، وأفضلها قبل الشروق، وتمتد إلى الضحى أو الزوال',
    evidenceAr:
      'قوله تعالى: ﴿وَسَبِّحْ بِحَمْدِ رَبِّكَ قَبْلَ طُلُوعِ الشَّمْسِ وَقَبْلَ الْغُرُوبِ﴾ [ق: 39]. وعَنْ جُوَيْرِيَةَ بِنْتِ الْحَارِثِ رَضِيَ اللَّهُ عَنْهَا أَنَّ النَّبِيَّ ﷺ قَالَ لَهَا: «لَقَدْ قُلْتُ بَعْدَكِ أَرْبَعَ كَلِمَاتٍ، ثَلَاثَ مَرَّاتٍ، لَوْ وُزِنَتْ بِمَا قُلْتِ مُنْذُ الْيَوْمِ لَوَزَنَتْهُنَّ: سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، عَدَدَ خَلْقِهِ، وَرِضَا نَفْسِهِ، وَزِنَةَ عَرْشِهِ، وَمِدَادَ كَلِمَاتِهِ». وثبت أيضاً صيغة: «سُبْحَانَ اللَّهِ عَدَدَ خَلْقِهِ، سُبْحَانَ اللَّهِ رِضَا نَفْسِهِ، سُبْحَانَ اللَّهِ زِنَةَ عَرْشِهِ، سُبْحَانَ اللَّهِ مِدَادَ كَلِمَاتِهِ».',
    sourceAr: 'صحيح مسلم (2726) • صححه الألباني في صحيح الجامع (5139)',
    whyAr:
      'أذكار الصباح تفتتح النهار بذكر الله وحفظه (كالمعوذات ثلاثاً و«بسم الله الذي لا يضر مع اسمه شيء...» ثلاثاً و«رضيت بالله رباً...»). وأما ذكر جويرية فيجمع بين تنزيه الله وحمده بأعظم معاني الكثرة والعظم والدوام، مما يجعله في الأجر يساوي أو يرجح على أذكار طويلة تُقال من الفجر إلى الضحى.',
    howTodayAr:
      'بعد صلاة الفجر (أو وأنت رايح لدوامك لو انشغلت)، حافظ على أذكار الصباح، ولا يفوتك ذكر جويرية: قل «سبحان الله وبحمده عدد خلقه، ورضا نفسه، وزنة عرشه، ومداد كلماته» ثلاث مرات متتابعة (وذكر ابن عثيمين أن تكرار كل وحدة ثلاثاً مجموعها 12 مرة حسن أيضاً)، وكلماتها سهلة وأجرها ثقيل بالميزان.',
  },
  duha_prayer: {
    id: 'duha_prayer',
    titleAr: 'صلاة الضحى (صلاة الإشراق والأوابين)',
    badgeAr: 'سنة مؤكدة',
    timeWindowAr: 'من ارتفاع الشمس قيد رمح (بعد الشروق بربع ساعة) إلى قبيل الزوال',
    evidenceAr:
      'قَالَ رَسُولُ اللَّهِ ﷺ: «صَلَاةُ الأَوَّابِينَ حِينَ تَرْمَضُ الفِصَالُ» (رواه مسلم)، والفصال: أولاد الإبل، ومعنى «ترمض»: تشتد عليها الرمضاء وحرارة الشمس. وعَنْ أَبِي هُرَيْرَةَ رَضِيَ اللَّهُ عَنْهُ قَالَ: «أَوْصَانِي رَسُولُ اللَّهِ ﷺ بِثَلَاثٍ: صِيَامِ ثَلَاثَةِ أَيَّامٍ مِنْ كُلِّ شَهْرٍ، وَرَكْعَتَيِ الضُّحَى، وَأَنْ أُوتِرَ قَبْلَ النَّوْمِ» (متفق عليه).',
    sourceAr: 'صحيح مسلم • متفق عليه',
    whyAr:
      'هي سنة مؤكدة أوصى بها النبي ﷺ أصحابه؛ أقلها ركعتان، وإن صلى أربعاً أو ستاً أو ثمانياً (كما فعل النبي ﷺ يوم الفتح) أو أكثر فلا بأس، يسلم من كل اثنتين. وهي شعار الأوابين (الراجعين إلى الله) في وقت انشغال الناس بأعمالهم.',
    howTodayAr:
      'من بعد الشروق بربع ساعة لين قبيل الظهر كلّه وقت ضحى. إذا قدرت تصلي ركعتين (أو أربع أو ثمان تسلم من كل ثنتين) بنص الصبح وقت ما تحتر الشمس (مثلاً الساعة 10 أو 10 ونص وقت استراحة الدوام) فهذا أفضل وقتها، وأقل القليل لا تفرّط في ركعتين خفيفات يومياً.',
  },
  dhuhr_rawatib: {
    id: 'dhuhr_rawatib',
    titleAr: 'السنن الرواتب للظهر (القبلية والبعدية)',
    badgeAr: 'الرواتب المؤكدة',
    timeWindowAr: 'أربع ركعات قبل الظهر (بتسليمتين) وركعتان بعده',
    evidenceAr:
      'ثبت عن النبي ﷺ أنه كان يحافظ في الحضر على اثنتي عشرة ركعة راتبة: «أَرْبَعٍ قَبْلَ صَلَاةِ الظُّهْرِ بَعْدَ الزَّوَالِ يُسَلِّمُ مِنْ كُلِّ ثِنْتَيْنِ، وَثِنْتَيْنِ بَعْدَ الظُّهْرِ...»، وثبت في الصحيحين من حديث ابن عمر المحافظة على عشر ركعات (اثنتين قبلها واثنتين بعدها).',
    sourceAr: 'السنن الثابتة والصحيحان',
    whyAr:
      'النوافل والرواتب تجبر نقص الفرائض وتكمّلها يوم القيامة، والمحافظة عليها في الحضر من أعظم أسباب الأجر والبركة، وأما في السفر فالأفضل تركها عدا سنة الفجر.',
    howTodayAr:
      'إذا أذن الظهر، صلِّ أربع ركعات قبل الفريضة (ثنتين وتسلم، وثنتين وتسلم)، وإذا صليت الظهر مع الجماعة وخلّصت أذكارك، صلِّ ركعتين بعدية. ولو جيت والمسجد مقيم، ادخل معهم على طول، وبعد ما تسلّم وتقول أذكارك، اقضِ الأربع القبلية ثم صلِّ الركعتين البعدية.',
  },
  asr_four_before: {
    id: 'asr_four_before',
    titleAr: 'أربع ركعات قبل العصر',
    badgeAr: 'سنة مهجورة',
    timeWindowAr: 'من دخول وقت العصر (بعد الأذان) إلى إقامة الفريضة',
    evidenceAr:
      'قَالَ رَسُولُ اللَّهِ ﷺ: «رَحِمَ اللَّهُ امْرَأً صَلَّى قَبْلَ الْعَصْرِ أَرْبَعًا» (رواه أبو داود والترمذي وأحمد بسند جيد).',
    sourceAr: 'أبو داود والترمذي وأحمد بسند جيد',
    whyAr:
      'هي سنة مستحبة وليست من الرواتب المؤكدة (أي لم يكن النبي ﷺ يواظب عليها مواظبة الرواتب)، لكنها تحمل دعوة نبوية عظيمة بالرحمة لمن أداها قبل الفريضة.',
    howTodayAr:
      'بين أذان العصر والإقامة وقت قصير وغالباً يروح بالجوال أو السوالف؛ اغتنمه ولو مرّات في الأسبوع وصلِّ أربع ركعات (ثنتين وتسلم، وثنتين وتسلم) عشان تدخل في دعوة النبي ﷺ بالرحمة.',
  },
  evening_adhkar: {
    id: 'evening_adhkar',
    titleAr: 'أذكار المساء',
    badgeAr: 'حصن المساء',
    timeWindowAr: 'بعد صلاة العصر إلى غروب الشمس، وتمتد إلى بعد المغرب أو نصف الليل',
    evidenceAr:
      'قوله تعالى: ﴿فَسُبْحَانَ اللَّهِ حِينَ تُمْسُونَ وَحِينَ تُصْبِحُونَ﴾ [الروم: 17]. وعَنْ عُثْمَانَ بْنِ عَفَّانَ رَضِيَ اللَّهُ عَنْهُ قَالَ: قَالَ رَسُولُ اللَّهِ ﷺ: «مَا مِنْ عَبْدٍ يَقُولُ فِي صَبَاحِ كُلِّ يَوْمٍ وَمَسَاءِ كُلِّ لَيْلَةٍ: بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ، ثَلَاثَ مَرَّاتٍ، فَيَضُرُّهُ شَيْءٌ»، وفيه أيضاً: «مَنْ قَالَ حِينَ يُمْسِي وَإِذَا أَصْبَحَ: رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ ﷺ نَبِيًّا، كَانَ حَقًّا عَلَى اللَّهِ أَنْ يُرْضِيَهُ». (تنبيه: ضعّف الشيخ ابن باز حديث تكرار «حسبي الله لا إله إلا هو» سبع مرات).',
    sourceAr: 'الترمذي (حسن صحيح) • فتاوى ابن باز وابن عثيمين',
    whyAr:
      'لتكون حصناً للمسلم في ختام نهاره وبداية ليله، تحفظه من الأذى والضرر وتثبّته على الرضا بالله ورسوله ودينه.',
    howTodayAr:
      'بعد صلاة العصر وقبل غروب الشمس (ولو نسيتها أو انشغلت عادي تقولها بعد المغرب)، مرّ على أذكار المساء ومعها المعوذات ثلاث مرات وآية الكرسي وآخر آيتين من البقرة أول الليل، عشان يختم الله نهارك بخير ويحفظك بليلِك.',
  },
  maghrib_isha_rawatib: {
    id: 'maghrib_isha_rawatib',
    titleAr: 'السنن الرواتب البعدية للمغرب والعشاء',
    badgeAr: 'الرواتب المؤكدة',
    timeWindowAr: 'ركعتان بعد المغرب، وركعتان بعد العشاء في الحضر',
    evidenceAr:
      'ثبت في الصحيحين من حديث ابن عمر رضي الله عنهما في الرواتب العشر والروايات الثابتة في الاثنتي عشرة ركعة: «وَثِنْتَيْنِ بَعْدَ الْمَغْرِبِ، وَثِنْتَيْنِ بَعْدَ الْعِشَاءِ»، ويُستحب في الركعة الثانية من سنة المغرب قراءة سورة الإخلاص.',
    sourceAr: 'متفق عليه (الصحيحان)',
    whyAr:
      'من السنن المؤكدة في الحضر التي يكمل بها المسلم عقد الرواتب اليومية (12 ركعة)، وفيها جبر لنقص الفرائض وتحصيل للأجر المستمر، وتُترك في السفر تأسياً بالنبي ﷺ.',
    howTodayAr:
      'لا تستعجل وتطلع بعد سلام الإمام في المغرب والعشاء؛ خلّص أذكارك وصلِّ الركعتين البعدية (وفي البيت أفضل)، واقرأ في الركعة الثانية من سنة المغرب «قل هو الله أحد».',
  },
  witr_prayer: {
    id: 'witr_prayer',
    titleAr: 'صلاة الوتر',
    badgeAr: 'آكد النوافل',
    timeWindowAr: 'من بعد صلاة العشاء وسنتها البعدية إلى طلوع الفجر الصادق',
    evidenceAr:
      'قَالَ النَّبِيُّ ﷺ: «إِنَّ اللَّهَ زَادَكُمْ صَلَاةً، وَهِيَ الْوِتْرُ، فَصَلُّوهَا بَيْنَ صَلَاةِ الْعِشَاءِ إِلَى صَلَاةِ الْفَجْرِ» (نقله الألباني)، وحديث أبي هريرة رضي الله عنه: «وَأَنْ أُوتِرَ قَبْلَ النَّوْمِ» (متفق عليه).',
    sourceAr: 'مسند أحمد / الألباني • متفق عليه',
    whyAr:
      'هي آكد النوافل في الحضر والسفر على السواء (لا تُترك في السفر بخلاف الرواتب الأخرى)، وتختم بها صلاة الليل لتكون وتراً (عدداً فردياً)، وتُقضى ضحىً شفعاً إذا فاتت.',
    howTodayAr:
      'لو خايف تنام وما تقوم قبل الفجر، لا تنام إلا وأنت موتر ولو بركعة وحدة أو ثلاث ركعات بعد العشاء. ولو ربي يسّر لك وقمت آخر الليل، صلِّ مثنى مثنى قد ما تقدر ولا تعيد الوتر لأن وترك الأول يكفيك.',
  },
  last_third_qiyam: {
    id: 'last_third_qiyam',
    titleAr: 'قيام الثلث الأخير من الليل والاستغفار والدعاء فيه',
    badgeAr: 'ساعة الإجابة الذهبية',
    timeWindowAr: 'القسم الثالث الأخير من الليل (من غروب الشمس إلى الفجر ÷ 3) حتى الفجر',
    evidenceAr:
      'قَالَ رَسُولُ اللَّهِ ﷺ: «يَنْزِلُ رَبُّنَا إِلَى سَمَاءِ الدُّنْيَا كُلَّ لَيْلَةٍ حِينَ يَبْقَى ثُلُثُ اللَّيْلِ الآخِرُ فَيَقُولُ: مَنْ يَدْعُونِي فَأَسْتَجِيبَ لَهُ؟ مَنْ يَسْأَلُنِي فَأُعْطِيَهُ؟ مَنْ يَسْتَغْفِرُنِي فَأَغْفِرَ لَهُ؟» (ثابت في السنة مع إثبات صفة النزول الإلهي بلا كيف ولا تمثيل، لقوله تعالى: ﴿لَيْسَ كَمِثْلِهِ شَيْءٌ وَهُوَ السَّمِيعُ الْبَصِيرُ﴾ [الشورى: 11]).',
    sourceAr: 'متفق عليه (البخاري ومسلم)',
    whyAr:
      'هذا هو أشرف أوقات الليل وأرجى أوقات الإجابة؛ حيث تتنزل الرحمة، وتُفتح أبواب السماء، ويُقبل الدعاء والسؤال والاستغفار، وفيه صلاة التهجد التي هي أفضل أنواع التطوع بالصلاة مطلقاً.',
    howTodayAr:
      'اضبط منبهك قبل الفجر بنص ساعة أو ربع ساعة، وتوضّ وصلِّ ركعتين أو أكثر واختمها بالوتر، وأكثر من الدعاء والاستغفار لأن هذا وقت الإجابة الذهبي.',
  },
  kahf_friday: {
    id: 'kahf_friday',
    titleAr: 'قراءة سورة الكهف يوم الجمعة',
    badgeAr: 'نور الجمعة',
    timeWindowAr: 'من غروب شمس الخميس (ليلة الجمعة) إلى غروب شمس يوم الجمعة',
    evidenceAr:
      'عَنْ أَبِي سَعِيدٍ الْخُدْرِيِّ رَضِيَ اللَّهُ عَنْهُ أَنَّ النَّبِيَّ ﷺ قَالَ: «إِنَّ مَنْ قَرَأَ سُورَةَ الْكَهْفِ يَوْمَ الْجُمُعَةِ أَضَاءَ لَهُ مِنَ النُّورِ مَا بَيْنَ الْجُمُعَتَيْنِ» (صححه الألباني في إرواء الغليل 3/93 برقم 626، وصحيح الجامع برقم 6470؛ ونبّه الشيخ ابن باز رحمه الله إلى أن المرفوع لا يخلو من ضعف لكن يشد بعضه بعضاً، فيما رجّح النسائي والبيهقي والذهبي وابن القيم وقفه على أبي سعيد بإسناد صحيح وله حكم المرفوع). وثبت في صحيح مسلم (809): «مَنْ حَفِظَ عَشْرَ آيَاتٍ مِنْ أَوَّلِ سُورَةِ الْكَهْفِ عُصِمَ مِنَ الدَّجَّالِ».',
    sourceAr: 'إرواء الغليل وصحيح الجامع • صحيح مسلم (809)',
    whyAr:
      'تضيء لصاحبها من النور ما بين الجمعتين، وتعصم من يحفظ عشر آيات من أولها من فتنة الدجال، وتتنزل لها السكينة؛ كما تعالج قصصها الأربع فتن الدين والمال والعلم والسلطة.',
    howTodayAr:
      'كل خميس بعد المغرب أو يوم الجمعة، اقرأ سورة الكهف كاملة ولو من جوالك. وإذا استثقلتها دفعة وحدة، تقدر تقسّمها على يومك للتيسير: جزء بعد الفجر، وجزء قبل الصلاة، وجزء بعد العصر، وجزء قبل المغرب.',
  },
  friday_dua_hour: {
    id: 'friday_dua_hour',
    titleAr: 'ساعة الاستجابة يوم الجمعة',
    badgeAr: 'فرصة الجمعة',
    timeWindowAr: 'بين جلوس الإمام وانقضاء الصلاة، وأرجاها آخر ساعة بعد العصر إلى الغروب',
    evidenceAr:
      'ثبت في صحيح مسلم من حديث أبي موسى أن ساعة الإجابة: «مَا بَيْنَ أَنْ يَجْلِسَ الْإِمَامُ إِلَى أَنْ تُقْضَى الصَّلَاةُ»، وجاء عنه ﷺ أنها بعد صلاة العصر إلى غروب الشمس.',
    sourceAr: 'صحيح مسلم • أبو داود والنسائي',
    whyAr:
      'ميزة عظيمة خصّ الله بها يوم الجمعة ليُجاب فيها الدعاء؛ وبيّن الشيخ ابن باز أن الجلوس بعد العصر على وضوء بانتظار صلاة المغرب والدعاء ليس بدعة بل صاحبه في حكم المصلي لأن منتظر الصلاة في صلاة.',
    howTodayAr:
      'يوم الجمعة، لا يفوتك الدعاء بين الخطبتين وقبل سلام الإمام، وإذا أذن العصر وصليت، خصص لك وقتاً قبل المغرب وأنت متوضّ وجالس تدعي ربك وتتحرى الإجابة لين يأذن المغرب.',
  },
  monday_thursday_fast: {
    id: 'monday_thursday_fast',
    titleAr: 'صيام يومي الإثنين والخميس',
    badgeAr: 'عبادة اليوم',
    timeWindowAr: 'من طلوع الفجر الصادق إلى غروب الشمس',
    evidenceAr:
      'عَنْ أَبِي قَتَادَةَ رَضِيَ اللَّهُ عَنْهُ أَنَّ النَّبِيَّ ﷺ سُئِلَ عَنْ صَوْمِ يَوْمِ الِاثْنَيْنِ فَقَالَ: «ذَلِكَ يَوْمٌ وُلِدْتُ فِيهِ، وَبُعِثْتُ فِيهِ، وَأُنْزِلَ عَلَيَّ فِيهِ» (رواه مسلم)، ولأنه يوم تُعرض فيه الأعمال على الله.',
    sourceAr: 'صحيح مسلم • الترمذي (حسن صحيح)',
    whyAr:
      'رجّح الشيخ ابن باز أن صيام الإثنين والخميس أكثر أجراً وأفضل من الاقتصار على الأيام البيض؛ لأنه يجمع بين كثرة الصيام وموافقة عرض الأعمال على الله وشكر نعمة بعثة النبي ﷺ.',
    howTodayAr:
      'حاول تجعل لك عادة أسبوعية تصوم الإثنين والخميس (أو واحد منها لو ما تقدر). تسحّر قبل الفجر وانوِ الصيام لله عشان تُرفع أعمالك وأنت صايم.',
  },
  white_days_fast: {
    id: 'white_days_fast',
    titleAr: 'صيام الأيام البيض (13 - 14 - 15)',
    badgeAr: 'وصية نبوية',
    timeWindowAr: 'اليوم 13 و14 و15 من كل شهر هجري (من الفجر إلى غروب الشمس)',
    evidenceAr:
      'عَنْ أَبِي ذَرٍّ رَضِيَ اللَّهُ عَنْهُ قَالَ: «أَمَرَنَا رَسُولُ اللَّهِ ﷺ أَنْ نَصُومَ مِنَ الشَّهْرِ ثَلَاثَةَ أَيَّامٍ: ثَلَاثَ عَشْرَةَ، وَأَرْبَعَ عَشْرَةَ، وَخَمْسَ عَشْرَةَ» (رواه النسائي والترمذي وصححه ابن حبان).',
    sourceAr: 'النسائي والترمذي وصححه ابن حبان',
    whyAr:
      'سُمّيت بيضاً لأن ليلها أبيض بالقمر ونهارها أبيض بالشمس، وهي وصية نبوية ثابتة لمن أراد أجر صيام الدهر عند مداومتها، مع إجزاء أي ثلاثة أيام من الشهر لمن شقّت عليه البيض.',
    howTodayAr:
      'فعّل تنبيه في جوالك على التقويم الهجري قبل 13 من كل شهر هجري، وصم 13 و14 و15، ولو فاتتك لأي ظرف تقدر تصوم أي ثلاثة أيام ثانية قبل ما يخلص الشهر.',
  },
  seasonal_fast: {
    id: 'seasonal_fast',
    titleAr: 'صيام الست من شوال وعاشوراء وعرفة',
    badgeAr: 'موسم فاضل',
    timeWindowAr: 'من طلوع الفجر الصادق إلى غروب الشمس في مواسمها المحددة',
    evidenceAr:
      'قَالَ رَسُولُ اللَّهِ ﷺ: «مَنْ صَامَ رَمَضَانَ، ثُمَّ أَتْبَعَهُ سِتًّا مِنْ شَوَّالٍ؛ كَانَ كَصِيَامِ الدَّهْرِ» (رواه مسلم). وسُئِلَ ﷺ عَنْ صَوْمِ يَوْمِ عَرَفَةَ فَقَالَ: «يُكَفِّرُ السَّنَةَ الْمَاضِيَةَ وَالْبَاقِيَةَ»، وَسُئِلَ عَنْ صَوْمِ يَوْمِ عَاشُورَاءَ فَقَالَ: «يُكَفِّرُ السَّنَةَ الْمَاضِيَةَ» (رواه مسلم).',
    sourceAr: 'صحيح مسلم',
    whyAr:
      'في الست من شوال إكمال لأجر صيام الدهر (مع ملاحظة أن قضاء رمضان يجوز أداؤه في عاشوراء أو عرفة أو البيض إذا نوى القضاء فيجزئه عن القضاء). وفي عاشوراء وعرفة تكفير للذنوب الصغائر بشرط اجتناب الكبائر.',
    howTodayAr:
      'كل سنة خلّ عندك ثلاث مواسم صيام ما تطوفك: أول ما يخلص العيد بشوال صم لك ستة أيام (ورا بعض أو متفرقة)، وفي المحرم صم عاشوراء (اليوم العاشر)، وفي ذي الحجة إذا ما كنت حاج صم يوم عرفة (اليوم التاسع)، والأجر فيها هائل وتكفير ذنوب سنتين في يوم واحد.',
  },
};

function formatLiveCountdown(targetMs: number, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  if (hrs > 0) return `${hrs}:${pad(mins)}:${pad(secs)}`;
  return `${pad(mins)}:${pad(secs)}`;
}

export default function NafsiHomeTab() {
  const router = useRouter();
  const theme = useNafsiTheme();
  const selectedCityId = useNafsiStore((s) => s.selectedCityId);
  const setSelectedCityId = useNafsiStore((s) => s.setSelectedCityId);
  const shareGoodCount = useNafsiStore((s) => s.shareGoodCount);
  const muhasabahCount = useNafsiStore((s) => s.muhasabahCount);
  const toggleWindowCompletion = useNafsiStore((s) => s.toggleWindowCompletion);
  const locationMode = useAppPrefsStore((s) => s.locationMode);
  const customLat = useAppPrefsStore((s) => s.customCoords?.latitude ?? null);
  const customLon = useAppPrefsStore((s) => s.customCoords?.longitude ?? null);
  const customLabel = useAppPrefsStore((s) => s.customCoords?.labelAr ?? '');
  const hijriDayOffset = useAppPrefsStore((s) => s.hijriDayOffset);
  const contributeUmmahPulse = useAppPrefsStore((s) => s.contributeUmmahPulse);
  const reduceMotion = useAppPrefsStore((s) => s.reduceMotion);
  const isExcuseMode = useFastingStore((s) => s.excuseModeActive);
  const isQuranPlaying = useQuranAudioStore((s) => s.isPlaying);
  const currentStreak = usePrayerStreakStore((s) => s.currentStreakDays);
  const logsByDate = usePrayerStreakStore((s) => s.logsByDate);
  const excuseDates = usePrayerStreakStore((s) => s.excuseDates);
  const trackingStartDateKey = usePrayerStreakStore((s) => s.trackingStartDateKey);
  const trackingStartAtMs = usePrayerStreakStore((s) => s.trackingStartAtMs);
  const preInstallSkippedPrayers = usePrayerStreakStore((s) => s.preInstallSkippedPrayers);
  const manualQadaQueue = usePrayerStreakStore((s) => s.manualQadaQueue);
  const ensureTrackingStarted = usePrayerStreakStore((s) => s.ensureTrackingStarted);
  const markPrayerLogged = usePrayerStreakStore((s) => s.markPrayerLogged);
  const markPrayerQadaCompleted = usePrayerStreakStore((s) => s.markPrayerQadaCompleted);
  const completeManualQadaItem = usePrayerStreakStore((s) => s.completeManualQadaItem);
  const answeredPromptsByDate = usePrayerStreakStore((s) => s.answeredPromptsByDate);
  const dismissPrayerPrompt = usePrayerStreakStore((s) => s.dismissPrayerPrompt);
  const [storesHydrated, setStoresHydrated] = useState(() => usePrayerStreakStore.persist.hasHydrated() && useNafsiStore.persist.hasHydrated());
  const [syncSnap, setSyncSnap] = useState(() => { const d = formatGregorianDateKey(new Date()); const [y, m, day] = d.split('-').map(Number); const yd = formatGregorianDateKey(new Date(y, m - 1, day - 1)); return readPrayerUiSnapshotSync(d, yd); });
  const dailyDhikrCounts = useEncyclopediaStore((s) => s.dailyDhikrCounts);

  const [tickMs, setTickMs] = useState(() => Date.now());
  const [liveNowMs, setLiveNowMs] = useState(() => Date.now());
  const [cityOpen, setCityOpen] = useState(false);
  const [adhkarOpen, setAdhkarOpen] = useState(false);
  const [wirdModalOpen, setWirdModalOpen] = useState(false);
  const [wirdPickerOpen, setWirdPickerOpen] = useState(false);
  const [hubModal, setHubModal] = useState<{ open: boolean; sec: 'hub' | 'streak' | 'ahwal' | 'emergency' }>({ open: false, sec: 'hub' });
  const [evidencePayload, setEvidencePayload] = useState<EvidencePayload | null>(null);
  const [selectedSunnahModal, setSelectedSunnahModal] = useState<{ item: TimeSunnahItem; focus: 'evidence' | 'how' } | null>(null);
  const [wirdSummary, setWirdSummary] = useState<WirdDailySummary | null>(null);
  const [whisper, setWhisper] = useState<string | null>(null);
  const [pulseDeviceId, setPulseDeviceId] = useState('');
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let active = true;
    void getOrCreateDeviceId().then((id) => {
      if (active) setPulseDeviceId(id);
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  const ummahPulse = useUmmahPulse(pulseDeviceId, contributeUmmahPulse && Boolean(pulseDeviceId));

  useEffect(() => {
    if (reduceMotion || !ummahPulse.isLiveConnected) {
      pulseAnim.setValue(1);
      return undefined;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 0.35, duration: 900, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 900, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [reduceMotion, ummahPulse.isLiveConnected, pulseAnim]);

  const proactive = useMemo(() => evaluateProactiveContext(new Date(tickMs)), [tickMs, selectedCityId, hijriDayOffset, isExcuseMode, locationMode, customLat, customLon]);
  const snapshot = proactive.daySnapshot;
  const dateKey = snapshot.gregorianDateKey;
  const completedWindows = useNafsiStore((s) => s.completedWindowsByDate[dateKey]) ?? EMPTY_IDS;
  const sunanRaw = useNafsiStore((s) => s.completedSunanByDate[dateKey]);
  const fajrDone = usePrayerStreakStore((s) => Boolean(s.logsByDate[dateKey]?.prayers?.fajr));
  const dhuhrDone = usePrayerStreakStore((s) => Boolean(s.logsByDate[dateKey]?.prayers?.dhuhr));
  const asrDone = usePrayerStreakStore((s) => Boolean(s.logsByDate[dateKey]?.prayers?.asr));
  const maghribDone = usePrayerStreakStore((s) => Boolean(s.logsByDate[dateKey]?.prayers?.maghrib));
  const ishaDone = usePrayerStreakStore((s) => Boolean(s.logsByDate[dateKey]?.prayers?.isha));
  const prayerDoneMap: Record<DailyPrayerKey, boolean> = useMemo(() => ({ fajr: fajrDone, dhuhr: dhuhrDone, asr: asrDone, maghrib: maghribDone, isha: ishaDone }), [fajrDone, dhuhrDone, asrDone, maghribDone, ishaDone]);

  const cityPreset = getCityPresetById(selectedCityId);
  const lat = locationMode === 'auto_once' && customLat !== null ? customLat : cityPreset.latitude;
  const lon = locationMode === 'auto_once' && customLon !== null ? customLon : cityPreset.longitude;
  const cityLabel = locationMode === 'auto_once' && customLabel ? customLabel : cityPreset.nameAr;
  const weather = useNafsiWeather(lat, lon);

  const refreshAll = useCallback(() => { const now = new Date(); setTickMs(now.getTime()); setLiveNowMs(now.getTime()); const d = formatGregorianDateKey(now); if (usePrayerStreakStore.persist.hasHydrated() && !usePrayerStreakStore.getState().trackingStartDateKey) { const ptNow = evaluateProactiveContext(now).daySnapshot.prayerTimes; usePrayerStreakStore.getState().ensureTrackingStarted(d, now.getTime(), { fajr: ptNow.sunrise.getTime(), dhuhr: ptNow.asr.getTime(), asr: ptNow.maghrib.getTime(), maghrib: ptNow.isha.getTime(), isha: ptNow.fajr.getTime() + 86_400_000 }); } setSyncSnap(readPrayerUiSnapshotSync(d, shiftPrayerDateKey(d, -1))); void getWirdDailySummaryAsync().then(setWirdSummary).catch(() => {}); }, []);
  useFocusEffect(useCallback(() => { refreshAll(); }, [refreshAll]));
  useEffect(() => {
    const syncCheck = () => { if (usePrayerStreakStore.persist.hasHydrated() && useNafsiStore.persist.hasHydrated()) setStoresHydrated(true); };
    syncCheck();
    const u1 = usePrayerStreakStore.persist.onFinishHydration(syncCheck);
    const u2 = useNafsiStore.persist.onFinishHydration(syncCheck);
    return () => { u1?.(); u2?.(); };
  }, []);
  useEffect(() => {
    const id = setInterval(() => setTickMs(Date.now()), 30_000);
    const liveId = setInterval(() => setLiveNowMs(Date.now()), 1000);
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') refreshAll(); });
    return () => { clearInterval(id); clearInterval(liveId); sub.remove(); };
  }, [refreshAll]);

  const completedIds = useMemo(() => completedWindows.map((w) => w.replace(/^st_/, '') as never), [completedWindows]);
  const evaluation = useMemo(() => evaluatePropheticStations({
    snapshot, completedStationIds: completedIds, wirdDoneToday: Boolean(wirdSummary?.isCompletedToday),
    rawatibCountToday: 0, prayersLogged: prayerDoneMap, isExcuseMode, now: new Date(tickMs),
    trackingStartDateKey: syncSnap.installMeta?.trackingStartDateKey ?? trackingStartDateKey,
    trackingStartAtMs: syncSnap.installMeta?.trackingStartAtMs ?? trackingStartAtMs,
  }), [snapshot, completedIds, wirdSummary?.isCompletedToday, prayerDoneMap, isExcuseMode, tickMs, syncSnap.installMeta, trackingStartDateKey, trackingStartAtMs]);

  const dayProgressRatio = useMemo(() => {
    const pt = snapshot.prayerTimes;
    if (!snapshot.isNightSleepTime) return Math.max(0.05, Math.min(0.95, (tickMs - pt.sunrise.getTime()) / Math.max(1, pt.maghrib.getTime() - pt.sunrise.getTime())));
    const s = tickMs < pt.fajr.getTime() ? pt.maghrib.getTime() - 86_400_000 : pt.maghrib.getTime();
    const e = tickMs < pt.fajr.getTime() ? pt.sunrise.getTime() : pt.sunrise.getTime() + 86_400_000;
    return Math.max(0.06, Math.min(0.94, (tickMs - s) / Math.max(1, e - s)));
  }, [snapshot, tickMs]);

  const evo = useMemo(() => computeEnvironmentEvolution({
    completedWindowsCount: evaluation.completedStations.length, completedSunanCount: sunanRaw?.length ?? 0, shareGoodCount, muhasabahCount,
  }), [evaluation.completedStations.length, sunanRaw?.length, shareGoodCount, muhasabahCount]);

  const pt = snapshot.prayerTimes;
  const prayerEndTimesMs: Record<DailyPrayerKey, number> = useMemo(() => ({
    fajr: pt.sunrise.getTime(), dhuhr: pt.asr.getTime(), asr: pt.maghrib.getTime(), maghrib: pt.isha.getTime(), isha: pt.fajr.getTime() + 86_400_000,
  }), [pt.sunrise.getTime(), pt.asr.getTime(), pt.maghrib.getTime(), pt.isha.getTime(), pt.fajr.getTime()]);
  useEffect(() => {
    if (!storesHydrated) return;
    ensureTrackingStarted(dateKey, tickMs, prayerEndTimesMs);
    const snap = readPrayerUiSnapshotSync(dateKey, shiftPrayerDateKey(dateKey, -1));
    setSyncSnap(snap);
    for (const [dk, pMap] of Object.entries(snap.logsByDate)) {
      for (const [pk, val] of Object.entries(pMap)) if (val?.logged && !usePrayerStreakStore.getState().logsByDate[dk]?.prayers?.[pk as DailyPrayerKey]) markPrayerLogged(dk, pk as DailyPrayerKey, true, val.onTime);
    }
    for (const [dk, aMap] of Object.entries(snap.answersByDate)) {
      for (const [pk, st] of Object.entries(aMap)) if (st === 'later' && !usePrayerStreakStore.getState().answeredPromptsByDate[dk]?.[pk as DailyPrayerKey]) dismissPrayerPrompt(dk, pk as DailyPrayerKey);
    }
    for (const winId of Object.keys(snap.dismissedWindowsByDate[dateKey] ?? {})) {
      if (!(useNafsiStore.getState().completedWindowsByDate[dateKey] ?? []).includes(winId as PropheticWindowId)) toggleWindowCompletion(dateKey, winId as PropheticWindowId, 'إنجاز محفوظ');
    }
  }, [storesHydrated, dateKey, ensureTrackingStarted]);

  const effStartKey = syncSnap.installMeta?.trackingStartDateKey ?? trackingStartDateKey;
  const effStartAt = syncSnap.installMeta?.trackingStartAtMs ?? trackingStartAtMs;
  const effPreSkip = syncSnap.installMeta?.preInstallSkipped ?? preInstallSkippedPrayers;
  const isDoneOrSq = (dk: string, k: DailyPrayerKey) => Boolean((dk === dateKey ? prayerDoneMap[k] : logsByDate[dk]?.prayers?.[k]) || syncSnap.logsByDate[dk]?.[k]?.logged);
  const isAnsOrSq = (dk: string, k: DailyPrayerKey) => Boolean(answeredPromptsByDate[dk]?.[k] || syncSnap.answersByDate[dk]?.[k]);

  const activePrayerPrompt = useMemo<{ dateKey: string; prayer: DailyPrayerKey } | null>(() => {
    if (!storesHydrated || isExcuseMode || excuseDates[dateKey]) return null;
    if (tickMs < pt.fajr.getTime()) {
      const yKey = shiftPrayerDateKey(dateKey, -1);
      if (effStartKey && yKey >= effStartKey && !(yKey === effStartKey && effPreSkip?.isha) && !excuseDates[yKey] && !isDoneOrSq(yKey, 'isha') && !isAnsOrSq(yKey, 'isha')) return { dateKey: yKey, prayer: 'isha' };
      return null;
    }
    const startMap: Record<DailyPrayerKey, number> = { fajr: pt.fajr.getTime(), dhuhr: pt.dhuhr.getTime(), asr: pt.asr.getTime(), maghrib: pt.maghrib.getTime(), isha: pt.isha.getTime() };
    for (let i = FIVE_PRAYER_KEYS.length - 1; i >= 0; i--) {
      const k = FIVE_PRAYER_KEYS[i];
      if (tickMs >= startMap[k] && tickMs < prayerEndTimesMs[k] && !isDoneOrSq(dateKey, k) && !isAnsOrSq(dateKey, k)) return { dateKey, prayer: k };
    }
    return null;
  }, [storesHydrated, isExcuseMode, excuseDates, dateKey, tickMs, pt.fajr.getTime(), pt.dhuhr.getTime(), pt.asr.getTime(), pt.maghrib.getTime(), pt.isha.getTime(), prayerEndTimesMs, prayerDoneMap, logsByDate, answeredPromptsByDate, syncSnap, effStartKey, effPreSkip]);

  const pendingQada = useMemo(() => !storesHydrated ? [] : computePendingQadaPrayers({
    logsByDate, excuseDates, trackingStartDateKey: effStartKey, trackingStartAtMs: effStartAt, preInstallSkippedPrayers: effPreSkip, manualQadaQueue, todayKey: dateKey, prayerEndTimesMs, nowMs: tickMs, isExcuseMode, todayFajrMs: pt.fajr.getTime(),
  }), [storesHydrated, logsByDate, excuseDates, effStartKey, effStartAt, effPreSkip, manualQadaQueue, dateKey, prayerEndTimesMs, tickMs, isExcuseMode, pt.fajr.getTime()]);

  const currentPeriod: DhikrPeriod = useMemo(() => {
    const pt = snapshot.prayerTimes;
    if (tickMs >= pt.isha.getTime() || tickMs < pt.fajr.getTime()) return 'SLEEP';
    if (tickMs < pt.sunrise.getTime() + 35 * 60_000) return 'WAKEUP';
    if (tickMs < pt.dhuhr.getTime()) return 'MORNING';
    if (tickMs >= pt.asr.getTime()) return 'EVENING';
    return 'POST_PRAYER';
  }, [snapshot.prayerTimes, tickMs]);

  const periodAdhkar = useMemo(() => {
    const all = buildEncyclopediaSeedBundle().adhkarList;
    const list = all.filter((d) => d.period === currentPeriod);
    return list.length > 0 ? list : all.filter((d) => d.period === 'MORNING');
  }, [currentPeriod]);
  const adhkarDone = periodAdhkar.filter((d) => (dailyDhikrCounts[d.id] ?? 0) >= d.repeatCount).length;

  const timeSunnahContext = useMemo(() => {
    const fajrMs = pt.fajr.getTime();
    const sunriseMs = pt.sunrise.getTime();
    const dhuhrMs = pt.dhuhr.getTime();
    const asrMs = pt.asr.getTime();
    const maghribMs = pt.maghrib.getTime();
    const ishaMs = pt.isha.getTime();
    const duhaStartMs = sunriseMs + 15 * 60_000;
    const duhaEndMs = dhuhrMs - 15 * 60_000;

    let phaseTitleAr = '';
    let countdownPrefixAr = '';
    let endsAtMs = fajrMs;
    let nextWindowTitleAr = '';
    let nextStartsAtMs = fajrMs;
    const items: TimeSunnahItem[] = [];

    if (snapshot.atmospherePhase === 'last_third_night') {
      const targetFajr = tickMs < fajrMs ? fajrMs : fajrMs + 86_400_000;
      phaseTitleAr = 'الثلث الأخير من الليل';
      countdownPrefixAr = 'نهاية الثلث الأخير (الفجر)';
      endsAtMs = targetFajr;
      nextWindowTitleAr = 'الفجر وسنته القبلية';
      nextStartsAtMs = targetFajr;
      items.push(TIME_SUNNAH_CATALOG.last_third_qiyam, TIME_SUNNAH_CATALOG.witr_prayer);
    } else if (tickMs >= fajrMs && tickMs < duhaStartMs) {
      const beforeSunrise = tickMs < sunriseMs;
      phaseTitleAr = beforeSunrise ? 'وقت الفجر وأذكار الصباح' : 'ما بعد الشروق وأذكار الصباح';
      countdownPrefixAr = beforeSunrise ? 'نهاية وقت الفجر (الشروق)' : 'بداية وقت صلاة الضحى';
      endsAtMs = beforeSunrise ? sunriseMs : duhaStartMs;
      nextWindowTitleAr = 'صلاة الضحى والأوابين';
      nextStartsAtMs = duhaStartMs;
      items.push(
        TIME_SUNNAH_CATALOG.fajr_sunnah,
        TIME_SUNNAH_CATALOG.fajr_lie_right,
        TIME_SUNNAH_CATALOG.morning_juwayriyah
      );
    } else if (tickMs >= duhaStartMs && tickMs < dhuhrMs) {
      const inZawalGap = tickMs > duhaEndMs;
      phaseTitleAr = inZawalGap ? 'قبيل الزوال (قرب دخول الظهر)' : 'وقت صلاة الضحى والأوابين';
      countdownPrefixAr = inZawalGap ? 'بداية وقت الظهر ورواتبه' : 'نهاية وقت الضحى';
      endsAtMs = inZawalGap ? dhuhrMs : duhaEndMs;
      nextWindowTitleAr = 'السنن الرواتب للظهر';
      nextStartsAtMs = dhuhrMs;
      items.push(TIME_SUNNAH_CATALOG.duha_prayer);
      if (inZawalGap) items.push(TIME_SUNNAH_CATALOG.dhuhr_rawatib);
    } else if (tickMs >= dhuhrMs && tickMs < asrMs) {
      phaseTitleAr = 'وقت الظهر والسنن الرواتب';
      countdownPrefixAr = 'نهاية وقت الظهر (العصر)';
      endsAtMs = asrMs;
      nextWindowTitleAr = 'أربع قبل العصر وأذكار المساء';
      nextStartsAtMs = asrMs;
      items.push(TIME_SUNNAH_CATALOG.dhuhr_rawatib);
    } else if (tickMs >= asrMs && tickMs < maghribMs) {
      phaseTitleAr = 'وقت العصر وأذكار المساء';
      countdownPrefixAr = 'نهاية وقت العصر (المغرب)';
      endsAtMs = maghribMs;
      nextWindowTitleAr = 'رواتب المغرب والعشاء والوتر';
      nextStartsAtMs = maghribMs;
      items.push(TIME_SUNNAH_CATALOG.asr_four_before, TIME_SUNNAH_CATALOG.evening_adhkar);
    } else {
      const approxNightStart = tickMs < fajrMs ? maghribMs - 86_400_000 : maghribMs;
      const approxNightEnd = tickMs < fajrMs ? fajrMs : fajrMs + 86_400_000;
      const lastThirdStart =
        tickMs >= maghribMs
          ? pt.lastThirdOfNight.getTime()
          : approxNightStart + ((approxNightEnd - approxNightStart) * 2) / 3;
      const isMaghribOnly = tickMs >= maghribMs && tickMs < ishaMs;
      phaseTitleAr = isMaghribOnly ? 'وقت المغرب والراتبة البعدية' : 'وقت العشاء والوتر';
      countdownPrefixAr = isMaghribOnly ? 'دخول وقت العشاء' : 'بداية الثلث الأخير من الليل';
      endsAtMs = isMaghribOnly ? ishaMs : lastThirdStart;
      nextWindowTitleAr = isMaghribOnly ? 'العشاء والسنن البعدية والوتر' : 'قيام الثلث الأخير والاستغفار';
      nextStartsAtMs = endsAtMs;
      items.push(TIME_SUNNAH_CATALOG.maghrib_isha_rawatib, TIME_SUNNAH_CATALOG.witr_prayer);
    }

    const weekday = new Date(tickMs).getDay();
    if (snapshot.isFridayWindow) items.push(TIME_SUNNAH_CATALOG.kahf_friday);
    if (weekday === 5 && tickMs < maghribMs) items.push(TIME_SUNNAH_CATALOG.friday_dua_hour);
    if (snapshot.isMondayOrThursday && tickMs < maghribMs) items.push(TIME_SUNNAH_CATALOG.monday_thursday_fast);
    if (snapshot.isWhiteDay && tickMs < maghribMs) items.push(TIME_SUNNAH_CATALOG.white_days_fast);
    const isSeasonalDay =
      (snapshot.hijriMonthIndex === 9 && snapshot.hijriDay >= 2) ||
      (snapshot.hijriMonthIndex === 0 && (snapshot.hijriDay === 9 || snapshot.hijriDay === 10)) ||
      (snapshot.hijriMonthIndex === 11 && snapshot.hijriDay === 9);
    if (isSeasonalDay && tickMs < maghribMs) items.push(TIME_SUNNAH_CATALOG.seasonal_fast);

    return {
      phaseTitleAr,
      countdownPrefixAr,
      endsAtMs,
      nextWindowTitleAr,
      nextStartsAtMs,
      items,
    };
  }, [pt, snapshot.atmospherePhase, snapshot.isFridayWindow, snapshot.isMondayOrThursday, snapshot.isWhiteDay, snapshot.hijriMonthIndex, snapshot.hijriDay, tickMs]);

  useEffect(() => {
    if (liveNowMs >= timeSunnahContext.endsAtMs && liveNowMs - tickMs >= 1000) {
      setTickMs(liveNowMs);
    }
  }, [liveNowMs, timeSunnahContext.endsAtMs, tickMs]);

  const showToast = (msg: string) => { setWhisper(msg); setTimeout(() => setWhisper((c) => (c === msg ? null : c)), 2800); };
  const markWindow = (id: string, label: string) => {
    const k = (`st_${id}`) as PropheticWindowId;
    saveDismissedWindowSync(dateKey, k);
    setSyncSnap(readPrayerUiSnapshotSync(dateKey, shiftPrayerDateKey(dateKey, -1)));
    if (!completedWindows.includes(k)) toggleWindowCompletion(dateKey, k, label);
    showToast(getTaskCompletionPraiseAr(label, completedWindows.length));
  };

  const isWinDone = (id: string) => completedWindows.includes(('st_' + id) as PropheticWindowId) || Boolean(syncSnap.dismissedWindowsByDate[dateKey]?.['st_' + id]);
  const livePopup: LivePopupSpec | null = useMemo(() => {
    if (!storesHydrated) return null;
    const pt = snapshot.prayerTimes;
    if (weather.isRaining && !isWinDone('rain')) {
      return { id: 'rain', badgeAr: 'رحمة نازلة • وقت إجابة', titleAr: 'ينزل المطر الآن', bodyAr: 'قل: «اللَّهُمَّ صَيِّباً نَافِعاً» — واغتنم الدعاء تحت المطر.', accent: theme.sky, evidence: { titleAr: 'دعاء المطر', authenticText: '«اللَّهُمَّ صَيِّباً نَافِعاً»', whyEvidenceAr: 'وقت إجابة ثابت.', sourceCitation: 'البخاري (1032) وأبو داود', grade: 'sahih' }, onCommitSync: () => saveDismissedWindowSync(dateKey, 'st_rain'), onComplete: () => markWindow('rain', 'دعاء المطر') };
    }
    if (evaluation.betweenAdhanIqamahAr && !isWinDone('iqamah')) {
      return { id: 'iqamah', badgeAr: 'نافذة استجابة ذهبية', titleAr: evaluation.betweenAdhanIqamahAr, bodyAr: 'الدعاء بين الأذان والإقامة لا يُرد — بادر بدعائك الآن.', accent: theme.gold, evidence: { titleAr: 'بين الأذان والإقامة', authenticText: '«الدعاء لا يُرد بين الأذان والإقامة»', whyEvidenceAr: 'ساعة إجابة بعد كل أذان.', sourceCitation: 'أبو داود (521) والترمذي', grade: 'sahih' }, onCommitSync: () => saveDismissedWindowSync(dateKey, 'st_iqamah'), onComplete: () => markWindow('iqamah', 'دعاء الإقامة') };
    }
    const lunchTime = tickMs >= pt.dhuhr.getTime() + 45 * 60_000 && tickMs <= pt.dhuhr.getTime() + 125 * 60_000;
    if (lunchTime && !isWinDone('lunch')) {
      const food = CONTEXTUAL_DAILY_ADHKAR[2];
      return { id: 'lunch', badgeAr: 'آداب الغداء واليوم', titleAr: food.titleAr, bodyAr: food.textAr, accent: theme.sage, evidence: { titleAr: food.titleAr, authenticText: food.textAr, whyEvidenceAr: 'تحويل العادة اليومية إلى عبادة.', sourceCitation: food.noteAr, grade: 'sahih' }, onCommitSync: () => saveDismissedWindowSync(dateKey, 'st_lunch'), onComplete: () => markWindow('lunch', food.titleAr) };
    }
    const nonFardActive = evaluation.stations.filter((s) => s.status === 'active' && !stationIdToPrayerKey(s.spec.id) && !isWinDone(s.spec.id));
    const act = nonFardActive.find((s) => s.spec.id !== 'quran_wird') ?? nonFardActive[0] ?? null;
    if (!act) return null;
    return {
      id: act.spec.id, badgeAr: 'ينبثق لوقتك الآن', titleAr: act.spec.titleAr, bodyAr: act.spec.actionAr,
      countdownAr: evaluation.activeEndsInAr, accent: theme.gold,
      evidence: { titleAr: act.spec.titleAr, authenticText: act.spec.evidenceTextAr, whyEvidenceAr: act.spec.whyAr, sourceCitation: act.spec.sourceCitationAr, grade: act.spec.grade, disputeNote: act.spec.disputeNoteAr, howToStepsAr: act.spec.howToStepsAr },
      onCommitSync: () => saveDismissedWindowSync(dateKey, 'st_' + act.spec.id),
      onComplete: () => {
        if (act.spec.id === 'quran_wird') void completeTodayWirdManuallyAsync().then(setWirdSummary).catch(() => {});
        markWindow(act.spec.id, act.spec.titleAr);
      },
    };
  }, [storesHydrated, weather.isRaining, evaluation, completedWindows, syncSnap, tickMs, snapshot.prayerTimes, theme.sky, theme.gold, theme.sage, dateKey]);

  const isLightOnDark = theme.isDark || snapshot.isNightSleepTime || snapshot.atmospherePhase === 'fajr_dawn' || snapshot.atmospherePhase === 'maghrib_sunset';
  const skyText = isLightOnDark ? '#F6F2E6' : '#182422';
  const skySub = isLightOnDark ? 'rgba(246,242,230,0.72)' : 'rgba(24,36,34,0.72)';
  const glassCardBg = isLightOnDark ? 'rgba(14, 24, 22, 0.68)' : 'rgba(255, 252, 245, 0.84)';
  const glassCardBorder = isLightOnDark ? 'rgba(212, 175, 55, 0.34)' : 'rgba(212, 175, 55, 0.45)';
  const innerItemBg = isLightOnDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(24, 36, 34, 0.045)';
  const innerItemBorder = isLightOnDark ? 'rgba(255, 255, 255, 0.11)' : 'rgba(24, 36, 34, 0.09)';
  const modalBg = theme.isDark ? '#111C1A' : '#FAF6EE';
  const modalText = theme.isDark ? '#F6F2E6' : '#182422';
  const modalSub = theme.isDark ? 'rgba(246,242,230,0.74)' : 'rgba(24,36,34,0.72)';

  return (
    <ErrorBoundary>
      <View style={{ flex: 1, backgroundColor: theme.background }}>
        <View style={StyleSheet.absoluteFill}><NafsiSerenityStage phase={snapshot.atmospherePhase} evolutionLevel={evo.level} auraBoost={evo.auraBoost} transitiveStarsCount={evo.transitiveStarsCount} latitude={lat} isQuranPlaying={isQuranPlaying} isDuaWindow={Boolean(snapshot.answerWindow || weather.isRaining)} sunnahDone={evaluation.completedStations.length > 0} dayProgressRatio={dayProgressRatio} isRaining={weather.isRaining} onSceneTap={(_t?: SceneInteractionTarget, msg?: string) => { if (msg) showToast(msg); }} /></View>
        <SafeAreaView style={{ flex: 1, justifyContent: 'space-between' }} edges={['top', 'left', 'right']} pointerEvents="box-none">
          <View className="px-5 pt-2 gap-1.5" pointerEvents="box-none">
            <View className="flex-row-reverse items-center justify-between flex-wrap gap-y-1.5">
              <View className="flex-row-reverse items-center gap-2 flex-wrap">
                <Pressable onPress={() => setHubModal({ open: true, sec: 'streak' })} style={{ backgroundColor: 'rgba(212,175,55,0.18)', borderColor: theme.gold }} className="rounded-full border px-2.5 py-1"><Text style={{ color: theme.gold }} className="text-xs font-black">🔥 {currentStreak}</Text></Pressable>
                <Pressable onPress={() => setCityOpen(true)} className="flex-row-reverse items-center gap-1"><MapPin size={12} color={theme.gold} /><Text style={{ color: skyText }} className="text-xs font-black">{cityLabel}</Text></Pressable>
                {contributeUmmahPulse && ummahPulse.isLiveConnected ? (
                  <Pressable
                    onPress={() => showToast(`نبض الأمة الحي: ${ummahPulse.activeCount === 1 ? 'أنت في صحبة الذكر الآن — استمر' : `${ummahPulse.activeCount} يذكرون الله الآن في نفس اللحظة`}`)}
                    style={{ backgroundColor: 'rgba(46,160,107,0.18)', borderColor: 'rgba(46,160,107,0.5)' }}
                    className="flex-row-reverse items-center gap-1.5 rounded-full border px-2 py-0.5"
                  >
                    <Animated.View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#2EE59D', opacity: pulseAnim }} />
                    <Text style={{ color: skyText }} className="text-[11px] font-black">
                      {ummahPulse.activeCount === 1 ? '1 يذكر الآن' : `${ummahPulse.activeCount} يذكرون الآن`}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
              <Pressable onPress={() => setHubModal({ open: true, sec: 'ahwal' })} className="flex-row items-center gap-1.5">
                {weather.isRaining ? <CloudRain size={12} color={theme.sky} /> : null}
                <Text style={{ color: skySub }} className="text-[11px] font-bold">{snapshot.hijriFormattedAr}{weather.temperatureC !== null ? ` • ${weather.temperatureC}°` : ''}</Text>
              </Pressable>
            </View>
            <TravelStatusBanner />
          </View>

          <View className="items-center px-6 my-1" pointerEvents="none">
            <Text style={{ color: skyText }} className="text-4xl font-black text-center">{snapshot.nextPrayerNameAr}</Text>
            <Text style={{ color: theme.gold }} className="text-sm font-black mt-1">{snapshot.nextPrayerCountdownAr}</Text>
            {whisper ? <Text style={{ color: skyText }} className="text-xs font-bold mt-2 text-center">{whisper}</Text> : null}
          </View>

          <ScrollView
            style={{ maxHeight: '64%', flexGrow: 0 }}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 12, gap: 10 }}
            showsVerticalScrollIndicator={false}
            pointerEvents="box-none"
          >
            {/* بطاقة سنن وعبادات هذا الوقت */}
            <View
              style={{ backgroundColor: glassCardBg, borderColor: glassCardBorder }}
              className="rounded-2xl border p-3.5 gap-2.5"
            >
              <View className="flex-row-reverse items-start justify-between gap-2">
                <View className="flex-1 items-end">
                  <View className="flex-row-reverse items-center gap-1.5">
                    <Sparkles size={14} color={theme.gold} />
                    <Text style={{ color: skyText }} className="text-sm font-black">
                      سنن وعبادات هذا الوقت
                    </Text>
                  </View>
                  <Text style={{ color: skySub }} className="text-[11px] font-bold mt-0.5 text-right">
                    {timeSunnahContext.phaseTitleAr} • القادم: {timeSunnahContext.nextWindowTitleAr}
                  </Text>
                </View>

                <View
                  style={{ backgroundColor: 'rgba(212,175,55,0.16)', borderColor: 'rgba(212,175,55,0.42)' }}
                  className="rounded-xl border px-2.5 py-1 items-center"
                >
                  <View className="flex-row-reverse items-center gap-1">
                    <Clock size={11} color={theme.gold} />
                    <Text style={{ color: theme.gold }} className="text-xs font-black">
                      {formatLiveCountdown(timeSunnahContext.endsAtMs, liveNowMs)}
                    </Text>
                  </View>
                  <Text style={{ color: skySub }} className="text-[9px] font-bold">
                    {timeSunnahContext.countdownPrefixAr} ({formatTimeAr(new Date(timeSunnahContext.endsAtMs))})
                  </Text>
                </View>
              </View>

              <View className="gap-2">
                {timeSunnahContext.items.map((item) => (
                  <View
                    key={item.id}
                    style={{ backgroundColor: innerItemBg, borderColor: innerItemBorder }}
                    className="rounded-xl border px-3 py-2.5 gap-2"
                  >
                    <View className="flex-row-reverse items-center justify-between gap-2">
                      <Text style={{ color: skyText }} className="text-xs font-black flex-1 text-right">
                        {item.titleAr}
                      </Text>
                      <View
                        style={{ backgroundColor: 'rgba(212,175,55,0.14)' }}
                        className="rounded-full px-2 py-0.5"
                      >
                        <Text style={{ color: theme.gold }} className="text-[10px] font-bold">
                          {item.badgeAr}
                        </Text>
                      </View>
                    </View>

                    <View className="flex-row-reverse items-center gap-2">
                      <Pressable
                        onPress={() => setSelectedSunnahModal({ item, focus: 'evidence' })}
                        style={{ backgroundColor: 'rgba(212,175,55,0.18)', borderColor: 'rgba(212,175,55,0.45)' }}
                        className="rounded-lg border px-3 py-1"
                      >
                        <Text style={{ color: theme.gold }} className="text-[11px] font-black">
                          الدليل
                        </Text>
                      </Pressable>

                      <Pressable
                        onPress={() => setSelectedSunnahModal({ item, focus: 'how' })}
                        style={{
                          backgroundColor: isLightOnDark ? 'rgba(255,255,255,0.08)' : 'rgba(24,36,34,0.07)',
                          borderColor: isLightOnDark ? 'rgba(255,255,255,0.22)' : 'rgba(24,36,34,0.18)',
                        }}
                        className="rounded-lg border px-3 py-1"
                      >
                        <Text style={{ color: skyText }} className="text-[11px] font-black">
                          لماذا وكيف؟
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                ))}
              </View>
            </View>

            {/* زر الدخول المباشر لدليل صفة الصلاة والوتر وقيام الليل */}
            <Pressable
              onPress={() => router.push('/salah-guide' as never)}
              style={{
                backgroundColor: isLightOnDark ? 'rgba(212,175,55,0.18)' : 'rgba(212,175,55,0.22)',
                borderColor: theme.gold,
              }}
              className="rounded-2xl border px-4 py-3 flex-row-reverse items-center justify-between"
            >
              <View className="flex-row-reverse items-center gap-2.5 flex-1">
                <View
                  style={{ backgroundColor: 'rgba(212,175,55,0.22)' }}
                  className="w-9 h-9 rounded-xl items-center justify-center"
                >
                  <BookOpen size={18} color={theme.gold} />
                </View>
                <View className="flex-1 items-end">
                  <Text style={{ color: skyText }} className="text-sm font-black text-right">
                    تعليم صفة الصلاة والوتر وقيام الليل
                  </Text>
                  <Text style={{ color: skySub }} className="text-[11px] font-bold text-right">
                    خطوة بخطوة بالسنن المهجورة وسجود السهو
                  </Text>
                </View>
              </View>
              <ChevronLeft size={18} color={theme.gold} />
            </Pressable>

            <NafsiLiquidStageUI
              theme={theme} skyText={skyText} activePrayerPrompt={activePrayerPrompt} pendingQada={pendingQada}
              popup={livePopup} evaluation={evaluation} currentPeriod={currentPeriod}
              adhkarDone={adhkarDone} adhkarTotal={periodAdhkar.length} wirdSummary={wirdSummary}
              isNight={snapshot.isNightSleepTime}
              onCommitPrayerSync={(dk, k, kind) => { if (kind === 'yes') savePrayerLogSync(dk, k, true, true); savePromptAnswerSync(dk, k, kind); }}
              onCompletePrayer={(dk, k) => { const res = markPrayerLogged(dk, k, true, true); setSyncSnap(readPrayerUiSnapshotSync(dateKey, shiftPrayerDateKey(dateKey, -1))); showToast(`تقبّل الله ${PRAYER_LABELS_AR[k]} في وقتها • 🔥 ${res.currentStreakDays} يوم`); }}
              onDismissPrayer={(dk, k) => { dismissPrayerPrompt(dk, k); setSyncSnap(readPrayerUiSnapshotSync(dateKey, shiftPrayerDateKey(dateKey, -1))); }}
              onShowPrayerGuide={(k) => { const st = PROPHETIC_12_STATIONS.find((x) => x.id === k); if (st) setEvidencePayload({ titleAr: st.titleAr, authenticText: st.evidenceTextAr, whyEvidenceAr: st.whyAr, sourceCitation: st.sourceCitationAr, grade: st.grade, disputeNote: st.disputeNoteAr, howToStepsAr: st.howToStepsAr }); }}
              onCompleteQada={(entry: PendingQadaEntry) => {
                if (entry.kind === 'manual' && entry.manualId) { completeManualQadaItem(entry.manualId); showToast(`تقبّل الله قضاء ${PRAYER_LABELS_AR[entry.prayer]} ✓`); }
                else { const r = markPrayerQadaCompleted(entry.dateKey, entry.prayer); showToast(`تقبّل الله قضاء ${PRAYER_LABELS_AR[entry.prayer]} • المقضية: ${r.totalQadaDoneCount}`); }
              }}
              onOpenQadaHub={() => setHubModal({ open: true, sec: 'streak' })}
              onOpenAdhkar={() => setAdhkarOpen(true)} onOpenWird={() => setWirdModalOpen(true)}
              onOpenMasterHub={() => setHubModal({ open: true, sec: 'hub' })}
              onOpenEmergency={() => setHubModal({ open: true, sec: 'emergency' })}
              onShowEvidence={setEvidencePayload}
            />
          </ScrollView>
        </SafeAreaView>

        {/* نافذة الدليل الشرعي ولماذا وكيف للسنن والعبادات المرتبطة بالوقت */}
        <Modal
          visible={Boolean(selectedSunnahModal)}
          transparent
          animationType="fade"
          onRequestClose={() => setSelectedSunnahModal(null)}
        >
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.62)', justifyContent: 'center', padding: 18 }}>
            <View
              style={{ backgroundColor: modalBg, borderColor: glassCardBorder, maxHeight: '84%' }}
              className="rounded-3xl border overflow-hidden"
            >
              <View className="flex-row-reverse items-center justify-between px-5 pt-4 pb-3 border-b" style={{ borderColor: innerItemBorder }}>
                <View className="flex-1 items-end">
                  <Text style={{ color: theme.gold }} className="text-[11px] font-black">
                    {selectedSunnahModal?.item.badgeAr}
                  </Text>
                  <Text style={{ color: modalText }} className="text-base font-black text-right mt-0.5">
                    {selectedSunnahModal?.item.titleAr}
                  </Text>
                </View>
                <Pressable
                  onPress={() => setSelectedSunnahModal(null)}
                  style={{ backgroundColor: innerItemBg }}
                  className="w-8 h-8 rounded-full items-center justify-center mr-2"
                >
                  <X size={16} color={modalText} />
                </Pressable>
              </View>

              {selectedSunnahModal ? (
                <ScrollView contentContainerStyle={{ padding: 18, gap: 12 }} showsVerticalScrollIndicator={false}>
                  <View className="flex-row-reverse items-center gap-2">
                    <Pressable
                      onPress={() => setSelectedSunnahModal((prev) => (prev ? { ...prev, focus: 'evidence' } : null))}
                      style={{
                        backgroundColor: selectedSunnahModal.focus === 'evidence' ? 'rgba(212,175,55,0.22)' : innerItemBg,
                        borderColor: selectedSunnahModal.focus === 'evidence' ? theme.gold : innerItemBorder,
                      }}
                      className="flex-1 rounded-xl border py-2 items-center"
                    >
                      <Text style={{ color: selectedSunnahModal.focus === 'evidence' ? theme.gold : modalSub }} className="text-xs font-black">
                        الدليل الشرعي
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setSelectedSunnahModal((prev) => (prev ? { ...prev, focus: 'how' } : null))}
                      style={{
                        backgroundColor: selectedSunnahModal.focus === 'how' ? 'rgba(212,175,55,0.22)' : innerItemBg,
                        borderColor: selectedSunnahModal.focus === 'how' ? theme.gold : innerItemBorder,
                      }}
                      className="flex-1 rounded-xl border py-2 items-center"
                    >
                      <Text style={{ color: selectedSunnahModal.focus === 'how' ? theme.gold : modalSub }} className="text-xs font-black">
                        لماذا وكيف؟
                      </Text>
                    </Pressable>
                  </View>

                  <View style={{ backgroundColor: innerItemBg, borderColor: innerItemBorder }} className="rounded-2xl border p-3">
                    <Text style={{ color: theme.gold }} className="text-xs font-black text-right">
                      الوقت الشرعي
                    </Text>
                    <Text style={{ color: modalSub }} className="text-xs font-bold text-right mt-1 leading-5">
                      {selectedSunnahModal.item.timeWindowAr}
                    </Text>
                  </View>

                  {selectedSunnahModal.focus === 'evidence' ? (
                    <>
                      <View style={{ backgroundColor: 'rgba(212,175,55,0.1)', borderColor: 'rgba(212,175,55,0.4)' }} className="rounded-2xl border p-3.5 gap-1.5">
                        <Text style={{ color: theme.gold }} className="text-xs font-black text-right">
                          الدليل الشرعي بالتشكيل
                        </Text>
                        <Text style={{ color: modalText }} className="text-sm font-bold text-right leading-7">
                          {selectedSunnahModal.item.evidenceAr}
                        </Text>
                        <Text style={{ color: modalSub }} className="text-[11px] font-bold text-right mt-1">
                          المصدر: {selectedSunnahModal.item.sourceAr}
                        </Text>
                      </View>

                      <View style={{ backgroundColor: innerItemBg, borderColor: innerItemBorder }} className="rounded-2xl border p-3.5 gap-1">
                        <Text style={{ color: theme.sage }} className="text-xs font-black text-right">
                          لماذا شُرعت وما ثمرتها؟
                        </Text>
                        <Text style={{ color: modalText }} className="text-xs font-semibold text-right leading-6">
                          {selectedSunnahModal.item.whyAr}
                        </Text>
                      </View>

                      <View style={{ backgroundColor: innerItemBg, borderColor: innerItemBorder }} className="rounded-2xl border p-3.5 gap-1">
                        <Text style={{ color: theme.sky }} className="text-xs font-black text-right">
                          ببساطة ووش تسوي اليوم؟
                        </Text>
                        <Text style={{ color: modalText }} className="text-xs font-semibold text-right leading-6">
                          {selectedSunnahModal.item.howTodayAr}
                        </Text>
                      </View>
                    </>
                  ) : (
                    <>
                      <View style={{ backgroundColor: 'rgba(212,175,55,0.1)', borderColor: 'rgba(212,175,55,0.4)' }} className="rounded-2xl border p-3.5 gap-1.5">
                        <Text style={{ color: theme.gold }} className="text-xs font-black text-right">
                          ببساطة ووش تسوي اليوم؟
                        </Text>
                        <Text style={{ color: modalText }} className="text-sm font-bold text-right leading-6">
                          {selectedSunnahModal.item.howTodayAr}
                        </Text>
                      </View>

                      <View style={{ backgroundColor: innerItemBg, borderColor: innerItemBorder }} className="rounded-2xl border p-3.5 gap-1">
                        <Text style={{ color: theme.sage }} className="text-xs font-black text-right">
                          لماذا شُرعت وما ثمرتها؟
                        </Text>
                        <Text style={{ color: modalText }} className="text-xs font-semibold text-right leading-6">
                          {selectedSunnahModal.item.whyAr}
                        </Text>
                      </View>

                      <View style={{ backgroundColor: innerItemBg, borderColor: innerItemBorder }} className="rounded-2xl border p-3.5 gap-1.5">
                        <Text style={{ color: theme.gold }} className="text-xs font-black text-right">
                          الدليل الشرعي بالتشكيل
                        </Text>
                        <Text style={{ color: modalText }} className="text-xs font-bold text-right leading-6">
                          {selectedSunnahModal.item.evidenceAr}
                        </Text>
                        <Text style={{ color: modalSub }} className="text-[11px] font-bold text-right">
                          المصدر: {selectedSunnahModal.item.sourceAr}
                        </Text>
                      </View>
                    </>
                  )}
                </ScrollView>
              ) : null}
            </View>
          </View>
        </Modal>

        <CitySelectorModal visible={cityOpen} selectedCityId={selectedCityId} onSelectCity={(id) => { setSelectedCityId(id); useAppPrefsStore.getState().updatePrefs({ locationMode: 'manual_city', customCoords: null }); setCityOpen(false); }} onClose={() => setCityOpen(false)} />
        <LiveAdhkarReaderModal visible={adhkarOpen} period={currentPeriod} theme={theme} onClose={() => setAdhkarOpen(false)} onShowEvidence={setEvidencePayload} />
        <ProactiveWirdModal visible={wirdModalOpen} theme={theme} summary={wirdSummary} nextSuggestedAr={evaluation.activeStation?.spec.titleAr ?? 'أذكار اللحظة'} onClose={() => setWirdModalOpen(false)} onOpenPicker={() => setWirdPickerOpen(true)} onCompleteWird={() => { void completeTodayWirdManuallyAsync().then(setWirdSummary).catch(() => {}); }} />
        <QuickWirdPickerModal visible={wirdPickerOpen} currentPages={wirdSummary?.dailyPages ?? 4} onUpdated={setWirdSummary} onClose={() => setWirdPickerOpen(false)} />
        <NafsiMasterHubModal visible={hubModal.open} initialSection={hubModal.sec} theme={theme} snapshot={snapshot} onClose={() => setHubModal((m) => ({ ...m, open: false }))} />
        <EvidenceModal visible={Boolean(evidencePayload)} payload={evidencePayload} onClose={() => setEvidencePayload(null)} />
      </View>
    </ErrorBoundary>
  );
}