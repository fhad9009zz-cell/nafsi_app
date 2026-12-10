import fs from 'node:fs';

const src = fs.readFileSync('lib/quranAudioTimings.ts', 'utf8');
const matches = [...src.matchAll(/id:\s*'([^']+)'[\s\S]*?label:\s*'([^']+)'([\s\S]*?)\}/g)];

async function checkLen(url) {
  try {
    const r = await fetch(url, { method: 'HEAD' });
    return `${r.status}(${r.headers.get('content-length') || '?'}B)`;
  } catch { return 'ERR'; }
}

console.log('=== CHECKING SURAH 2 AYAH 1 (Alif-Lam-Meem) ===');
for (const m of matches) {
  const [, id, label, body] = m;
  const qcom = (body.match(/qcomId:\s*(\d+)/) || [])[1];
  const mp3q = (body.match(/mp3QuranReadId:\s*(\d+)/) || [])[1];
  const ea = (body.match(/everyAyahFolder:\s*'([^']+)'/) || [])[1];

  let qInfo = '-';
  if (qcom) {
    try {
      const d = await (await fetch(`https://api.quran.com/api/v4/chapter_recitations/${qcom}/2?segments=true`)).json();
      const t0 = d?.audio_file?.timestamps?.[0];
      const t1 = d?.audio_file?.timestamps?.[1];
      qInfo = t0 ? `A1:${t0.verse_key}[${t0.timestamp_from}..${t0.timestamp_to}ms] A2:[${t1?.timestamp_from}..${t1?.timestamp_to}ms]` : 'EMPTY';
    } catch { qInfo = 'ERR'; }
  }
  let mInfo = '-';
  if (mp3q) {
    try {
      const d = await (await fetch(`https://mp3quran.net/api/v3/ayat_timing?surah=2&read=${mp3q}`)).json();
      mInfo = Array.isArray(d) && d.length ? `0:a${d[0].ayah}[${d[0].start_time}..${d[0].end_time}] 1:a${d[1]?.ayah}[${d[1]?.start_time}..${d[1]?.end_time}]` : 'EMPTY';
    } catch { mInfo = 'ERR'; }
  }
  const eaInfo = ea ? await checkLen(`https://everyayah.com/data/${ea}/002001.mp3`) : '-';
  console.log(`${label} | EA:${eaInfo} | QCOM:${qInfo} | MP3Q:${mInfo}`);
}
console.log('=== TEST CORRECTED FOLDERS ===');
for (const f of ['Yasser_Ad-Dussary_128kbps', 'Saood_ash-Shuraym_128kbps']) {
  console.log(f, '->', await checkLen(`https://everyayah.com/data/${f}/002001.mp3`));
}
