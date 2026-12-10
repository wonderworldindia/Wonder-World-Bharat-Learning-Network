import { SRSRecord, VocabWord } from '../types/vocab';

export type SRSQuality = 'again' | 'hard' | 'good' | 'easy';

export function createInitialSRS(wordId: string): SRSRecord {
  return {
    wordId,
    status: 'new',
    intervalDays: 0,
    easeFactor: 2.5,
    repetitions: 0,
    correctCount: 0,
    wrongCount: 0,
    lastReviewedAt: null,
    nextReviewAt: null,
  };
}

export function updateSRSRecord(
  existing: SRSRecord | undefined,
  wordId: string,
  quality: SRSQuality,
  now: Date = new Date(),
): SRSRecord {
  const prev = existing ?? createInitialSRS(wordId);
  const nowIso = now.toISOString();

  if (quality === 'again') {
    // Wrong answer: bring word immediately back into practice
    const nextDate = new Date(now.getTime() + 10 * 60 * 1000); // 10 minutes
    return {
      ...prev,
      status: 'learning',
      intervalDays: 0,
      repetitions: 0,
      easeFactor: Math.max(1.3, Number((prev.easeFactor - 0.2).toFixed(2))),
      wrongCount: prev.wrongCount + 1,
      lastReviewedAt: nowIso,
      nextReviewAt: nextDate.toISOString(),
    };
  }

  const nextReps = prev.repetitions + 1;
  let nextInterval: number;
  let nextEase = prev.easeFactor;

  if (quality === 'hard') {
    nextInterval = prev.intervalDays <= 0 ? 1 : Math.max(1, Math.round(prev.intervalDays * 1.2));
    nextEase = Math.max(1.3, Number((prev.easeFactor - 0.1).toFixed(2)));
  } else if (quality === 'good') {
    if (nextReps === 1) nextInterval = 1;
    else if (nextReps === 2) nextInterval = 3;
    else nextInterval = Math.round(Math.max(3, prev.intervalDays) * prev.easeFactor);
  } else {
    // easy
    if (nextReps === 1) nextInterval = 3;
    else if (nextReps === 2) nextInterval = 7;
    else nextInterval = Math.round(Math.max(4, prev.intervalDays) * (prev.easeFactor + 0.25));
    nextEase = Math.min(3.0, Number((prev.easeFactor + 0.15).toFixed(2)));
  }

  const nextDate = new Date(now.getTime() + nextInterval * 24 * 60 * 60 * 1000);
  const status = nextReps >= 2 || quality === 'easy' ? 'learned' : 'review';

  return {
    ...prev,
    status,
    intervalDays: nextInterval,
    easeFactor: nextEase,
    repetitions: nextReps,
    correctCount: prev.correctCount + 1,
    lastReviewedAt: nowIso,
    nextReviewAt: nextDate.toISOString(),
  };
}

export function isWordDueForReview(record: SRSRecord | undefined, now: Date = new Date()): boolean {
  if (!record || !record.nextReviewAt) return true;
  return new Date(record.nextReviewAt).getTime() <= now.getTime();
}

export function buildRevisionQueue(
  words: VocabWord[],
  srsMap: Record<string, SRSRecord>,
  weakWordIds: string[],
  limit = 15,
  now: Date = new Date(),
): VocabWord[] {
  const weakSet = new Set(weakWordIds);

  const scored = words.map((w) => {
    const rec = srsMap[w.id];
    let priority = 0;

    // Difficult / weak words repeat most frequently
    if (weakSet.has(w.id)) priority += 100;
    if (rec && rec.wrongCount > rec.correctCount) priority += 80;
    if (rec && rec.status === 'learning') priority += 70;

    // Due for spaced repetition review
    if (rec && rec.nextReviewAt && isWordDueForReview(rec, now)) priority += 55;

    // New words introduced steadily
    if (!rec || rec.status === 'new') priority += 40;

    // Learned words not yet due get low priority
    if (rec && rec.status === 'learned' && !isWordDueForReview(rec, now)) priority += 5;

    return { word: w, priority };
  });

  scored.sort((a, b) => b.priority - a.priority);
  return scored.slice(0, Math.min(limit, scored.length)).map((s) => s.word);
}
