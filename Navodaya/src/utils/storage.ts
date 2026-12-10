import { BankQuestion, CustomQuestion, LanguageMode, StudentProfile, VocabWord } from '../types/vocab';
import { ALL_ADDITIONAL_WORDS, enrichVocabWord } from '../data/vocabDatabase';
import { TEXTBOOK_WORDS } from '../data/textbookWords';

export const STORAGE_KEY = 'wonder_world_vocab_master_v1';
export const BACKUP_KEY = 'wonder_world_vocab_master_backup_v1';

export interface PersistedStore {
  version: 2;
  languageMode: LanguageMode;
  darkMode: boolean;
  soundMuted: boolean;
  activeProfileId: string;
  profiles: StudentProfile[];
  textbookWords: VocabWord[];
  additionalWords: VocabWord[];
  studentWords: VocabWord[];
  customQuestions: CustomQuestion[];
  questionOverrides: Record<string, Partial<BankQuestion>>;
  deletedQuestionIds: string[];
}

export function getTodayIso(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createDefaultProfile(name = 'Aarav Sharma', studentClass = 'JNVST Class 9'): StudentProfile {
  const today = getTodayIso();
  return {
    id: `profile-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    studentClass,
    dailyGoal: 10,
    stars: 0,
    coins: 50,
    streakDays: 1,
    lastActiveDate: today,
    learnedWordIds: [],
    favouriteWordIds: [],
    weakWordIds: [],
    srs: {},
    examHistory: [],
    dailyActivity: {
      [today]: {
        date: today,
        wordsLearned: 0,
        quizzesCompleted: 0,
        gamesPlayed: 0,
        minutesStudied: 0,
        questionsAttempted: 0,
        correctAnswers: 0,
      },
    },
    badges: ['Wonder Explorer'],
    searchHistory: [],
    dailyChallengeCompletedDate: null,
    completedDailyQuestionIds: [],
    dailyMissedQuestionIds: [],
    topicStats: {},
  };
}

export interface BadgeDef {
  id: string;
  title: string;
  description: string;
  requirement: (p: StudentProfile) => boolean;
}

export const BADGE_DEFINITIONS: BadgeDef[] = [
  {
    id: 'Wonder Explorer',
    title: 'Wonder Explorer',
    description: 'Started your vocabulary journey with Wonder World.',
    requirement: () => true,
  },
  {
    id: 'First 5 Words',
    title: 'Word Starter',
    description: 'Mastered your first 5 vocabulary words.',
    requirement: (p) => p.learnedWordIds.length >= 5,
  },
  {
    id: 'Quarter Century',
    title: 'Rising Scholar',
    description: 'Mastered 25 vocabulary words.',
    requirement: (p) => p.learnedWordIds.length >= 25,
  },
  {
    id: 'Chapter Champion',
    title: 'Chapter 11 Champion',
    description: 'Mastered 50 or more vocabulary words.',
    requirement: (p) => p.learnedWordIds.length >= 50,
  },
  {
    id: 'Century Scholar',
    title: 'Century Master',
    description: 'Mastered 100 or more unique vocabulary words.',
    requirement: (p) => p.learnedWordIds.length >= 100,
  },
  {
    id: 'Quiz Ace',
    title: 'Exam Ace',
    description: 'Scored 80% or higher on a Practice Test or Exam.',
    requirement: (p) => p.examHistory.some((e) => e.percentage >= 80),
  },
  {
    id: 'Daily Hero',
    title: 'Daily Challenger',
    description: 'Completed a Daily Vocabulary Challenge.',
    requirement: (p) => Boolean(p.dailyChallengeCompletedDate),
  },
  {
    id: 'Streak Warrior',
    title: '7-Day Streak Warrior',
    description: 'Maintained a 7-day learning streak.',
    requirement: (p) => p.streakDays >= 7,
  },
  {
    id: 'Star Collector',
    title: 'Star Collector',
    description: 'Earned 100 or more learning stars.',
    requirement: (p) => p.stars >= 100,
  },
];

export function evaluateBadges(profile: StudentProfile): string[] {
  const unlocked = new Set(profile.badges);
  for (const b of BADGE_DEFINITIONS) {
    if (b.requirement(profile)) {
      unlocked.add(b.id);
    }
  }
  return Array.from(unlocked);
}

export function updateStreak(profile: StudentProfile, today: string = getTodayIso()): StudentProfile {
  if (profile.lastActiveDate === today) return profile;
  const last = new Date(`${profile.lastActiveDate}T00:00:00`);
  const curr = new Date(`${today}T00:00:00`);
  const diffDays = Math.round((curr.getTime() - last.getTime()) / (1000 * 60 * 60 * 24));
  const nextStreak = diffDays === 1 ? profile.streakDays + 1 : 1;
  return {
    ...profile,
    streakDays: nextStreak,
    lastActiveDate: today,
  };
}

function hydrateProfileDefaults(p: StudentProfile): StudentProfile {
  return updateStreak({
    ...p,
    completedDailyQuestionIds: Array.isArray(p.completedDailyQuestionIds) ? p.completedDailyQuestionIds : [],
    dailyMissedQuestionIds: Array.isArray(p.dailyMissedQuestionIds) ? p.dailyMissedQuestionIds : [],
    topicStats: p.topicStats && typeof p.topicStats === 'object' ? p.topicStats : {},
  });
}

export function createInitialStore(): PersistedStore {
  const defaultProfile = createDefaultProfile();
  return {
    version: 2,
    languageMode: 'both',
    darkMode: false,
    soundMuted: false,
    activeProfileId: defaultProfile.id,
    profiles: [defaultProfile],
    textbookWords: TEXTBOOK_WORDS.map((w, i) => enrichVocabWord(w, i)),
    additionalWords: ALL_ADDITIONAL_WORDS.map((w, i) => enrichVocabWord(w, i + TEXTBOOK_WORDS.length)),
    studentWords: [],
    customQuestions: [],
    questionOverrides: {},
    deletedQuestionIds: [],
  };
}

export function mergeSeededWordsSafe(saved: VocabWord[] | undefined, defaults: VocabWord[]): VocabWord[] {
  if (!Array.isArray(saved) || saved.length === 0) return defaults;
  const seenKeys = new Set(saved.map((w) => w.word.trim().toLowerCase()));
  const seenIds = new Set(saved.map((w) => w.id));
  const merged = saved.map((w, i) => enrichVocabWord(w, i));
  for (const item of defaults) {
    const key = item.word.trim().toLowerCase();
    if (!seenIds.has(item.id) && !seenKeys.has(key)) {
      merged.push(item);
      seenIds.add(item.id);
      seenKeys.add(key);
    }
  }
  return merged;
}

export function loadPersistedStore(): PersistedStore {
  if (typeof window === 'undefined') return createInitialStore();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialStore();

    // Preserve a pre-migration backup snapshot before upgrading V1 data to V2
    const parsed = JSON.parse(raw) as Partial<PersistedStore & { version?: number }>;
    if ((parsed.version ?? 1) < 2 && !window.localStorage.getItem(BACKUP_KEY)) {
      try {
        window.localStorage.setItem(BACKUP_KEY, raw);
      } catch {
        // Ignore quota errors on backup snapshot
      }
    }

    const fallback = createInitialStore();
    const profiles =
      Array.isArray(parsed.profiles) && parsed.profiles.length > 0
        ? parsed.profiles.map((p) => hydrateProfileDefaults(p))
        : fallback.profiles;

    const activeProfileId = profiles.some((p) => p.id === parsed.activeProfileId)
      ? (parsed.activeProfileId as string)
      : profiles[0].id;

    return {
      version: 2,
      languageMode: parsed.languageMode ?? 'both',
      darkMode: Boolean(parsed.darkMode),
      soundMuted: Boolean(parsed.soundMuted),
      activeProfileId,
      profiles,
      textbookWords: mergeSeededWordsSafe(parsed.textbookWords, fallback.textbookWords),
      additionalWords: mergeSeededWordsSafe(parsed.additionalWords, fallback.additionalWords),
      studentWords: Array.isArray(parsed.studentWords) ? parsed.studentWords.map((w, i) => enrichVocabWord(w, i)) : [],
      customQuestions: Array.isArray(parsed.customQuestions) ? parsed.customQuestions : [],
      questionOverrides:
        parsed.questionOverrides && typeof parsed.questionOverrides === 'object' ? parsed.questionOverrides : {},
      deletedQuestionIds: Array.isArray(parsed.deletedQuestionIds) ? parsed.deletedQuestionIds : [],
    };
  } catch {
    return createInitialStore();
  }
}

export function savePersistedStore(store: PersistedStore): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
