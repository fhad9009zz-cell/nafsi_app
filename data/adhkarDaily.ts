import { ASMA_ALLAH_99 } from '@/data/asmaAllah';
import { ALL_DUAS_ENCYCLOPEDIA } from '@/data/duasEncyclopedia';
import { ENCYCLOPEDIA_VISUAL_SCENES_12 } from '@/data/tasbihScenesData';
import { WARNING_OBSERVER_ITEMS } from '@/data/warningObserver';
import { normalizeArabicForSearch } from '@/lib/arabicNormalize';
import type { EncyclopediaSeedBundle } from '@/lib/encyclopediaDb';
import type { DhikrEntry, DhikrPeriod, HadithGrade, PostPrayerVariant, QuranVerseRef } from '@/types/adhkar';

interface RawDhikrSpec {
  id: string;
  period: DhikrPeriod;
  variant?: PostPrayerVariant;
  title: string;
  text: string;
  repeat: number;
  grade: HadithGrade;
  gNote: string;
  src: string;
  q?: QuranVerseRef;
  scene: string;
  virtue?: string;
}

function makeDhikr(x: RawDhikrSpec): DhikrEntry {
  return {
    id: x.id, period: x.period, postPrayerVariant: x.variant, title: x.title,
    textDiacritized: x.text, textPlain: normalizeArabicForSearch(x.text),
    repeatCount: x.repeat, grade: x.grade, gradeDetails: x.gNote,
    sourceRef: x.src, quranRef: x.q, visualSceneId: x.scene,
    useFingerCounting: true, virtueNote: x.virtue,
  };
}

