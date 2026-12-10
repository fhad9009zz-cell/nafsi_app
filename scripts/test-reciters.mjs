import fs from 'node:fs';

const src = fs.readFileSync('lib/quranAudioTimings.ts', 'utf8');
const blockMatch = src.match(/export const QURAN_RECITERS[\s\S]*?\] as const;/);
const entries = [];
const objRe = /\{([\s\S]*?)\}/g;
let m;
while ((m = objRe.exec(blockMatch[0])) !== null) {
  const b = m[1];
  const getS = (k) => (b.match(new RegExp(`${k}:\\s*'([^']+)'`)) || [])[1] || '';
  const getN = (k) => (b.match(new RegExp(`${k}:\\s*(\\d+)`)) || [])[1] || '';
  const id = getS('id');
  if (id) entries.push({ id, label: getS('label'), qcomId: getN('qcomId'), mp3Id: getN('mp3QuranReadId'), mp3Srv: getS('mp3QuranServer'), ea: getS('everyAyahFolder') });
}

async function headOk(url) {
  try {
    const c = new AbortController();
    const t = setTimeout(() => c.abort(), 5000);
    const r = await fetch(url, { method: 'HEAD', signal: c.signal });
    clearTimeout(t);
    return `${r.status}`;
  } catch { return 'ERR'; }
}

async function checkQcom(qcomId) {
  if (!qcomId) return '-';
  try {
    const r = await fetch(`https://api.quran.com/api/v4/chapter_recitations/${qcomId}/2?segments=true`);
    if (!r.ok) return `HTTP_${r.status}`;
    const d = await r.json();
    const ts = d?.audio_file?.timestamps?.length || 0;
    const u = d?.audio_file?.audio_url ? await headOk(d.audio_file.audio_url) : 'NO_URL';
    return `TS:${ts}/URL:${u}`;
  } catch { return 'ERR'; }
}

async function checkMp3q(id, srv) {
  if (!id) return '-';
  try {
    const uSt = srv ? await headOk(`${srv}002.mp3`) : 'NO_SRV';
    const r = await fetch(`https://mp3quran.net/api/v3/ayat_timing?surah=2&read=${id}`);
    const d = r.ok ? await r.json() : [];
    const ts = Array.isArray(d) ? d.length : 0;
    return `TS:${ts}/MP3:${uSt}`;
  } catch { return 'ERR'; }
}

for (const e of entries) {
  const eaSt = e.ea ? await headOk(`https://everyayah.com/data/${e.ea}/002001.mp3`) : '-';
  const [qc, mq] = await Promise.all([checkQcom(e.qcomId), checkMp3q(e.mp3Id, e.mp3Srv)]);
  console.log(`${e.label} (${e.id}) | EA:${eaSt} | QCOM:${qc} | MP3Q:${mq}`);
}
