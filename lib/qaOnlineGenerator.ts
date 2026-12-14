import { SAUDI_VERIFY_KB_ITEMS } from '@/data/saudiVerifyKb';
import type { MajalisQuestionItem, QaCategoryId } from '@/data/majalisQuestionBank';
import { getSurahAyahs, getSurahMeta } from '@/lib/quranDb';

const AQEEDAH_SURAHS = [1, 2, 3, 6, 7, 10, 11, 16, 17, 20, 23, 27, 39, 40, 42, 50, 57, 59, 67, 112];
const ALL_SURAHS = Array.from({ length: 114 }, (_, i) => i + 1);
let cachedCats: { id: string; title: string; count: number }[] | null = null;

function shuffleItem(item: MajalisQuestionItem, nonce: number): MajalisQuestionItem {
  const uniq = Array.from(new Set(item.options));
  while (uniq.length < 4) uniq.push(`خيار إضافي (${uniq.length + 1})`);
  const opts = uniq.slice(0, 4); const idxs = [0, 1, 2, 3];
  for (let i = 3; i > 0; i--) {
    const j = Math.abs(nonce * 11 + i * 7 + item.id.length) % (i + 1);
    const t = idxs[i]; idxs[i] = idxs[j]; idxs[j] = t;
  }
  return { ...item, options: idxs.map((i) => opts[i]), correctIndex: idxs.indexOf(item.correctIndex) };
}

async function fetchJson(url: string, ms = 4200): Promise<unknown> {
  const c = new AbortController(); const tm = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(url, { signal: c.signal }); return r.ok ? await r.json() : null; } catch { return null; } finally { clearTimeout(tm); }
}

async function getHadeethCats(): Promise<{ id: string; title: string; count: number }[]> {
  if (cachedCats) return cachedCats;
  const res = (await fetchJson("https://hadeethenc.com/api/v1/categories/list/?language=ar")) as { id?: string; title?: string; hadeeths_count?: string }[] | null;
  if (!Array.isArray(res) || res.length === 0) return [];
  cachedCats = res.map((x) => ({ id: String(x.id ?? "1"), title: String(x.title ?? ""), count: Math.max(8, Number(x.hadeeths_count ?? 40)) }));
  return cachedCats;
}

async function fetchQuranEncBatch(nonce: number, aqOnly: boolean): Promise<MajalisQuestionItem[]> {
  const pool = aqOnly ? AQEEDAH_SURAHS : ALL_SURAHS;
  const sNum = pool[Math.floor((Date.now() + nonce * 17) % pool.length)];
  const raw = (await fetchJson(`https://quranenc.com/api/v1/translation/sura/arabic_moyassar/${sNum}`)) as { result?: { aya: string; arabic_text: string; translation: string }[] } | null;
  const rows = (raw?.result ?? []).filter((x) => x.arabic_text?.length > 15 && x.arabic_text.length < 135 && x.translation?.length > 18 && x.translation.length < 145);
  if (rows.length < 4) return [];
  const out: MajalisQuestionItem[] = []; const meta = getSurahMeta(sNum);
  for (let k = 0; k < 2; k++) {
    const idx = Math.floor(Math.random() * rows.length); const t = rows[idx];
    const wrong = rows.filter((x, i) => i !== idx && x.translation !== t.translation).sort(() => Math.random() - 0.5).slice(0, 3).map((x) => x.translation.trim());
    if (wrong.length === 3) out.push(shuffleItem({ id: `qe_${sNum}_${t.aya}_${nonce}_${k}`, category: aqOnly ? 'aqeedah_fiqh' : 'quran_aqeedah', mode: 'quiz', tier: 'intermediate', levelLabelAr: 'التفسير الميسر 🌐', sceneType: 'scroll', promptAr: `ما التفسير الصحيح لقوله تعالى: ﴿${t.arabic_text}﴾ (${meta.name}: ${t.aya})؟`, options: [t.translation.trim(), ...wrong], correctIndex: 0, referenceAr: `التفسير الميسر — مجمع الملك فهد لطباعة المصحف الشريف (${meta.name}: ${t.aya}).` }, nonce + k));
  }
  const t2 = rows[Math.floor(Math.random() * rows.length)];
  const otherS = ALL_SURAHS.filter((n) => n !== sNum).sort(() => Math.random() - 0.5).slice(0, 3).map((n) => getSurahMeta(n).name);
  out.push(shuffleItem({ id: `qs_${sNum}_${t2.aya}_${nonce}`, category: 'quran_aqeedah', mode: 'quiz', tier: 'beginner', levelLabelAr: 'القرآن الكريم 🌐', sceneType: 'mihrab', promptAr: `في أي سورة وردت هذه الآية الكريمة: ﴿${t2.arabic_text}﴾؟`, options: [meta.name, ...otherS], correctIndex: 0, referenceAr: `مصحف المدينة المنورة — ${meta.name}، آية ${t2.aya}.` }, nonce + 5));
  return out;
}

