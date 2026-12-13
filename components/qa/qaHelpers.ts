import { MAJALIS_QUESTIONS_BANK, type MajalisQuestionItem, type QaCategoryId } from '@/data/majalisQuestionBank';

export interface ShuffledQuestion {
  item: MajalisQuestionItem;
  options: readonly string[];
  correctIndex: number;
}

export function getCategoryCount(cat: QaCategoryId): number {
  return cat === 'all' ? MAJALIS_QUESTIONS_BANK.length : MAJALIS_QUESTIONS_BANK.filter((q) => q.category === cat).length;
}

export function buildSmartRound(cat: QaCategoryId, count: number, nonce: number, seenIds: readonly string[]): ShuffledQuestion[] {
  const pool = cat === 'all' ? [...MAJALIS_QUESTIONS_BANK] : MAJALIS_QUESTIONS_BANK.filter((q) => q.category === cat);
  const seen = new Set(seenIds);
  const fresh = pool.filter((q) => !seen.has(q.id));
  const old = pool.filter((q) => seen.has(q.id));
  const ordered = [...fresh, ...old];
  const n = Math.min(count, ordered.length);
  const off = ordered.length > 0 ? (nonce * 3) % ordered.length : 0;
  const picked = Array.from({ length: n }, (_, i) => ordered[(off + i) % ordered.length]);
  return picked.map((item, qIdx) => {
    const idxs = item.options.map((_, i) => i);
    for (let i = idxs.length - 1; i > 0; i--) {
      const j = (nonce * 17 + qIdx * 13 + i * 7 + item.id.length) % (i + 1);
      const tmp = idxs[i]; idxs[i] = idxs[j]; idxs[j] = tmp;
    }
    return { item, options: idxs.map((i) => item.options[i]), correctIndex: idxs.indexOf(item.correctIndex) };
  });
}
