import fs from 'node:fs';
import path from 'node:path';

const FONT_URLS = [
  'https://verses.quran.foundation/fonts/quran/hafs/uthmanic_hafs/UthmanicHafs1Ver18.ttf',
  'https://raw.githubusercontent.com/quran/quran.com-frontend-next/master/public/fonts/quran/hafs/uthmanic_hafs/UthmanicHafs1Ver18.ttf',
  'https://raw.githubusercontent.com/google/fonts/main/ofl/amiriquran/AmiriQuran-Regular.ttf',
];

const UTHMANI_QURAN_URL = 'https://api.alquran.cloud/v1/quran/quran-uthmani';
const MUYASSAR_TAFSIR_URL = 'https://api.alquran.cloud/v1/quran/ar.muyassar';

function normalizeArabicForSearch(text) {
  return text
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripLeadingBismillah(surahNumber, ayahNumber, rawText) {
  if (surahNumber === 1 || surahNumber === 9 || ayahNumber !== 1) {
    return rawText;
  }
  const words = rawText.trim().split(/\s+/);
  if (words.length <= 4) return rawText;
  const firstFour = words.slice(0, 4).map(normalizeArabicForSearch).join(' ');
  if (firstFour === 'بسم الله الرحمن الرحيم') {
    return words.slice(4).join(' ').trim();
  }
  return rawText;
}

async function downloadFont(outPath) {
  for (const url of FONT_URLS) {
    try {
      console.log('Downloading Uthmanic font:', url);
      const res = await fetch(url, {
        headers: { 'User-Agent': 'nafsi-app-setup/1.0' },
      });
      if (!res.ok) {
        console.log('HTTP status:', res.status);
        continue;
      }
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.byteLength > 50_000) {
        fs.writeFileSync(outPath, buf);
        console.log('Font saved:', outPath, Math.round(buf.byteLength / 1024), 'KB');
        return;
      }
    } catch (err) {
      console.log('Attempt skipped:', err.message);
    }
  }
  throw new Error('Failed to download Quran font.');
}

async function main() {
  const fontPath = path.join(process.cwd(), 'assets', 'fonts', 'UthmanicHafs.ttf');
  const bundlePath = path.join(process.cwd(), 'assets', 'data', 'quran_bundle.json');

  await downloadFont(fontPath);

  console.log('Fetching Uthmanic Quran (114 Surahs, 604 Pages)...');
  const quranRes = await fetch(UTHMANI_QURAN_URL);
  if (!quranRes.ok) throw new Error('Failed to fetch quran-uthmani');
  const quranJson = await quranRes.json();

  console.log('Fetching Tafsir Al-Muyassar (6236 Ayahs)...');
  const tafsirRes = await fetch(MUYASSAR_TAFSIR_URL);
  if (!tafsirRes.ok) throw new Error('Failed to fetch ar.muyassar');
  const tafsirJson = await tafsirRes.json();

  const uthmaniSurahs = quranJson.data.surahs;
  const tafsirSurahs = tafsirJson.data.surahs;

  const surahs = [];
  const ayahs = [];

  for (let i = 0; i < uthmaniSurahs.length; i++) {
    const s = uthmaniSurahs[i];
    const tSurah = tafsirSurahs[i];
    const firstAyah = s.ayahs[0];

    surahs.push({
      number: s.number,
      name: s.name,
      englishName: s.englishName,
      revelationType: s.revelationType,
      ayahCount: s.ayahs.length,
      startPage: firstAyah ? firstAyah.page : 1,
    });

    for (let j = 0; j < s.ayahs.length; j++) {
      const a = s.ayahs[j];
      const tAyah = tSurah?.ayahs?.[j];
      const cleanUthmani = stripLeadingBismillah(s.number, a.numberInSurah, a.text);
      const searchClean = normalizeArabicForSearch(cleanUthmani);
      const tafsirText = (tAyah?.text || '').trim();
      const hasSajda = a.sajda ? 1 : 0;

      ayahs.push([
        s.number,
        a.numberInSurah,
        a.page,
        a.juz,
        a.hizbQuarter,
        hasSajda,
        cleanUthmani,
        searchClean,
        tafsirText,
      ]);
    }
  }

  const bundle = {
    version: 1,
    totalSurahs: surahs.length,
    totalAyahs: ayahs.length,
    totalPages: 604,
    surahs,
    ayahs,
  };

  fs.writeFileSync(bundlePath, JSON.stringify(bundle), 'utf8');
  const sizeMb = (fs.statSync(bundlePath).size / (1024 * 1024)).toFixed(2);
  console.log(`Done! Saved ${surahs.length} surahs and ${ayahs.length} ayahs (${sizeMb} MB) -> ${bundlePath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
