export interface TimeLinkedDhikrAlert {
  windowSlotKey: string;
  currentWindowTitle: string;
  currentDhikrText: string;
  currentMeaning: string;
  currentSource: string;
  nextWindowTitle: string;
  nextDhikrPrompt: string;
  remainingToNextMs: number;
  remainingToNextFormatted: string;
  isFriday: boolean;
  fridaySunnahText?: string;
  fridaySourceText?: string;
}

export interface TimeLinkedScheduleInput {
  nowTs: number;
  fajr: number;
  sunrise: number;
  dhuhr: number;
  asr: number;
  maghrib: number;
  isha: number;
  tomorrowFajr: number;
  lastThirdStartTimestamp: number;
  isLastThirdNow: boolean;
  isSleepWindow: boolean;
  isWakeWindow: boolean;
  isFriday: boolean;
}

const MS_PER_MINUTE = 60 * 1000;

export function formatHoursAndMinutesRemaining(remainingMs: number): string {
  const totalMinutes = Math.max(0, Math.ceil(remainingMs / MS_PER_MINUTE));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours > 0 && minutes > 0) {
    return `${hours} ساعة و${minutes} دقيقة`;
  }
  if (hours > 0) {
    return `${hours} ساعة`;
  }
  if (minutes > 1) {
    return `${minutes} دقيقة`;
  }
  if (minutes === 1) {
    return 'دقيقة واحدة';
  }
  return 'أقل من دقيقة';
}

