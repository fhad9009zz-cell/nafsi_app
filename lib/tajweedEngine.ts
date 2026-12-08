import type { TajweedRuleKey, TajweedSpan } from '@/types/quran';

interface GlyphCluster {
  base: string;
  marks: string;
  start: number;
  end: number;
}

interface WordToken {
  clusters: GlyphCluster[];
  start: number;
  end: number;
  raw: string;
}

const FATHA = '\u064E';
const DAMMA = '\u064F';
const KASRA = '\u0650';
const SHADDA = '\u0651';
const ZERO_SILENT = '\u0652';
const MADDAH = '\u0653';
const SMALL_HIGH_MADDA = '\u06E4';
const SUKUN_HAFS = '\u06E1';
const RECT_ZERO = '\u06E0';
const IQLAB_HIGH = '\u06E2';
const IQLAB_LOW = '\u06ED';
const DAGGER_ALEF = '\u0670';
const SMALL_WAW = '\u06E5';
const SMALL_YAA = '\u06E6';
const SMALL_HIGH_YAA = '\u06E7';

const TANWIN_REGEX = /[\u064B\u064C\u064D\u0656\u0657\u065E]/;
const VOWEL_OR_SUKUN_REGEX = /[\u064B-\u0652\u0656\u0657\u065E\u06E1]/;
const HAMZA_START_REGEX = /[ءأإؤئ]/;
const QALQALAH_SET = new Set(['ق', 'ط', 'ب', 'ج', 'د']);
const IDGHAAM_GHUNNAH_SET = new Set(['ي', 'ن', 'م', 'و']);
const IDGHAAM_NO_GHUNNAH_SET = new Set(['ل', 'ر']);
const IKHFA_SET = new Set([
  'ت',
  'ث',
  'ج',
  'د',
  'ذ',
  'ز',
  'س',
  'ش',
  'ص',
  'ض',
  'ط',
  'ظ',
  'ف',
  'ق',
  'ك',
]);
const SUN_LETTERS_SET = new Set([
  'ت',
  'ث',
  'د',
  'ذ',
  'ر',
  'ز',
  'س',
  'ش',
  'ص',
  'ض',
  'ط',
  'ظ',
  'ل',
  'ن',
]);

function isBaseArabicLetter(ch: string): boolean {
  const cp = ch.codePointAt(0) ?? 0;
  return (cp >= 0x0621 && cp <= 0x064a) || cp === 0x0671;
}

function isAttachingMark(ch: string): boolean {
  const cp = ch.codePointAt(0) ?? 0;
  return (
    (cp >= 0x064b && cp <= 0x065f) ||
    cp === 0x0670 ||
    (cp >= 0x06d6 && cp <= 0x06ed)
  );
}

function tokenizeUthmani(text: string): WordToken[] {
  const words: WordToken[] = [];
  let i = 0;
  const len = text.length;

  while (i < len) {
    while (i < len && text[i] === ' ') i += 1;
    if (i >= len) break;

    const wStart = i;
    const clusters: GlyphCluster[] = [];

    while (i < len && text[i] !== ' ') {
      const ch = text[i];
      if (isBaseArabicLetter(ch)) {
        const cStart = i;
        i += 1;
        let marks = '';
        while (i < len && text[i] !== ' ' && isAttachingMark(text[i])) {
          marks += text[i];
          i += 1;
        }
        clusters.push({ base: ch, marks, start: cStart, end: i });
      } else {
        i += 1;
      }
    }

    if (clusters.length > 0) {
      words.push({
        clusters,
        start: wStart,
        end: i,
        raw: text.slice(wStart, i),
      });
    }
  }
  return words;
}

function getNextPronouncedBase(nextWord?: WordToken): GlyphCluster | null {
  if (!nextWord) return null;
  for (const c of nextWord.clusters) {
    if (c.base === '\u0671') continue;
    if (c.marks.includes(ZERO_SILENT) || c.marks.includes(RECT_ZERO)) continue;
    return c;
  }
  return null;
}