export const ADHKAR_DAILY_ENTRIES: readonly DhikrEntry[] = [
  makeDhikr({ id: 'm_kursi', period: 'MORNING', title: 'آية الكرسي (صباحاً)', text: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ...', repeat: 1, grade: 'SAHIH_THABIT', gNote: 'صحيح النسائي عن أبي بن كعب؛ من قرأها حين يصبح أُجير من الجن حتى يمسي.', src: 'البقرة: 255 / صحيح النسائي', q: { surah: 2, ayah: 255 }, scene: 'vs_dawn_horizon', virtue: 'حفظ وحرز من الشياطين حتى المساء.' }),
  makeDhikr({ id: 'm_muawidhat', period: 'MORNING', title: 'المعوذات الثلاث (الإخلاص والفلق والناس)', text: 'قُلْ هُوَ اللَّهُ أَحَدٌ — قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ — قُلْ أَعُوذُ بِرَبِّ النَّاسِ', repeat: 3, grade: 'SAHIH_THABIT', gNote: 'رواه أبو داود والترمذي وحسنه الألباني.', src: 'السنن (ثلاث مرات)', q: { surah: 112, ayah: 1 }, scene: 'vs_dawn_horizon', virtue: 'تكفيك من كل شيء.' }),
  makeDhikr({ id: 'm_sayyid', period: 'MORNING', title: 'سيد الاستغفار (صباحاً)', text: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ... أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي', repeat: 1, grade: 'SAHIH_THABIT', gNote: 'صحيح البخاري (6306).', src: 'صحيح البخاري', scene: 'vs_rain_bloom', virtue: 'أفضل صيغ الاستغفار وموجب الجنة للموقن بها.' }),
  makeDhikr({ id: 'm_asbahna', period: 'MORNING', title: 'أصبحنا وأصبح الملك لله', text: 'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ', repeat: 1, grade: 'SAHIH_THABIT', gNote: 'صحيح مسلم (2723).', src: 'صحيح مسلم', scene: 'vs_dawn_horizon', virtue: 'افتتاح الصباح بالتوحيد والاستعاذة من الكسل وسوء الكبر.' }),
  makeDhikr({ id: 'm_bika_asbahna', period: 'MORNING', title: 'اللهم بك أصبحنا', text: 'اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ', repeat: 1, grade: 'SAHIH_THABIT', gNote: 'الترمذي وصححه الألباني؛ بصيغة «وإليك النشور» صباحاً.', src: 'الترمذي (3391)', scene: 'vs_dawn_horizon' }),
  makeDhikr({ id: 'm_aafini', period: 'MORNING', title: 'اللهم عافني في بدني (3 مرات)', text: 'اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَٰهَ إِلَّا أَنْتَ', repeat: 3, grade: 'SAHIH_THABIT', gNote: 'أبو داود (5090) وحسنه الألباني.', src: 'سنن أبي داود', scene: 'vs_dawn_horizon' }),
  makeDhikr({ id: 'm_raditu', period: 'MORNING', title: 'رضيت بالله رباً (3 مرات — مختلف في تقييده)', text: 'رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ ﷺ نَبِيًّا', repeat: 3, grade: 'HASAN_OR_DISPUTED', gNote: 'تقييده بالصباح والمساء 3 مرات حسّنه الشيخ ابن باز وضعّفه الألباني، وأصل الذكر ثابت في صحيح مسلم (1884).', src: 'أبو داود والترمذي (مختلف في التقييد)', scene: 'vs_dawn_horizon' }),
  makeDhikr({ id: 'm_bismillah_la_yadurr', period: 'MORNING', title: 'بسم الله الذي لا يضر مع اسمه شيء (3 مرات)', text: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ', repeat: 3, grade: 'SAHIH_THABIT', gNote: 'أبو داود والترمذي (صححه الألباني).', src: 'أبو داود والترمذي', scene: 'vs_broken_chain', virtue: 'لم تضره فجأة بلاء حتى يمسي.' }),
  makeDhikr({ id: 'm_afw_afiyah', period: 'MORNING', title: 'سؤال العفو والعافية الشاملة', text: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي الدُّنْيَا وَالْآخِرَةِ، اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي دِينِي وَدُنْيَايَ وَأَهْلِي وَمَالِي، اللَّهُمَّ اسْتُرْ عَوْرَاتِي وَآمِنْ رَوْعَاتِي', repeat: 1, grade: 'SAHIH_THABIT', gNote: 'أبو داود وابن ماجه (صححه الألباني).', src: 'أبو داود (5074)', scene: 'vs_dawn_horizon' }),
  makeDhikr({ id: 'm_hayy_qayyum', period: 'MORNING', title: 'يا حي يا قيوم برحمتك أستغيث', text: 'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ أَصْلِحْ لِي شَأْنِي كُلَّهُ وَلَا تَكِلْنِي إِلَىٰ نَفْسِي طَرْفَةَ عَيْنٍ', repeat: 1, grade: 'SAHIH_THABIT', gNote: 'المستدرك والنسائي في الكبرى وحسنه الألباني.', src: 'النسائي والحاكم', scene: 'vs_dawn_horizon' }),
  makeDhikr({ id: 'm_subhanallah_100', period: 'MORNING', title: 'سبحان الله وبحمده (100 مرة)', text: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', repeat: 100, grade: 'SAHIH_THABIT', gNote: 'صحيح مسلم (2692).', src: 'صحيح مسلم', scene: 'vs_sea_foam', virtue: 'حُطّت خطاياه وإن كانت مثل زبد البحر.' }),
  makeDhikr({ id: 'm_tahlil_10_100', period: 'MORNING', title: 'لا إله إلا الله وحده لا شريك له (10 مرات / 100 باليوم)', text: 'لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ', repeat: 10, grade: 'SAHIH_THABIT', gNote: 'متفق عليه (100 باليوم و10 أو مرة عند الكسل في المسند وصحيح الترغيب).', src: 'البخاري (3293) ومسلم (2691)', scene: 'vs_broken_chain', virtue: 'عتق رقاب وحرز من الشيطان طوال اليوم.' }),
  makeDhikr({ id: 'm_salawat_general', period: 'MORNING', title: 'الإكثار من الصلاة على النبي ﷺ (بدون تقيد بعدد العشر)', text: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَىٰ نَبِيِّنَا مُحَمَّدٍ', repeat: 10, grade: 'HASAN_OR_DISPUTED', gNote: 'أصل الإكثار ثابت قطعاً في صحيح مسلم («من صلى عليّ صلاة صلى الله عليه بها عشراً»)، أما حديث تقييد العشر صباحاً ومساءً فضعفه الألباني وحسنه بعضهم بشواهده.', src: 'صحيح مسلم (408)', scene: 'vs_salawat_lanterns' }),
  makeDhikr({ id: 'e_kursi', period: 'EVENING', title: 'آية الكرسي (مساءً — من العصر حتى أول الليل)', text: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ...', repeat: 1, grade: 'SAHIH_THABIT', gNote: 'وقت المساء من العصر إلى غروب الشمس أو أول الليل على الراجح من فتاوى اللجنة الدائمة.', src: 'البقرة: 255 / صحيح النسائي', q: { surah: 2, ayah: 255 }, scene: 'vs_dusk_sanctuary' }),
  makeDhikr({ id: 'e_muawidhat', period: 'EVENING', title: 'المعوذات الثلاث مساءً (3 مرات)', text: 'قُلْ هُوَ اللَّهُ أَحَدٌ — قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ — قُلْ أَعُوذُ بِرَبِّ النَّاسِ', repeat: 3, grade: 'SAHIH_THABIT', gNote: 'أبو داود والترمذي وحسنه الألباني.', src: 'السنن (ثلاث مرات)', q: { surah: 113, ayah: 1 }, scene: 'vs_dusk_sanctuary' }),
  makeDhikr({ id: 'e_amsayna', period: 'EVENING', title: 'أمسينا وأمسى الملك لله', text: 'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ', repeat: 1, grade: 'SAHIH_THABIT', gNote: 'صحيح مسلم (2723).', src: 'صحيح مسلم', scene: 'vs_dusk_sanctuary' }),
  makeDhikr({ id: 'e_bika_amsayna', period: 'EVENING', title: 'اللهم بك أمسينا', text: 'اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ الْمَصِيرُ', repeat: 1, grade: 'SAHIH_THABIT', gNote: 'الترمذي وصححه الألباني؛ بصيغة «وإليك المصير» مساءً.', src: 'الترمذي (3391)', scene: 'vs_dusk_sanctuary' }),
  makeDhikr({ id: 'e_tammat', period: 'EVENING', title: 'أعوذ بكلمات الله التامات (3 مرات مساءً)', text: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ', repeat: 3, grade: 'SAHIH_THABIT', gNote: 'صحيح مسلم (2709) والترمذي.', src: 'صحيح مسلم والترمذي', scene: 'vs_dusk_sanctuary', virtue: 'لم يضره شيء في تلك الليلة من لدغة أو شر.' }),
  makeDhikr({ id: 'e_bismillah_la_yadurr', period: 'EVENING', title: 'بسم الله الذي لا يضر مساءً (3 مرات)', text: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ', repeat: 3, grade: 'SAHIH_THABIT', gNote: 'أبو داود والترمذي (صححه الألباني).', src: 'أبو داود والترمذي', scene: 'vs_dusk_sanctuary' }),
  makeDhikr({ id: 's_nafth', period: 'SLEEP', title: 'جمع الكفين والنفث بالمعوذات ومسح الجسد (3 مرات)', text: 'قُلْ هُوَ اللَّهُ أَحَدٌ — قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ — قُلْ أَعُوذُ بِرَبِّ النَّاسِ', repeat: 3, grade: 'SAHIH_THABIT', gNote: 'متفق عليه (البخاري 5017) كان يجمع كفيه وينفث فيهما ويقرأ المعوذات ويمسح ما استطاع من جسده.', src: 'صحيح البخاري', q: { surah: 114, ayah: 1 }, scene: 'vs_still_lake' }),
  makeDhikr({ id: 's_kursi', period: 'SLEEP', title: 'آية الكرسي عند النوم', text: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ...', repeat: 1, grade: 'SAHIH_THABIT', gNote: 'صحيح البخاري (2311): لا يزال عليك من الله حافظ ولا يقربك شيطان حتى تصبح.', src: 'البقرة: 255 / البخاري', q: { surah: 2, ayah: 255 }, scene: 'vs_still_lake' }),
  makeDhikr({ id: 's_baqara_end', period: 'SLEEP', title: 'آخر آيتين من سورة البقرة', text: 'آمَنَ الرَّسُولُ بِمَا أُنزِلَ إِلَيْهِ مِن رَّبِّهِ وَالْمُؤْمِنُونَ...', repeat: 1, grade: 'SAHIH_THABIT', gNote: 'متفق عليه: «من قرأهما في ليلة كفتاه».', src: 'البقرة: 285–286 / البخاري ومسلم', q: { surah: 2, ayah: 285, ayahEnd: 286 }, scene: 'vs_still_lake' }),
  makeDhikr({ id: 's_kafirun', period: 'SLEEP', title: 'سورة الكافرون عند النوم (براءة من الشرك)', text: 'قُلْ يَا أَيُّهَا الْكَافِرُونَ... لَكُمْ دِينُكُمْ وَلِيَ دِينِ', repeat: 1, grade: 'HASAN_OR_DISPUTED', gNote: 'أبو داود والترمذي وحسنه الحافظ ابن حجر والألباني؛ تُقرأ قبل النوم براءةً من الشرك (وللنوم الليلي والنهاري).', src: 'الكافرون: 1–6 / أبو داود', q: { surah: 109, ayah: 1 }, scene: 'vs_still_lake' }),
  makeDhikr({ id: 's_isra_zumar', period: 'SLEEP', title: 'سورتا الإسراء والزمر في نوم الليل', text: 'سُبْحَانَ الَّذِي أَسْرَىٰ بِعَبْدِهِ لَيْلًا... — تَنزِيلُ الْكِتَابِ مِنَ اللَّهِ الْعَزِيزِ الْحَكِيمِ...', repeat: 1, grade: 'HASAN_OR_DISPUTED', gNote: 'رواه الترمذي وحسّنه الحافظ ابن حجر في نوم الليل مع سورة الملك الخاصة بالليل.', src: 'الترمذي (2920) / الإسراء والزمر', q: { surah: 17, ayah: 1 }, scene: 'vs_still_lake' }),
  makeDhikr({ id: 's_bismika', period: 'SLEEP', title: 'باسمك ربي وضعت جنبي', text: 'بِاسْمِكَ رَبِّي وَضَعْتُ جَنْبِي، وَبِكَ أَرْفَعُهُ، فَإِنْ أَمْسَكْتَ نَفْسِي فَارْحَمْهَا، وَإِنْ أَرْسَلْتَهَا فَاحْفَظْهَا بِمَا تَحْفَظُ بِهِ عِبَادَكَ الصَّالِحِينَ', repeat: 1, grade: 'SAHIH_THABIT', gNote: 'متفق عليه (البخاري 6320 ومسلم 2714).', src: 'متفق عليه', scene: 'vs_still_lake' }),
  makeDhikr({ id: 's_qini_adhabak', period: 'SLEEP', title: 'اللهم قني عذابك يوم تبعث عبادك (3 مرات)', text: 'اللَّهُمَّ قِنِي عَذَابَكَ يَوْمَ تَبْعَثُ عِبَادَكَ', repeat: 3, grade: 'SAHIH_THABIT', gNote: 'أبو داود (5045) وصححه الألباني؛ مع وضع اليد اليمنى تحت الخد الأيمن.', src: 'أبو داود والترمذي', scene: 'vs_still_lake' }),
  makeDhikr({ id: 's_tasbih_100', period: 'SLEEP', title: 'تسبيح النوم (33 سبحان الله، 33 الحمد لله، 34 الله أكبر)', text: 'سُبْحَانَ اللَّهِ (33) — الْحَمْدُ لِلَّهِ (33) — اللَّهُ أَكْبَرُ (34)', repeat: 100, grade: 'SAHIH_THABIT', gNote: 'متفق عليه عن علي وفاطمة؛ خير لكما من خادم.', src: 'البخاري (3705) ومسلم (2727)', scene: 'vs_heavy_scale' }),
  makeDhikr({ id: 's_aslamtu_nafsi', period: 'SLEEP', title: 'اللهم أسلمت نفسي إليك (خاتمة النوم على الفطرة)', text: 'اللَّهُمَّ أَسْلَمْتُ نَفْسِي إِلَيْكَ، وَفَوَّضْتُ أَمْرِي إِلَيْكَ، وَوَجَّهْتُ وَجْهِي إِلَيْكَ، وَأَلْجَأْتُ ظَهْرِي إِلَيْكَ... آمَنْتُ بِكِتَابِكَ الَّذِي أَنْزَلْتَ وَبِنَبِيِّكَ الَّذِي أَرْسَلْتَ', repeat: 1, grade: 'SAHIH_THABIT', gNote: 'متفق عليه: «اجعلهن آخر ما تقول»، باللفظ النبوي «وبنبيك الذي أرسلت».', src: 'البخاري (247) ومسلم (2710)', scene: 'vs_still_lake' }),
  makeDhikr({ id: 'w_ahyaana', period: 'WAKEUP', title: 'الاستيقاظ من النوم', text: 'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ', repeat: 1, grade: 'SAHIH_THABIT', gNote: 'صحيح البخاري (6312).', src: 'صحيح البخاري', scene: 'vs_dawn_horizon' }),
  makeDhikr({ id: 'w_taar_night', period: 'WAKEUP', title: 'ذكر التعارّ من الليل (الاستيقاظ بعد نوم ليلاً)', text: 'لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ، سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلَٰهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ، ثُمَّ قَالَ: اللَّهُمَّ اغْفِرْ لِي، أَوْ دَعَا، اسْتُجِيبَ لَهُ', repeat: 1, grade: 'SAHIH_THABIT', gNote: 'صحيح البخاري (1154) عن عبادة بن الصامت؛ خاص بمن استيقظ من نوم قبله (لا من ظل ساهراً).', src: 'صحيح البخاري', scene: 'vs_still_lake' }),
  makeDhikr({ id: 'w_al_imran_night', period: 'WAKEUP', title: 'آخر 10 آيات من آل عمران عند القيام للتهجد', text: 'إِنَّ فِي خَلْقِ السَّمَاوَاتِ وَالْأَرْضِ وَاخْتِلَافِ اللَّيْلِ وَالنَّهَارِ لَآيَاتٍ لِّأُولِي الْأَلْبَابِ...', repeat: 1, grade: 'SAHIH_THABIT', gNote: 'متفق عليه عن ابن عباس: مسح أثر النوم والنظر للسماء وقراءتها سنة خاصة بالقيام من نوم الليل لا الصباح.', src: 'آل عمران: 190–200 / البخاري ومسلم', q: { surah: 3, ayah: 190, ayahEnd: 200 }, scene: 'vs_still_lake' }),
  makeDhikr({ id: 'pp_istighfar_salam', period: 'POST_PRAYER', title: 'الاستغفار والسلام دبر كل فريضة', text: 'أَسْتَغْفِرُ اللَّهَ (ثلاثاً) — اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ', repeat: 3, grade: 'SAHIH_THABIT', gNote: 'صحيح مسلم (591).', src: 'صحيح مسلم', scene: 'vs_rain_bloom' }),
  makeDhikr({ id: 'pp_la_mania', period: 'POST_PRAYER', title: 'لا مانع لما أعطيت دبر كل صلاة', text: 'لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ، اللَّهُمَّ لَا مَانِعَ لِمَا أَعْطَيْتَ وَلَا مُعْطِيَ لِمَا مَنَعْتَ وَلَا يَنْفَعُ ذَا الْجَدِّ مِنْكَ الْجَدُّ', repeat: 1, grade: 'SAHIH_THABIT', gNote: 'متفق عليه: البخاري ومسلم.', src: 'البخاري (844) ومسلم (593)', scene: 'vs_broken_chain' }),
  makeDhikr({ id: 'pp_kursi_muawidhat', period: 'POST_PRAYER', title: 'آية الكرسي والمعوذات دبر الصلوات', text: 'آية الكرسي مرة دبر كل مكتوبة + الإخلاص والفلق والناس (مرة بعد الظهر والعصر والعشاء، وثلاثاً بعد الفجر والمغرب)', repeat: 1, grade: 'SAHIH_THABIT', gNote: 'آية الكرسي في النسائي (صححه الألباني): لم يمنعه من دخول الجنة إلا أن يموت؛ والمعوذات في أبي داود والترمذي.', src: 'النسائي وأبو داود والترمذي', q: { surah: 2, ayah: 255 }, scene: 'vs_heaven_treasure' }),
  makeDhikr({ id: 'pp_tahlil_fajr_maghrib', period: 'POST_PRAYER', title: 'التهليل عشراً بعد الفجر والمغرب', text: 'لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، يُحْيِي وَيُمِيتُ، وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ', repeat: 10, grade: 'HASAN_OR_DISPUTED', gNote: 'استحبه الشيخ ابن باز لعدة أحاديث حسنة بمجموعها؛ وتُراعى شارة الخلاف.', src: 'فتاوى ابن باز / الترمذي وأحمد', scene: 'vs_broken_chain' }),
  makeDhikr({ id: 'abs_baqiyat', period: 'ABSOLUTE', title: 'الباقيات الصالحات (غراس الجنة وأحب الكلام)', text: 'سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلَٰهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ', repeat: 33, grade: 'SAHIH_THABIT', gNote: 'صحيح مسلم؛ والترمذي في غراس الجنة (حسنه الألباني في الصحيحة 105).', src: 'صحيح مسلم والترمذي', scene: 'vs_paradise_plants' }),
  makeDhikr({ id: 'abs_kalimatan', period: 'ABSOLUTE', title: 'كلمتان ثقيلتان في الميزان', text: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ', repeat: 33, grade: 'SAHIH_THABIT', gNote: 'متفق عليه (البخاري 6406 ومسلم 2694).', src: 'متفق عليه', scene: 'vs_heavy_scale' }),
  makeDhikr({ id: 'abs_adad_khalqih', period: 'ABSOLUTE', title: 'عدد خلقه ورضا نفسه (3 مرات صباحاً)', text: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ عَدَدَ خَلْقِهِ، وَرِضَا نَفْسِهِ، وَزِنَةَ عَرْشِهِ، وَمِدَادَ كَلِمَاتِهِ', repeat: 3, grade: 'SAHIH_THABIT', gNote: 'صحيح مسلم (2726) عن أم المؤمنين جويرية رضي الله عنها.', src: 'صحيح مسلم', scene: 'vs_heavy_scale' }),
  makeDhikr({ id: 'abs_hawqalah', period: 'ABSOLUTE', title: 'لا حول ولا قوة إلا بالله (كنز من كنوز الجنة)', text: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', repeat: 33, grade: 'SAHIH_THABIT', gNote: 'متفق عليه عن أبي موسى الأشعري رضي الله عنه.', src: 'البخاري (4205) ومسلم (2704)', scene: 'vs_heaven_treasure' }),
  makeDhikr({ id: 'abs_nakhla', period: 'ABSOLUTE', title: 'غرس نخلة في الجنة', text: 'سُبْحَانَ اللَّهِ الْعَظِيمِ وَبِحَمْدِهِ', repeat: 33, grade: 'SAHIH_THABIT', gNote: 'سنن الترمذي (3464) وحسنه الألباني.', src: 'الترمذي', scene: 'vs_paradise_plants' }),
];

export const ENCYCLOPEDIA_SEED_VERSION = 'nafsi_enc_2026_12_v4';

export function buildEncyclopediaSeedBundle(): EncyclopediaSeedBundle {
  return {
    seedVersion: ENCYCLOPEDIA_SEED_VERSION,
    asmaList: ASMA_ALLAH_99,
    duasList: ALL_DUAS_ENCYCLOPEDIA,
    adhkarList: ADHKAR_DAILY_ENTRIES,
    scenesList: ENCYCLOPEDIA_VISUAL_SCENES_12,
    warningsList: WARNING_OBSERVER_ITEMS,
  };
}
