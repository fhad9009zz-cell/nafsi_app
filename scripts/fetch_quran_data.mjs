import fs from 'node:fs';
import path from 'node:path';

const FONT_URLS = [
  'https://raw.githubusercontent.com/nuqayah/qpc-fonts/master/text-mushafs/UthmanicHafs_V22/uthmanic_hafs_v22.ttf',
  'https://verses.quran.foundation/fonts/quran/hafs/uthmanic_hafs/UthmanicHafs1Ver18.ttf',
];

const V22_TEXT_URL =
  'https://raw.githubusercontent.com/nuqayah/qpc-fonts/master/text-mushafs/UthmanicHafs_V22/UthmanicHafs%20v22.json';
const UTHMANI_META_URL = 'https://api.alquran.cloud/v1/quran/quran-uthmani';
const MUYASSAR_TAFSIR_URL = 'https://api.alquran.cloud/v1/quran/ar.muyassar';

function normalizeArabicForSearch(text) {
  return text
    .replace(/[\uFEFF\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanV22Text(raw) {
  return String(raw || '').replace(/\uFEFF/g, '').trim();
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
      console.log('Downloading modern Saudi KFGQPC font:', url);
      const res = await fetch(url, {
        headers: { 'User-Agent': 'nafsi-app-setup/2.0' },
      });
      if (!res.ok) continue;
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
  throw new Error('Failed to download modern KFGQPC Quran font.');
}

async function main() {
  const fontPath = path.join(process.cwd(), 'assets', 'fonts', 'UthmanicHafs.ttf');
  const bundlePath = path.join(process.cwd(), 'assets', 'data', 'quran_bundle.json');

  await downloadFont(fontPath);

  console.log('Fetching KFGQPC UthmanicHafs V2.2 text (6236 ayahs)...');
  const v22Res = await fetch(V22_TEXT_URL);
  if (!v22Res.ok) throw new Error('Failed to fetch UthmanicHafs v22.json');
  const v22List = await v22Res.json();
  if (!Array.isArray(v22List) || v22List.length !== 6236) {
    throw new Error(`Unexpected V22 ayah count: ${v22List?.length}`);
  }

  let surahs = [];
  let ayahs = [];

  if (fs.existsSync(bundlePath)) {
    console.log('Upgrading existing local bundle metadata with KFGQPC V2.2 text...');
    const existing = JSON.parse(fs.readFileSync(bundlePath, 'utf8'));
    if (Array.isArray(existing.ayahs) && existing.ayahs.length === 6236) {
      surahs = existing.surahs;
      ayahs = existing.ayahs.map((tuple, idx) => {
        const surahNum = tuple[0];
        const ayahNum = tuple[1];
        const v22Raw = cleanV22Text(v22List[idx][0]);
        const uthmaniText = stripLeadingBismillah(surahNum, ayahNum, v22Raw);
        const searchClean = normalizeArabicForSearch(uthmaniText);
        return [
          surahNum,
          ayahNum,
          tuple[2],
          tuple[3],
          tuple[4],
          tuple[5],
          uthmaniText,
          searchClean,
          tuple[8],
        ];
      });
    }
  }

  if (ayahs.length !== 6236) {
    console.log('Fetching surah/page metadata & Tafsir Al-Muyassar...');
    const [quranRes, tafsirRes] = await Promise.all([
      fetch(UTHMANI_META_URL),
      fetch(MUYASSAR_TAFSIR_URL),
    ]);
    if (!quranRes.ok || !tafsirRes.ok) {
      throw new Error('Failed to fetch fallback metadata or tafsir.');
    }
    const quranJson = await quranRes.json();
    const tafsirJson = await tafsirRes.json();

    const uthmaniSurahs = quranJson.data.surahs;
    const tafsirSurahs = tafsirJson.data.surahs;
    let globalIdx = 0;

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
        const v22Raw = cleanV22Text(v22List[globalIdx]?.[0] ?? a.text);
        const uthmaniText = stripLeadingBismillah(s.number, a.numberInSurah, v22Raw);
        const searchClean = normalizeArabicForSearch(uthmaniText);
        const tafsirText = (tAyah?.text || '').trim();
        const hasSajda = a.sajda ? 1 : 0;

        ayahs.push([
          s.number,
          a.numberInSurah,
          a.page,
          a.juz,
          a.hizbQuarter,
          hasSajda,
          uthmaniText,
          searchClean,
          tafsirText,
        ]);
        globalIdx += 1;
      }
    }
  }

  const bundle = {
    version: 2,
    edition: 'KFGQPC_UthmanicHafs_V22',
    totalSurahs: surahs.length,
    totalAyahs: ayahs.length,
    totalPages: 604,
    surahs,
    ayahs,
  };

  fs.writeFileSync(bundlePath, JSON.stringify(bundle), 'utf8');
  const sizeMb = (fs.statSync(bundlePath).size / (1024 * 1024)).toFixed(2);
  console.log(`Done! Saved KFGQPC V2.2 (${ayahs.length} ayahs, ${sizeMb} MB) -> ${bundlePath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
