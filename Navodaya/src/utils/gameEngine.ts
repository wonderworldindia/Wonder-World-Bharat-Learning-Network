import { VocabWord } from '../types/vocab';
import { createSeededRng, shuffleArray } from './quizEngine';

export interface MissingLetterRound {
  wordId: string;
  word: string;
  maskedDisplay: string;
  missingIndices: number[];
  hindiMeaning: string;
  hint: string;
  synonymHint: string;
}

export interface WordPuzzleRound {
  wordId: string;
  word: string;
  scrambled: string[];
  hindiMeaning: string;
  definition: string;
  hint: string;
}

export interface OddOneOutRound {
  wordId: string;
  anchorWord: string;
  anchorHindi: string;
  options: string[];
  oddWord: string;
  explanation: string;
}

export interface WordSortItem {
  id: string;
  text: string;
  bucket: 'synonym' | 'antonym';
}

export interface WordSortingRound {
  wordId: string;
  anchorWord: string;
  anchorHindi: string;
  definition: string;
  items: WordSortItem[];
}

export function buildMissingLetterRound(word: VocabWord, rng: () => number = Math.random): MissingLetterRound {
  const letters = word.word.toUpperCase().split('');
  const indices: number[] = [];
  // Keep first letter visible, hide 2-3 letters depending on length
  const hideCount = Math.min(3, Math.max(2, Math.floor(letters.length / 3)));
  const candidates = letters.map((_, idx) => idx).filter((idx) => idx > 0);
  const picked = shuffleArray(candidates, rng)
    .slice(0, hideCount)
    .sort((a, b) => a - b);
  indices.push(...picked);

  const maskedDisplay = letters
    .map((ch, idx) => (indices.includes(idx) ? '_' : ch))
    .join(' ');

  return {
    wordId: word.id,
    word: word.word.toUpperCase(),
    maskedDisplay,
    missingIndices: indices,
    hindiMeaning: word.hindiMeaning,
    hint: word.definition,
    synonymHint: word.synonyms[0]?.word ?? '',
  };
}

export function buildWordPuzzleRound(word: VocabWord, rng: () => number = Math.random): WordPuzzleRound {
  const upper = word.word.toUpperCase();
  const chars = upper.split('');
  let scrambled = shuffleArray(chars, rng);
  // Ensure scrambled differs from original when length > 1
  if (chars.length > 1 && scrambled.join('') === upper) {
    scrambled = [...chars.slice(1), chars[0]];
  }
  return {
    wordId: word.id,
    word: upper,
    scrambled,
    hindiMeaning: word.hindiMeaning,
    definition: word.definition,
    hint: `Starts with "${upper[0]}" · Synonym: ${word.synonyms[0]?.word ?? '—'}`,
  };
}

export function buildOddOneOutRound(word: VocabWord, allWords: VocabWord[], rng: () => number = Math.random): OddOneOutRound {
  // 3 synonyms (including up to 3 synonyms of target) + 1 antonym as the Odd One Out
  const syns = word.synonyms.map((s) => s.word).slice(0, 3);
  while (syns.length < 3) {
    syns.push(word.word);
  }
  const oddWord = word.antonyms[0]?.word ?? allWords.find((w) => w.id !== word.id)?.word ?? 'Opposite';
  const options = shuffleArray([...syns, oddWord], rng);
  return {
    wordId: word.id,
    anchorWord: word.word,
    anchorHindi: word.hindiMeaning,
    options,
    oddWord,
    explanation: `"${oddWord}" is an ANTONYM of "${word.word}", whereas ${syns.join(', ')} are SYNONYMS.`,
  };
}

export function buildWordSortingRound(word: VocabWord, rng: () => number = Math.random): WordSortingRound {
  const synItems: WordSortItem[] = word.synonyms.slice(0, 3).map((s, idx) => ({
    id: `${word.id}-s-${idx}`,
    text: s.word,
    bucket: 'synonym',
  }));
  const antItems: WordSortItem[] = word.antonyms.slice(0, 3).map((a, idx) => ({
    id: `${word.id}-a-${idx}`,
    text: a.word,
    bucket: 'antonym',
  }));
  return {
    wordId: word.id,
    anchorWord: word.word,
    anchorHindi: word.hindiMeaning,
    definition: word.definition,
    items: shuffleArray([...synItems, ...antItems], rng),
  };
}

export function getDailyChallengeSeed(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `wonder-world-daily-${y}-${m}-${d}`;
}

export function pickDailyChallengeWords(words: VocabWord[], count = 8, date: Date = new Date()): VocabWord[] {
  const rng = createSeededRng(getDailyChallengeSeed(date));
  return shuffleArray(words, rng).slice(0, Math.min(count, words.length));
}
