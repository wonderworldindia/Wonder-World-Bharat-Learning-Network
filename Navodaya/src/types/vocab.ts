export type LanguageMode = 'en' | 'hi' | 'both';

export type DifficultyLevel = 'basic' | 'intermediate' | 'advanced';

export type SourceCategory = 'textbook' | 'additional' | 'student';

export type LearningStatus = 'new' | 'learning' | 'review' | 'learned';

export type PartOfSpeech =
  | 'Noun'
  | 'Verb'
  | 'Adjective'
  | 'Adverb'
  | 'Noun / Verb'
  | 'Verb / Noun'
  | 'Adjective / Noun'
  | 'Adjective / Verb'
  | 'Verb / Adjective'
  | 'Noun / Adjective'
  | 'Adverb / Adjective'
  | 'Adjective / Adverb'
  | 'Noun / Pronoun';

export type WordCategory =
  | 'Emotions & Character'
  | 'Strength & Courage'
  | 'Mind & Wisdom'
  | 'Action & Effort'
  | 'Wealth & Quantity'
  | 'Quality & Description'
  | 'Social & Conflict';

export interface WordTerm {
  word: string;
  meaning: string;
}

export type ClassLevelId =
  | 'Class 3'
  | 'Class 4'
  | 'Class 5'
  | 'Class 6'
  | 'Class 7'
  | 'Class 8'
  | 'Class 9'
  | 'Class 10';

export type CompetitiveTrackId =
  | 'JNVST Class 6'
  | 'JNVST Class 9'
  | 'Sainik School'
  | 'Army School'
  | 'CBSE Class 9–10';

export type QuestionTopicId =
  | 'synonyms-mcq'
  | 'antonyms-mcq'
  | 'word-meaning'
  | 'fill-blanks'
  | 'match-following'
  | 'sentence-completion'
  | 'odd-one-out'
  | 'correct-word'
  | 'spelling-vocab'
  | 'advanced-mixed';

export interface VocabWord {
  id: string;
  word: string;
  hindiMeaning: string;
  synonyms: WordTerm[];
  antonyms: WordTerm[];
  pronunciation: string;
  partOfSpeech: PartOfSpeech;
  definition: string;
  exampleSentence: string;
  exampleHindi: string;
  secondExampleSentence?: string;
  secondExampleHindi?: string;
  hindiExplanation: string;
  memoryTrick: string;
  relatedWords: string[];
  difficulty: DifficultyLevel;
  category: WordCategory;
  classLevel?: ClassLevelId;
  examTracks?: CompetitiveTrackId[];
  sourceType: SourceCategory;
  sourceReference: string;
  needsVerification?: boolean;
}

export interface SRSRecord {
  wordId: string;
  status: LearningStatus;
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  correctCount: number;
  wrongCount: number;
  lastReviewedAt: string | null;
  nextReviewAt: string | null;
}

export type PracticeModeId =
  | 'mcq'
  | 'fill-blank'
  | 'match'
  | 'synonym'
  | 'antonym'
  | 'incorrect-pair'
  | 'sentence-completion'
  | 'word-meaning'
  | 'mixed';

export interface PracticeQuestion {
  id: string;
  wordId: string;
  mode: PracticeModeId;
  topic?: QuestionTopicId;
  classLevel?: ClassLevelId;
  examTracks?: CompetitiveTrackId[];
  prompt: string;
  promptHindi?: string;
  targetWord: string;
  options: string[];
  correctAnswer: string;
  explanationEn: string;
  explanationHi: string;
  difficulty: DifficultyLevel;
  category: WordCategory;
}

export interface BankQuestion {
  id: string;
  wordId: string;
  targetWord: string;
  topic: QuestionTopicId;
  topicLabel: string;
  classLevel: ClassLevelId;
  examTracks: CompetitiveTrackId[];
  difficulty: DifficultyLevel;
  category: WordCategory;
  prompt: string;
  promptHindi: string;
  options: [string, string, string, string];
  correctAnswer: string;
  explanationEn: string;
  explanationHi: string;
  isCustom?: boolean;
}

export interface MatchPairItem {
  id: string;
  word: string;
  match: string;
  hindiHint: string;
}

export interface CustomQuestion {
  id: string;
  wordId?: string;
  prompt: string;
  promptHindi?: string;
  options: [string, string, string, string];
  correctAnswer: string;
  explanationEn: string;
  explanationHi: string;
  difficulty: DifficultyLevel;
  topic?: QuestionTopicId;
  classLevel?: ClassLevelId;
  examTracks?: CompetitiveTrackId[];
}

export type ExamLevel =
  | 'basic'
  | 'intermediate'
  | 'advanced'
  | 'jnvst-6'
  | 'jnvst-9'
  | 'sainik'
  | 'army'
  | 'cbse-9-10';

export interface ExamConfig {
  level: ExamLevel;
  questionCount: 10 | 20 | 25 | 30 | 50 | 100;
  timeLimitMinutes: number;
  classFilter?: ClassLevelId | 'all';
  topicFilter?: QuestionTopicId | 'all';
}

export interface ExamAttemptRecord {
  id: string;
  date: string;
  title: string;
  level: ExamLevel | PracticeModeId | QuestionTopicId | 'smart-test' | 'daily-challenge';
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  percentage: number;
  timeSpentSeconds: number;
  weakWordIds: string[];
  topicBreakdown?: Record<string, { attempted: number; correct: number }>;
}

export interface DailyActivity {
  date: string; // YYYY-MM-DD
  wordsLearned: number;
  quizzesCompleted: number;
  gamesPlayed: number;
  minutesStudied: number;
  questionsAttempted?: number;
  correctAnswers?: number;
}

export interface TopicPerformance {
  attempted: number;
  correct: number;
}

export interface StudentProfile {
  id: string;
  name: string;
  studentClass: string;
  dailyGoal: number;
  stars: number;
  coins: number;
  streakDays: number;
  lastActiveDate: string;
  learnedWordIds: string[];
  favouriteWordIds: string[];
  weakWordIds: string[];
  srs: Record<string, SRSRecord>;
  examHistory: ExamAttemptRecord[];
  dailyActivity: Record<string, DailyActivity>;
  badges: string[];
  searchHistory: string[];
  dailyChallengeCompletedDate: string | null;
  completedDailyQuestionIds?: string[];
  dailyMissedQuestionIds?: string[];
  topicStats?: Record<string, TopicPerformance>;
}

export type ViewId =
  | 'dashboard'
  | 'studio'
  | 'explorer'
  | 'games'
  | 'practice'
  | 'exam'
  | 'tutor'
  | 'video-lessons'
  | 'tools'
  | 'teacher'
  | 'parent';

export type SmartMethodId =
  | 'learn-repeat'
  | 'flashcards'
  | 'listen-remember'
  | 'read-understand'
  | 'picture-association'
  | 'word-family'
  | 'context-learning'
  | 'daily-revision'
  | 'spaced-repetition'
  | 'active-recall';

export type GameId =
  | 'synonym-match'
  | 'antonym-match'
  | 'word-to-meaning'
  | 'meaning-to-word'
  | 'missing-letters'
  | 'word-puzzle'
  | 'odd-one-out'
  | 'word-sorting'
  | 'speed-challenge'
  | 'daily-challenge';