async function fetchHadeethEncBatch(nonce: number, aqOnly: boolean): Promise<MajalisQuestionItem[]> {
  const cats = await getHadeethCats();
  const aqCats = cats.filter((c) => /عقيدة|توحيد|إيمان|قدر|أسماء|صفات/i.test(c.title));
  const pickPool = aqOnly && aqCats.length > 0 ? aqCats : cats;
  if (pickPool.length === 0) return [];
  const chosen = pickPool[Math.floor(Math.random() * pickPool.length)];
  const maxPage = Math.max(1, Math.min(80, Math.floor(chosen.count / 8)));
  const page = 1 + Math.floor(Math.random() * maxPage);
  const list = (await fetchJson(`https://hadeethenc.com/api/v1/hadeeths/list/?language=ar&category_id=${chosen.id}&page=${page}&per_page=8`)) as { data?: { id: string; title: string }[] } | null;
  const arr = list?.data ?? []; if (arr.length < 4) return [];
  const out: MajalisQuestionItem[] = [];
  for (let k = 0; k < 2; k++) {
    const pick = arr[(Math.floor(Math.random() * arr.length) + k) % arr.length];
    const one = (await fetchJson(`https://hadeethenc.com/api/v1/hadeeths/one/?language=ar&id=${pick.id}`)) as { hadeeth?: string; explanation?: string; grade?: string } | null;
    if (!one?.hadeeth || !one?.explanation) continue;
    const exp = one.explanation.split('.')[0]?.trim().slice(0, 140) || one.explanation.slice(0, 140);
    const dist = arr.filter((x) => x.id !== pick.id).slice(0, 3).map((x) => x.title.trim().slice(0, 135));
    if (dist.length === 3) out.push(shuffleItem({ id: `he_${pick.id}_${nonce}_${k}`, category: aqOnly ? 'aqeedah_fiqh' : 'verify_hadith', mode: 'verify', tier: 'team', levelLabelAr: aqOnly ? `${chosen.title} 🌐` : 'موسوعة الحديث 🌐', sceneType: 'shield', promptAr: `في ضوء هذا الحديث: «${one.hadeeth.slice(0, 155)}» — ما المعنى والهداية المستفادة؟`, options: [exp, ...dist], correctIndex: 0, referenceAr: `موسوعة الأحاديث النبوية — جمعية الدعوة بالربوة بالرياض (HadeethEnc.com) • ${one.grade ?? 'صحيح'}.` }, nonce + k + 9));
  }
  return out;
}

function buildSaudiKbQuestions(nonce: number, cat: QaCategoryId): MajalisQuestionItem[] {
  const kb = cat === 'aqeedah_fiqh' || cat === 'debates_hikmah' ? SAUDI_VERIFY_KB_ITEMS.filter((x) => x.category === 'shubuhat') : SAUDI_VERIFY_KB_ITEMS;
  return kb.slice(0, 3).map((x, i) => { const wrongs = SAUDI_VERIFY_KB_ITEMS.filter((y) => y.id !== x.id).sort(() => Math.random() - 0.5).slice(0, 3).map((y) => y.summaryVerdictAr.slice(0, 125)); return shuffleItem({ id: `kb_${x.id}_${nonce}_${i}`, category: cat === 'all' ? 'aqeedah_fiqh' : cat, mode: 'quiz', tier: 'team', levelLabelAr: x.subTopicAr, sceneType: 'balance', promptAr: `ما الحكم والتأصيل العلمي الصحيح في مسألة: ${x.questionOrTitleAr}؟`, options: [x.summaryVerdictAr.slice(0, 125), ...wrongs], correctIndex: 0, referenceAr: x.scholarRefAr }, nonce + i); });
}

export async function fetchDynamicQuestionsAsync(nonce: number, onlineEnabled: boolean, cat: QaCategoryId): Promise<{ items: MajalisQuestionItem[]; isOnline: boolean }> {
  const aqOnly = cat === 'aqeedah_fiqh';
  if (onlineEnabled && (cat === 'all' || aqOnly || cat === 'quran_aqeedah' || cat === 'verify_hadith')) {
    const [qe, he] = await Promise.allSettled([fetchQuranEncBatch(nonce, aqOnly), fetchHadeethEncBatch(nonce, aqOnly)]);
    const live = [...(qe.status === 'fulfilled' ? qe.value : []), ...(he.status === 'fulfilled' ? he.value : [])];
    if (live.length > 0) return { items: [...live, ...buildSaudiKbQuestions(nonce, cat)], isOnline: true };
  }
  try {
    const pool = aqOnly ? AQEEDAH_SURAHS : ALL_SURAHS; const sNum = pool[Math.floor(Math.random() * pool.length)];
    const ayahs = await getSurahAyahs(sNum); const valid = ayahs.filter((a) => a.uthmaniText.length > 15 && a.uthmaniText.length < 130);
    if (valid.length > 0) { const pick = valid[Math.floor(Math.random() * valid.length)]; const meta = getSurahMeta(sNum); const others = ALL_SURAHS.filter((n) => n !== sNum).sort(() => Math.random() - 0.5).slice(0, 3).map((n) => getSurahMeta(n).name); return { items: [...buildSaudiKbQuestions(nonce, cat), shuffleItem({ id: `loc_${sNum}_${pick.ayah}_${nonce}`, category: aqOnly ? 'aqeedah_fiqh' : 'quran_aqeedah', mode: 'quiz', tier: 'beginner', levelLabelAr: 'توليد قرآني', sceneType: 'scroll', promptAr: `في أي سورة وردت هذه الآية: ﴿${pick.uthmaniText}﴾؟`, options: [meta.name, ...others], correctIndex: 0, referenceAr: `مصحف المدينة المنورة — ${meta.name}، آية ${pick.ayah}.` }, nonce)], isOnline: false }; }
  } catch {}
  return { items: buildSaudiKbQuestions(nonce, cat), isOnline: false };
}