export function analyzeTajweedUthmani(uthmaniText: string): TajweedSpan[] {
  if (!uthmaniText) return [];

  const words = tokenizeUthmani(uthmaniText);
  const occupied = new Uint8Array(uthmaniText.length);
  const spans: TajweedSpan[] = [];

  const addSpan = (start: number, end: number, rule: TajweedRuleKey) => {
    if (start < 0 || end <= start || end > uthmaniText.length) return;
    for (let k = start; k < end; k += 1) {
      if (occupied[k] === 1) return;
    }
    for (let k = start; k < end; k += 1) {
      occupied[k] = 1;
    }
    spans.push({
      start,
      end,
      rule,
      wordText: uthmaniText.slice(start, end),
    });
  };

  for (let wIdx = 0; wIdx < words.length; wIdx += 1) {
    const word = words[wIdx];
    const nextWord = words[wIdx + 1];
    const isLastWord = wIdx === words.length - 1;
    const clusters = word.clusters;

    for (let cIdx = 0; cIdx < clusters.length; cIdx += 1) {
      const c = clusters[cIdx];
      const nextInWord = clusters[cIdx + 1];

      if (c.marks.includes(ZERO_SILENT) || c.marks.includes(RECT_ZERO)) {
        addSpan(c.start, c.end, 'silent');
        continue;
      }

      if (c.base === '\u0671') {
        addSpan(c.start, c.end, 'hamzat_wasl');
        continue;
      }

      if (
        c.base === 'ل' &&
        !VOWEL_OR_SUKUN_REGEX.test(c.marks) &&
        !c.marks.includes(SHADDA) &&
        nextInWord &&
        SUN_LETTERS_SET.has(nextInWord.base) &&
        nextInWord.marks.includes(SHADDA)
      ) {
        addSpan(c.start, c.end, 'lam_shamsiyyah');
        continue;
      }

      if (c.marks.includes(IQLAB_HIGH) || c.marks.includes(IQLAB_LOW)) {
        addSpan(c.start, c.end, 'iqlab');
        continue;
      }
    }

    const lastC = clusters[clusters.length - 1];
    const secondLastC = clusters[clusters.length - 2];
    const nextFirst = getNextPronouncedBase(nextWord);

    if (lastC && nextFirst) {
      const isBareLast =
        !VOWEL_OR_SUKUN_REGEX.test(lastC.marks) &&
        !lastC.marks.includes(SHADDA) &&
        !lastC.marks.includes(DAGGER_ALEF);

      if (isBareLast && nextFirst.marks.includes(SHADDA)) {
        if (
          (lastC.base === 'د' && nextFirst.base === 'ت') ||
          (lastC.base === 'ت' && (nextFirst.base === 'د' || nextFirst.base === 'ط')) ||
          (lastC.base === 'ط' && nextFirst.base === 'ت') ||
          (lastC.base === 'ذ' && nextFirst.base === 'ظ') ||
          (lastC.base === 'ث' && nextFirst.base === 'ذ') ||
          (lastC.base === 'ب' && nextFirst.base === 'م')
        ) {
          addSpan(lastC.start, lastC.end, 'idghaam_mutajaanisain');
        } else if (
          (lastC.base === 'ل' && nextFirst.base === 'ر') ||
          (lastC.base === 'ق' && nextFirst.base === 'ك')
        ) {
          addSpan(lastC.start, lastC.end, 'idghaam_mutaqaaribain');
        }
      }

      if (
        lastC.base === 'م' &&
        !VOWEL_OR_SUKUN_REGEX.test(lastC.marks) &&
        !lastC.marks.includes(SHADDA)
      ) {
        if (nextFirst.base === 'م') {
          addSpan(lastC.start, lastC.end, 'idghaam_shafawi');
        } else if (nextFirst.base === 'ب') {
          addSpan(lastC.start, lastC.end, 'ikhfa_shafawi');
        }
      }

      const tanwinCluster = TANWIN_REGEX.test(lastC.marks)
        ? lastC
        : (lastC.base === 'ا' || lastC.base === 'ى') &&
            !VOWEL_OR_SUKUN_REGEX.test(lastC.marks) &&
            secondLastC &&
            TANWIN_REGEX.test(secondLastC.marks)
          ? secondLastC
          : null;

      const nunEndCluster =
        lastC.base === 'ن' &&
        !VOWEL_OR_SUKUN_REGEX.test(lastC.marks) &&
        !lastC.marks.includes(SHADDA)
          ? lastC
          : null;

      const targetNunTanwin = tanwinCluster ?? nunEndCluster;
      if (targetNunTanwin) {
        if (IDGHAAM_GHUNNAH_SET.has(nextFirst.base)) {
          addSpan(targetNunTanwin.start, targetNunTanwin.end, 'idghaam_ghunnah');
        } else if (IDGHAAM_NO_GHUNNAH_SET.has(nextFirst.base)) {
          addSpan(
            targetNunTanwin.start,
            targetNunTanwin.end,
            'idghaam_no_ghunnah'
          );
        } else if (IKHFA_SET.has(nextFirst.base)) {
          addSpan(targetNunTanwin.start, targetNunTanwin.end, 'ikhfa');
        }
      }
    }

    for (let cIdx = 0; cIdx < clusters.length; cIdx += 1) {
      const c = clusters[cIdx];
      const nextInWord = clusters[cIdx + 1];
      const prevInWord = clusters[cIdx - 1];

      if (
        c.base === 'ن' &&
        !VOWEL_OR_SUKUN_REGEX.test(c.marks) &&
        !c.marks.includes(SHADDA) &&
        nextInWord &&
        IKHFA_SET.has(nextInWord.base)
      ) {
        addSpan(c.start, c.end, 'ikhfa');
        continue;
      }

      if (
        (c.base === 'ن' || c.base === 'م') &&
        c.marks.includes(SHADDA)
      ) {
        addSpan(c.start, c.end, 'ghunnah');
      }

      if (QALQALAH_SET.has(c.base) && c.marks.includes(SUKUN_HAFS)) {
        addSpan(c.start, c.end, 'qalqalah');
        continue;
      }

      if (c.marks.includes(MADDAH) || c.marks.includes(SMALL_HIGH_MADDA)) {
        if (
          nextInWord &&
          (nextInWord.marks.includes(SHADDA) ||
            nextInWord.marks.includes(SUKUN_HAFS))
        ) {
          addSpan(c.start, c.end, 'madd_6');
        } else if (nextInWord && HAMZA_START_REGEX.test(nextInWord.base)) {
          addSpan(c.start, c.end, 'madd_muttasil');
        } else if (
          cIdx >= clusters.length - 2 &&
          nextFirst &&
          HAMZA_START_REGEX.test(nextFirst.base)
        ) {
          addSpan(c.start, c.end, 'madd_munfasil');
        } else {
          addSpan(c.start, c.end, 'madd_6');
        }
        continue;
      }

      if (
        c.marks.includes(DAGGER_ALEF) ||
        c.marks.includes(SMALL_WAW) ||
        c.marks.includes(SMALL_YAA) ||
        c.marks.includes(SMALL_HIGH_YAA)
      ) {
        if (isLastWord && cIdx >= clusters.length - 2) {
          addSpan(c.start, c.end, 'madd_246');
        } else {
          addSpan(c.start, c.end, 'madd_2');
        }
        continue;
      }

      if (
        isLastWord &&
        cIdx === clusters.length - 2 &&
        !VOWEL_OR_SUKUN_REGEX.test(c.marks) &&
        !c.marks.includes(SHADDA) &&
        prevInWord &&
        ((c.base === 'ا' && prevInWord.marks.includes(FATHA)) ||
          (c.base === 'و' && prevInWord.marks.includes(DAMMA)) ||
          (c.base === 'ي' && prevInWord.marks.includes(KASRA)))
      ) {
        addSpan(c.start, c.end, 'madd_246');
      }
    }
  }

  spans.sort((a, b) => a.start - b.start);
  return spans;
}