export function buildTimeLinkedDhikrAlert(
  input: TimeLinkedScheduleInput
): TimeLinkedDhikrAlert {
  const {
    nowTs,
    fajr,
    sunrise,
    dhuhr,
    asr,
    maghrib,
    isha,
    tomorrowFajr,
    lastThirdStartTimestamp,
    isLastThirdNow,
    isSleepWindow,
    isWakeWindow,
    isFriday,
  } = input;

  const fridayExtra = isFriday
    ? {
        isFriday: true,
        fridaySunnahText:
          'يوم الجمعة المبارك: الغسل، التبكير، قراءة سورة الكهف، الإكثار من الصلاة على النبي ﷺ، وتحرّي ساعة الإجابة.',
        fridaySourceText:
          'التبكير والغسل: البخاري (881) • الكهف: صحيح الجامع (6470) • الصلاة على النبي: أبو داود (1047) • ساعة الإجابة: البخاري (935) ومسلم (852).',
      }
    : { isFriday: false };

  if (isSleepWindow && !isLastThirdNow) {
    const rem = nowTs < fajr ? Math.max(0, lastThirdStartTimestamp - nowTs) : Math.max(0, lastThirdStartTimestamp - nowTs);
    return {
      ...fridayExtra,
      windowSlotKey: 'sleep-rest',
      currentWindowTitle: 'سكون الليل وآداب المبيت',
      currentDhikrText: 'بِاسْمِكَ رَبِّي وَضَعْتُ جَنْبِي وَبِكَ أَرْفَعُهُ، فَإِنْ أَمْسَكْتَ نَفْسِي فَارْحَمْهَا',
      currentMeaning:
        'الوضوء والنوم على الشق الأيمن مع آية الكرسي وخواتيم سورة البقرة لحفظ الليل.',
      currentSource: 'متفق عليه: صحيح البخاري (6320) وصحيح مسلم (2714).',
      nextWindowTitle: 'الثلث الأخير من الليل',
      nextDhikrPrompt: 'يبدأ وقت النزول الإلهي والاستغفار بالأسحار بعد',
      remainingToNextMs: rem,
      remainingToNextFormatted: formatHoursAndMinutesRemaining(rem),
    };
  }

  if (isWakeWindow && nowTs >= fajr && nowTs < sunrise) {
    const rem = Math.max(0, sunrise - nowTs);
    return {
      ...fridayExtra,
      windowSlotKey: 'wake-fajr',
      currentWindowTitle: 'اليقظة واستفتاح اليوم بذكر الله',
      currentDhikrText: 'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ',
      currentMeaning:
        'تنحل عقد الكسل بذكر الله عند الاستيقاظ، ثم الوضوء وصلاة الفجر وأذكار الصباح.',
      currentSource: 'صحيح البخاري (6312) و(1142) في انحلال العقد.',
      nextWindowTitle: 'الشروق وارتفاع الضحى',
      nextDhikrPrompt: 'متبقي على شروق الشمس (نهاية وقت الفجر)',
      remainingToNextMs: rem,
      remainingToNextFormatted: formatHoursAndMinutesRemaining(rem),
    };
  }

  if (nowTs < fajr) {
    if (isLastThirdNow) {
      const rem = Math.max(0, fajr - nowTs);
      return {
        ...fridayExtra,
        windowSlotKey: 'last-third',
        currentWindowTitle: 'ذكر ومناجاة الثلث الأخير من الليل',
        currentDhikrText:
          'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
        currentMeaning:
          'وقت النزول الإلهي واستجابة الدعاء والاستغفار بالأسحار؛ ادع الله بسكينة وانكسار.',
        currentSource: 'متفق عليه: صحيح البخاري (1145) وصحيح مسلم (758) • البقرة (201).',
        nextWindowTitle: 'أذان الفجر وأذكار الصباح',
        nextDhikrPrompt: 'متبقي على انتهاء وقت السحر ودخول الفجر',
        remainingToNextMs: rem,
        remainingToNextFormatted: formatHoursAndMinutesRemaining(rem),
      };
    }

    const remToLastThird = Math.max(0, lastThirdStartTimestamp - nowTs);
    return {
      ...fridayExtra,
      windowSlotKey: 'night-early',
      currentWindowTitle: 'أذكار السكون والمبيت على الطهارة',
      currentDhikrText: 'بِاسْمِكَ رَبِّي وَضَعْتُ جَنْبِي وَبِكَ أَرْفَعُهُ',
      currentMeaning: 'استوداع النفس عند الله مع آية الكرسي وخواتيم البقرة.',
      currentSource: 'متفق عليه: صحيح البخاري (6320) وصحيح مسلم (2714).',
      nextWindowTitle: 'دخول الثلث الأخير من الليل',
      nextDhikrPrompt: 'يبدأ الثلث الأخير من الليل بعد',
      remainingToNextMs: remToLastThird,
      remainingToNextFormatted: formatHoursAndMinutesRemaining(remToLastThird),
    };
  }

  if (nowTs < sunrise) {
    const rem = Math.max(0, sunrise - nowTs);
    return {
      ...fridayExtra,
      windowSlotKey: 'fajr-morning',
      currentWindowTitle: 'أذكار الصباح وتجديد التوكل',
      currentDhikrText: 'اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ',
      currentMeaning: 'افتتاح اليوم بالاعتصام بالله وطرد الغفلة والكسل بعد صلاة الفجر.',
      currentSource: 'سنن أبي داود (5068) وجامع الترمذي (3391)، وصححه الألباني.',
      nextWindowTitle: 'الشروق وارتفاع الضحى',
      nextDhikrPrompt: 'متبقي على شروق الشمس',
      remainingToNextMs: rem,
      remainingToNextFormatted: formatHoursAndMinutesRemaining(rem),
    };
  }

  if (nowTs < dhuhr) {
    const rem = Math.max(0, dhuhr - nowTs);
    if (isFriday) {
      return {
        ...fridayExtra,
        windowSlotKey: 'duha-friday',
        currentWindowTitle: 'هدي صباح الجمعة والصلاة على النبي ﷺ',
        currentDhikrText: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ',
        currentMeaning:
          'الاغتسال والتبكير لصلاة الجمعة وقراءة سورة الكهف والإكثار من الصلاة على النبي ﷺ.',
        currentSource: 'سنن أبي داود (1047) وصحيح البخاري (881).',
        nextWindowTitle: 'صلاة الجمعة / الظهر',
        nextDhikrPrompt: 'متبقي على أذان الجمعة',
        remainingToNextMs: rem,
        remainingToNextFormatted: formatHoursAndMinutesRemaining(rem),
      };
    }
    return {
      ...fridayExtra,
      windowSlotKey: 'duha-day',
      currentWindowTitle: 'الضحى وشكر الله بالباقيات الصالحات',
      currentDhikrText: 'سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلَهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ',
      currentMeaning: 'تحصّن القلب من الغفلة وسط انشغال الصباح، وتسن ركعتا الضحى.',
      currentSource: 'صحيح مسلم (720) و(2137).',
      nextWindowTitle: 'أذان الظهر',
      nextDhikrPrompt: 'متبقي على دخول صلاة الظهر',
      remainingToNextMs: rem,
      remainingToNextFormatted: formatHoursAndMinutesRemaining(rem),
    };
  }

  if (nowTs < asr) {
    const rem = Math.max(0, asr - nowTs);
    return {
      ...fridayExtra,
      windowSlotKey: 'dhuhr-work',
      currentWindowTitle: 'الاستعانة بالله دبر الصلاة وفي السعي',
      currentDhikrText: 'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ، وَشُكْرِكَ، وَحُسْنِ عِبَادَتِكَ',
      currentMeaning: 'سؤال الله المعونة في منتصف النهار كي لا تغفل النفس وسط العمل.',
      currentSource: 'سنن أبي داود (1522) وسنن النسائي (1303)، وصححه الألباني.',
      nextWindowTitle: 'صلاة العصر',
      nextDhikrPrompt: 'متبقي على أذان العصر',
      remainingToNextMs: rem,
      remainingToNextFormatted: formatHoursAndMinutesRemaining(rem),
    };
  }

  if (nowTs < maghrib) {
    const rem = Math.max(0, maghrib - nowTs);
    if (isFriday) {
      return {
        ...fridayExtra,
        windowSlotKey: 'asr-friday',
        currentWindowTitle: 'عصر الجمعة وتحرّي ساعة الإجابة',
        currentDhikrText: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
        currentMeaning:
          'في يوم الجمعة ساعة إجابة، وأرجح أقوال أهل العلم تحريها آخر النهار بعد العصر إلى الغروب مع الإكثار من الدعاء والذكر.',
        currentSource: 'متفق عليه: البخاري (935) ومسلم (852) • وأبو داود (1048).',
        nextWindowTitle: 'غروب الشمس وأذان المغرب',
        nextDhikrPrompt: 'متبقي على غروب شمس الجمعة',
        remainingToNextMs: rem,
        remainingToNextFormatted: formatHoursAndMinutesRemaining(rem),
      };
    }
    return {
      ...fridayExtra,
      windowSlotKey: 'asr-evening',
      currentWindowTitle: 'أذكار المساء والاستغفار قبل الغروب',
      currentDhikrText: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ',
      currentMeaning: 'تهدئة النفس مع انقضاء النهار والإكثار من التسبيح قبل الغروب.',
      currentSource: 'متفق عليه: صحيح البخاري (6406) وصحيح مسلم (2694).',
      nextWindowTitle: 'صلاة المغرب',
      nextDhikrPrompt: 'متبقي على أذان المغرب',
      remainingToNextMs: rem,
      remainingToNextFormatted: formatHoursAndMinutesRemaining(rem),
    };
  }

  if (nowTs < isha) {
    const rem = Math.max(0, isha - nowTs);
    return {
      ...fridayExtra,
      windowSlotKey: 'maghrib-dusk',
      currentWindowTitle: 'أذكار المساء وتفويض الملك لله',
      currentDhikrText:
        'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ',
      currentMeaning: 'تحصين النفس والبيت مع دخول الليل وتسليم شؤون المساء لله.',
      currentSource: 'صحيح مسلم رقم (2723).',
      nextWindowTitle: 'صلاة العشاء',
      nextDhikrPrompt: 'متبقي على أذان العشاء',
      remainingToNextMs: rem,
      remainingToNextFormatted: formatHoursAndMinutesRemaining(rem),
    };
  }

  const rem = Math.max(0, lastThirdStartTimestamp - nowTs);
  return {
    ...fridayExtra,
    windowSlotKey: 'isha-night',
    currentWindowTitle: 'ختام اليوم والوتر والتحصين قبل المنام',
    currentDhikrText: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا',
    currentMeaning: 'تحصين المنام بالوضوء وآية الكرسي وآخر آيتين من البقرة.',
    currentSource: 'صحيح البخاري (6314) و(5009) وصحيح مسلم (807).',
    nextWindowTitle: 'الثلث الأخير من الليل',
    nextDhikrPrompt: 'يبدأ الثلث الأخير من الليل بعد',
    remainingToNextMs: rem,
    remainingToNextFormatted: formatHoursAndMinutesRemaining(rem),
  };
}
