import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  GraduationCap,
  Layers,
  RotateCcw,
  Send,
  SlidersHorizontal,
  Target,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  BankQuestion,
  ClassLevelId,
  CompetitiveTrackId,
  CustomQuestion,
  DifficultyLevel,
  LanguageMode,
  MatchPairItem,
  PracticeModeId,
  PracticeQuestion,
  QuestionTopicId,
  VocabWord,
} from '../types/vocab';
import {
  bankQuestionToPracticeQuestion,
  CLASS_LEVEL_META,
  COMPETITIVE_TRACK_META,
  QUESTION_TOPICS,
  selectSmartTestQuestions,
} from '../data/questionBank';
import { generateMatchPairs, generatePracticeQuestions, shuffleArray } from '../utils/quizEngine';
import { soundFx } from '../utils/soundEffects';
import { voiceController } from '../utils/voiceController';

interface PracticeViewProps {
  words: VocabWord[];
  questionBank: BankQuestion[];
  customQuestions: CustomQuestion[];
  languageMode: LanguageMode;
  initialMode?: PracticeModeId | null;
  initialTopic?: QuestionTopicId | null;
  onClearInitialMode?: () => void;
  onFinishPractice: (payload: {
    mode: PracticeModeId | 'smart-test';
    title: string;
    totalQuestions: number;
    correctCount: number;
    weakWordIds: string[];
    topicBreakdown?: Record<string, { attempted: number; correct: number }>;
  }) => void;
}

const PRACTICE_MODES: { id: PracticeModeId; title: string; hindi: string; desc: string }[] = [
  { id: 'mcq', title: '1. Multiple Choice Questions', hindi: 'बहुविकल्पीय प्रश्न', desc: 'Choose the accurate English definition for each word.' },
  { id: 'fill-blank', title: '2. Fill in the Blanks', hindi: 'रिक्त स्थान भरें', desc: 'Select the right vocabulary word to fit the blank.' },
  { id: 'match', title: '3. Match the Following', hindi: 'सही मिलान करें', desc: 'Connect 5 vocabulary words to their correct meanings.' },
  { id: 'synonym', title: '4. Choose the Correct Synonym', hindi: 'सही समानार्थी चुनें', desc: 'Identify the closest similar-meaning word.' },
  { id: 'antonym', title: '5. Choose the Correct Antonym', hindi: 'सही विलोम चुनें', desc: 'Identify the exact opposite-meaning word.' },
  { id: 'incorrect-pair', title: '6. Find the Incorrect Pair', hindi: 'गलत जोड़ी पहचानें', desc: 'Spot the antonym pair hiding among synonym pairs.' },
  { id: 'sentence-completion', title: '7. Sentence Completion', hindi: 'वाक्य पूर्ण करें', desc: 'Complete meaningful exam sentences using context clues.' },
  { id: 'word-meaning', title: '8. Word Meaning Test', hindi: 'शब्द-अर्थ परीक्षण', desc: 'Match English textbook words with accurate Hindi meanings.' },
  { id: 'mixed', title: '9. Mixed Vocabulary Test', hindi: 'मिश्रित शब्दावली टेस्ट', desc: 'Balanced mix of all vocabulary question types without repeats.' },
];

type PracticeHubTab = 'generator' | 'class-bank' | 'classic';

export const PracticeView: React.FC<PracticeViewProps> = ({
  words,
  questionBank,
  customQuestions,
  languageMode,
  initialMode = null,
  initialTopic = null,
  onClearInitialMode,
  onFinishPractice,
}) => {
  const [hubTab, setHubTab] = useState<PracticeHubTab>('generator');
  const [activeMode, setActiveMode] = useState<PracticeModeId | 'smart-test' | null>(null);
  const [sessionTitle, setSessionTitle] = useState<string>('Practice Quiz');

  // Classic practice filters
  const [difficulty, setDifficulty] = useState<DifficultyLevel | 'all'>('all');
  const [questionCount, setQuestionCount] = useState<number>(10);

  // Smart Practice Test Generator settings
  const [smartClass, setSmartClass] = useState<ClassLevelId | 'all'>('all');
  const [smartTrack, setSmartTrack] = useState<CompetitiveTrackId | 'all'>('all');
  const [smartTopic, setSmartTopic] = useState<QuestionTopicId | 'all'>('all');
  const [smartDifficulty, setSmartDifficulty] = useState<DifficultyLevel | 'all'>('all');
  const [smartCount, setSmartCount] = useState<10 | 20 | 25 | 50 | 100>(20);
  const [smartTimeMinutes, setSmartTimeMinutes] = useState<number>(15);
  const [smartRunStyle, setSmartRunStyle] = useState<'practice' | 'exam'>('practice');

  // Session state
  const [questions, setQuestions] = useState<PracticeQuestion[]>([]);
  const [idx, setIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [examAnswers, setExamAnswers] = useState<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [missedWordIds, setMissedWordIds] = useState<string[]>([]);
  const [topicTracker, setTopicTracker] = useState<Record<string, { attempted: number; correct: number }>>({});
  const [completed, setCompleted] = useState(false);

  // Match the following state
  const [matchPairs, setMatchPairs] = useState<MatchPairItem[]>([]);
  const [matchRight, setMatchRight] = useState<{ id: string; text: string }[]>([]);
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [matchMistakes, setMatchMistakes] = useState(0);

  const classCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const q of questionBank) {
      map[q.classLevel] = (map[q.classLevel] || 0) + 1;
    }
    return map;
  }, [questionBank]);

  const trackCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const q of questionBank) {
      for (const tr of q.examTracks) {
        map[tr] = (map[tr] || 0) + 1;
      }
    }
    return map;
  }, [questionBank]);

  const resetSession = () => {
    setIdx(0);
    setSelectedOption(null);
    setExamAnswers({});
    setCorrectCount(0);
    setMissedWordIds([]);
    setTopicTracker({});
    setCompleted(false);
    setSelectedLeft(null);
    setMatchedIds([]);
    setMatchMistakes(0);
  };

  const launchSmartTest = (overrides?: {
    classLevel?: ClassLevelId | 'all';
    examTrack?: CompetitiveTrackId | 'all';
    topic?: QuestionTopicId | 'all';
    difficulty?: DifficultyLevel | 'all';
    count?: 10 | 20 | 25 | 50 | 100;
    timeMinutes?: number;
    runStyle?: 'practice' | 'exam';
    title?: string;
  }) => {
    const cls = overrides?.classLevel ?? smartClass;
    const trk = overrides?.examTrack ?? smartTrack;
    const top = overrides?.topic ?? smartTopic;
    const diff = overrides?.difficulty ?? smartDifficulty;
    const cnt = overrides?.count ?? smartCount;
    const mins = overrides?.timeMinutes ?? smartTimeMinutes;
    const style = overrides?.runStyle ?? smartRunStyle;

    const picked = selectSmartTestQuestions(questionBank, {
      classLevel: cls,
      examTrack: trk,
      topic: top,
      difficulty: diff,
      count: cnt,
    }).map(bankQuestionToPracticeQuestion);

    resetSession();
    setSmartRunStyle(style);
    setQuestions(picked);
    setActiveMode('smart-test');
    const topicLabel = top === 'all' ? 'All Topics' : QUESTION_TOPICS.find((t) => t.id === top)?.label ?? top;
    const scopeLabel = trk !== 'all' ? trk : cls !== 'all' ? cls : 'All Classes';
    setSessionTitle(overrides?.title ?? `Smart Test · ${scopeLabel} · ${topicLabel}`);
    setSecondsLeft(mins > 0 ? mins * 60 : null);
  };

  const launchMode = (mode: PracticeModeId) => {
    resetSession();
    setActiveMode(mode);
    setSmartRunStyle('practice');
    setSecondsLeft(null);
    const meta = PRACTICE_MODES.find((m) => m.id === mode);
    setSessionTitle(meta?.title ?? 'Practice Quiz');

    if (mode === 'match') {
      const pairs = generateMatchPairs(words, 5, 'synonym');
      setMatchPairs(pairs);
      setMatchRight(shuffleArray(pairs.map((p) => ({ id: p.id, text: `${p.match} (${p.hindiHint})` }))));
    } else {
      const qs = generatePracticeQuestions(words, mode, questionCount, {
        difficulty,
        customQuestions,
      });
      setQuestions(qs);
    }
  };

  useEffect(() => {
    if (initialTopic) {
      launchSmartTest({ topic: initialTopic, count: 10, runStyle: 'practice', timeMinutes: 10 });
      onClearInitialMode?.();
    } else if (initialMode) {
      launchMode(initialMode);
      onClearInitialMode?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialMode, initialTopic]);

  const finishExamStyleSmartTest = (finalAnswers: Record<string, string>) => {
    let correct = 0;
    const weakSet = new Set<string>();
    const breakdown: Record<string, { attempted: number; correct: number }> = {};

    for (const q of questions) {
      const tKey = q.topic ?? q.mode;
      if (!breakdown[tKey]) breakdown[tKey] = { attempted: 0, correct: 0 };
      const given = finalAnswers[q.id];
      if (given) breakdown[tKey].attempted += 1;
      if (given === q.correctAnswer) {
        correct += 1;
        breakdown[tKey].correct += 1;
      } else if (q.wordId !== 'CUSTOM') {
        weakSet.add(q.wordId);
      }
    }

    const weakArr = Array.from(weakSet);
    setCorrectCount(correct);
    setMissedWordIds(weakArr);
    setTopicTracker(breakdown);
    setCompleted(true);
    setSecondsLeft(null);
    soundFx.playCelebrate();
    onFinishPractice({
      mode: 'smart-test',
      title: sessionTitle,
      totalQuestions: questions.length,
      correctCount: correct,
      weakWordIds: weakArr,
      topicBreakdown: breakdown,
    });
  };

  // Optional countdown timer for Smart Test Generator
  useEffect(() => {
    if (!activeMode || completed || secondsLeft === null) return;
    if (secondsLeft <= 0) {
      if (smartRunStyle === 'exam') {
        finishExamStyleSmartTest(examAnswers);
      } else {
        setCompleted(true);
        soundFx.playCelebrate();
        onFinishPractice({
          mode: activeMode,
          title: sessionTitle,
          totalQuestions: questions.length,
          correctCount,
          weakWordIds: missedWordIds,
          topicBreakdown: topicTracker,
        });
      }
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => (s !== null ? Math.max(0, s - 1) : null));
    }, 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeMode, completed, secondsLeft]);

  const handleSelectOption = (option: string) => {
    const current = questions[idx];
    if (!current) return;

    if (activeMode === 'smart-test' && smartRunStyle === 'exam') {
      setExamAnswers((prev) => ({ ...prev, [current.id]: option }));
      return;
    }

    if (selectedOption !== null) return;
    setSelectedOption(option);
    const tKey = current.topic ?? current.mode;
    const ok = option === current.correctAnswer;
    setTopicTracker((prev) => {
      const cur = prev[tKey] ?? { attempted: 0, correct: 0 };
      return {
        ...prev,
        [tKey]: { attempted: cur.attempted + 1, correct: cur.correct + (ok ? 1 : 0) },
      };
    });

    if (ok) {
      soundFx.playCorrect();
      setCorrectCount((c) => c + 1);
    } else {
      soundFx.playWrong();
      if (current.wordId !== 'CUSTOM') {
        setMissedWordIds((prev) => Array.from(new Set([...prev, current.wordId])));
      }
    }
  };

  const handleNext = () => {
    if (idx + 1 >= questions.length) {
      if (activeMode === 'smart-test' && smartRunStyle === 'exam') {
        finishExamStyleSmartTest(examAnswers);
        return;
      }
      setCompleted(true);
      setSecondsLeft(null);
      soundFx.playCelebrate();
      onFinishPractice({
        mode: activeMode!,
        title: sessionTitle,
        totalQuestions: questions.length,
        correctCount,
        weakWordIds: missedWordIds,
        topicBreakdown: topicTracker,
      });
    } else {
      setIdx((i) => i + 1);
      setSelectedOption(null);
    }
  };

  const handleMatchRightTap = (rightId: string) => {
    if (!selectedLeft || matchedIds.includes(rightId)) return;
    if (selectedLeft === rightId) {
      soundFx.playCorrect();
      const next = [...matchedIds, rightId];
      setMatchedIds(next);
      setSelectedLeft(null);
      if (next.length >= matchPairs.length) {
        const finalScore = Math.max(1, matchPairs.length - Math.min(matchMistakes, matchPairs.length - 1));
        setCorrectCount(finalScore);
        setCompleted(true);
        soundFx.playCelebrate();
        onFinishPractice({
          mode: 'match',
          title: 'Match the Following',
          totalQuestions: matchPairs.length,
          correctCount: finalScore,
          weakWordIds: missedWordIds,
          topicBreakdown: { 'match-following': { attempted: matchPairs.length, correct: finalScore } },
        });
      }
    } else {
      soundFx.playWrong();
      setMatchMistakes((m) => m + 1);
      setMissedWordIds((prev) => Array.from(new Set([...prev, selectedLeft])));
      setSelectedLeft(null);
    }
  };

  const formatTimer = (sec: number) =>
    `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

  if (!activeMode) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              Practice Centre &amp; {questionBank.length.toLocaleString()}-Question Bank
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Smart Practice Test Generator, distinct Class 3–10 &amp; Entrance Banks, plus all 9 Classic Practice Modes.
            </p>
          </div>
          <div className="inline-flex rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1">
            {[
              { id: 'generator' as const, label: 'Smart Test Generator', icon: SlidersHorizontal },
              { id: 'class-bank' as const, label: 'Class & Exam Banks', icon: GraduationCap },
              { id: 'classic' as const, label: '9 Classic Modes', icon: Layers },
            ].map((t) => {
              const Icon = t.icon;
              const active = hubTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setHubTab(t.id)}
                  className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                    active
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" /> {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* TAB 1: SMART PRACTICE TEST GENERATOR */}
        {hubTab === 'generator' && (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h2 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">
                  Smart Practice Test Generator
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Randomly draws non-duplicate questions from the verified {questionBank.length.toLocaleString()}-question bank.
                </p>
              </div>
              <div className="text-xs font-bold text-blue-700 dark:text-blue-400 tabular-nums">
                10 Topics · Zero Duplicates · Bilingual Explanations
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <label className="space-y-1.5 block">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Class Level</span>
                <select
                  aria-label="Smart test class level"
                  value={smartClass}
                  onChange={(e) => {
                    setSmartClass(e.target.value as ClassLevelId | 'all');
                    setSmartTrack('all');
                  }}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm font-semibold text-slate-900 dark:text-white"
                >
                  <option value="all">All Classes (3–10)</option>
                  {CLASS_LEVEL_META.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} ({classCounts[c.id] || 0} Qs)
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1.5 block">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Competitive Entrance Track</span>
                <select
                  aria-label="Smart test competitive track"
                  value={smartTrack}
                  onChange={(e) => {
                    setSmartTrack(e.target.value as CompetitiveTrackId | 'all');
                    if (e.target.value !== 'all') setSmartClass('all');
                  }}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm font-semibold text-slate-900 dark:text-white"
                >
                  <option value="all">Any Track / General</option>
                  {COMPETITIVE_TRACK_META.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label} ({trackCounts[t.id] || 0} Qs)
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1.5 block">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Topic (A–J)</span>
                <select
                  aria-label="Smart test topic"
                  value={smartTopic}
                  onChange={(e) => setSmartTopic(e.target.value as QuestionTopicId | 'all')}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm font-semibold text-slate-900 dark:text-white"
                >
                  <option value="all">All 10 Topics Mixed (1,000+ Qs)</option>
                  {QUESTION_TOPICS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.code}. {t.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1.5 block">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Difficulty Level</span>
                <select
                  aria-label="Smart test difficulty"
                  value={smartDifficulty}
                  onChange={(e) => setSmartDifficulty(e.target.value as DifficultyLevel | 'all')}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm font-semibold text-slate-900 dark:text-white"
                >
                  <option value="all">All Difficulties</option>
                  <option value="basic">Basic (Class 3–5)</option>
                  <option value="intermediate">Intermediate (Class 6–8)</option>
                  <option value="advanced">Advanced (Class 9–10)</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-700 dark:text-slate-300">Number of Questions</div>
                <div className="flex flex-wrap gap-2">
                  {([10, 20, 25, 50, 100] as const).map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setSmartCount(cnt)}
                      className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold tabular-nums border ${
                        smartCount === cnt
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {cnt} Qs
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-700 dark:text-slate-300">Time Limit</div>
                <div className="flex flex-wrap gap-2">
                  {[0, 10, 15, 25, 45, 60].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setSmartTimeMinutes(mins)}
                      className={`min-h-[40px] px-3 rounded-xl text-xs font-bold tabular-nums border ${
                        smartTimeMinutes === mins
                          ? 'bg-violet-600 text-white border-violet-600'
                          : 'border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {mins === 0 ? 'No Timer' : `${mins}m`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-700 dark:text-slate-300">Session Mode</div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSmartRunStyle('practice')}
                    className={`min-h-[40px] px-3 rounded-xl text-xs font-bold border ${
                      smartRunStyle === 'practice'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    Practice Mode
                  </button>
                  <button
                    type="button"
                    onClick={() => setSmartRunStyle('exam')}
                    className={`min-h-[40px] px-3 rounded-xl text-xs font-bold border ${
                      smartRunStyle === 'exam'
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    Examination Mode
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-3 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {smartRunStyle === 'practice'
                  ? 'Practice Mode shows immediate bilingual explanations after every question.'
                  : 'Examination Mode lets you answer all questions under timer and grades on submission.'}
              </div>
              <button
                type="button"
                onClick={() => launchSmartTest()}
                className="min-h-[48px] px-7 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-xs"
              >
                Generate &amp; Start {smartCount}-Question Test →
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: CLASS-WISE & ENTRANCE QUESTION BANKS */}
        {hubTab === 'class-bank' && (
          <div className="space-y-6">
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
                  Class-Wise Question Collections (Class 3 to Class 10)
                </h2>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Unique non-duplicated collections per class
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {CLASS_LEVEL_META.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() =>
                      launchSmartTest({
                        classLevel: c.id,
                        examTrack: 'all',
                        topic: 'all',
                        difficulty: 'all',
                        count: 20,
                        timeMinutes: 15,
                        runStyle: 'practice',
                        title: c.title,
                      })
                    }
                    className="text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 hover:border-blue-500 transition-colors flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-blue-700 dark:text-blue-400">{c.badge}</span>
                      <span className="font-mono font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                        {classCounts[c.id] || 0} Qs
                      </span>
                    </div>
                    <div>
                      <div className="font-display font-bold text-sm text-slate-900 dark:text-white">{c.title}</div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{c.subtitle}</p>
                    </div>
                    <div className="text-xs font-bold text-blue-700 dark:text-blue-400">Practice 20 Qs →</div>
                  </button>
                ))}
              </div>
            </section>

            <section className="space-y-3">
              <h2 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
                Competitive Entrance Question Banks (JNVST · Sainik · Army · CBSE)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {COMPETITIVE_TRACK_META.map((tr) => (
                  <button
                    key={tr.id}
                    type="button"
                    onClick={() =>
                      launchSmartTest({
                        classLevel: 'all',
                        examTrack: tr.id,
                        topic: 'all',
                        difficulty: 'all',
                        count: 25,
                        timeMinutes: 20,
                        runStyle: 'practice',
                        title: tr.label,
                      })
                    }
                    className="text-left rounded-2xl bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 text-white p-5 hover:opacity-95 transition-opacity flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-center justify-between text-xs text-cyan-300 font-bold">
                      <span>ENTRANCE BANK</span>
                      <span className="tabular-nums">{trackCounts[tr.id] || 0} Verified Qs</span>
                    </div>
                    <div>
                      <div className="font-display text-base font-extrabold">{tr.label}</div>
                      <p className="text-xs text-slate-300 mt-1">{tr.desc}</p>
                    </div>
                    <div className="text-xs font-bold text-amber-300">Start 25-Q Practice Set →</div>
                  </button>
                ))}
              </div>
            </section>

            <section className="space-y-3">
              <h2 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
                10 Topic-Wise Practice Collections (A–J)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {QUESTION_TOPICS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() =>
                      launchSmartTest({
                        classLevel: 'all',
                        examTrack: 'all',
                        topic: t.id,
                        difficulty: 'all',
                        count: 20,
                        timeMinutes: 15,
                        runStyle: 'practice',
                        title: `${t.code}. ${t.label}`,
                      })
                    }
                    className="text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 hover:border-blue-500 transition-colors space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-violet-700 dark:text-violet-400">Section {t.code}</span>
                      <span className="font-mono text-slate-500 tabular-nums">
                        {questionBank.filter((q) => q.topic === t.id).length} Qs
                      </span>
                    </div>
                    <div className="font-display font-bold text-sm text-slate-900 dark:text-white">{t.label}</div>
                    <div className="font-hindi text-[11px] text-slate-500 dark:text-slate-400">{t.hindiLabel}</div>
                  </button>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* TAB 3: 9 CLASSIC PRACTICE MODES (Preserved V1 Feature) */}
        {hubTab === 'classic' && (
          <div className="space-y-4">
            <div className="flex items-center justify-end gap-2">
              <select
                aria-label="Practice difficulty"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as DifficultyLevel | 'all')}
                className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-semibold text-slate-800 dark:text-slate-200"
              >
                <option value="all">All Levels</option>
                <option value="basic">Basic</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
              <select
                aria-label="Number of practice questions"
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
                className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-semibold text-slate-800 dark:text-slate-200"
              >
                <option value={5}>5 Questions</option>
                <option value={10}>10 Questions</option>
                <option value={15}>15 Questions</option>
                <option value={20}>20 Questions</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {PRACTICE_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => launchMode(m.id)}
                  className="text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 hover:border-blue-500 transition-colors flex flex-col justify-between gap-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 font-hindi">{m.hindi}</span>
                    <Target className="w-4 h-4 text-violet-500" />
                  </div>
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">{m.title}</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{m.desc}</p>
                  </div>
                  <div className="text-xs font-semibold text-blue-700 dark:text-blue-400">Start Practice →</div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  const currentQ = questions[idx];
  const isExamStyle = activeMode === 'smart-test' && smartRunStyle === 'exam';

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            setActiveMode(null);
            setSecondsLeft(null);
          }}
          className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" /> Practice Hub
        </button>

        <div className="flex items-center gap-3 text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
          {secondsLeft !== null && !completed && (
            <span
              className={`px-3 py-1.5 rounded-xl font-mono font-bold inline-flex items-center gap-1 ${
                secondsLeft < 60
                  ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
              }`}
            >
              <Clock className="w-3.5 h-3.5" /> {formatTimer(secondsLeft)}
            </span>
          )}
          {!isExamStyle ? (
            <span>
              Score: <strong className="text-blue-700 dark:text-blue-400">{correctCount}</strong> /{' '}
              {activeMode === 'match' ? matchPairs.length : questions.length}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => finishExamStyleSmartTest(examAnswers)}
              className="min-h-[38px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" /> Submit ({Object.keys(examAnswers).length}/{questions.length})
            </button>
          )}
        </div>
      </div>

      {completed ? (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center space-y-5">
          <div className="text-xs font-bold text-blue-600 dark:text-blue-400">{sessionTitle}</div>
          <h2 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">Practice Completed</h2>
          <div className="font-display text-5xl font-extrabold text-blue-600 dark:text-blue-400 tabular-nums">
            {Math.round(
              (correctCount / Math.max(1, activeMode === 'match' ? matchPairs.length : questions.length)) * 100,
            )}
            %
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            You answered <strong>{correctCount}</strong> out of{' '}
            <strong>{activeMode === 'match' ? matchPairs.length : questions.length}</strong> accurately.
            {missedWordIds.length > 0
              ? ` ${missedWordIds.length} missed word(s) were automatically queued for Spaced Repetition & Analytics.`
              : ' Perfect accuracy!'}
          </p>

          {isExamStyle && questions.length > 0 && (
            <div className="text-left max-h-[340px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
              {questions.map((q, qIdx) => {
                const given = examAnswers[q.id];
                const ok = given === q.correctAnswer;
                return (
                  <div key={q.id} className="pt-2.5 first:pt-0 text-xs space-y-1">
                    <div className="font-bold text-slate-900 dark:text-white">
                      Q{qIdx + 1}. {q.prompt}
                    </div>
                    <div className="flex flex-wrap gap-4 font-hindi">
                      <span className={ok ? 'text-emerald-600 font-semibold' : 'text-rose-600 font-semibold'}>
                        Your Answer: {given || 'Unanswered'}
                      </span>
                      <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                        Correct: {q.correctAnswer}
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">{q.explanationEn}</p>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={() => (activeMode === 'smart-test' ? launchSmartTest() : launchMode(activeMode))}
              className="min-h-[44px] px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" /> New Non-Repeating Set
            </button>
            <button
              type="button"
              onClick={() => setActiveMode(null)}
              className="min-h-[44px] px-5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              Back to Practice Hub
            </button>
          </div>
        </div>
      ) : activeMode === 'match' ? (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-5">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Match the Following — Tap a Word, Then Its Synonym &amp; Hindi Meaning
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2.5">
              {matchPairs.map((p) => {
                const done = matchedIds.includes(p.id);
                const picked = selectedLeft === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={done}
                    onClick={() => setSelectedLeft(p.id)}
                    className={`w-full min-h-[48px] px-4 rounded-xl border text-left text-sm font-bold ${
                      done
                        ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400'
                        : picked
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white'
                    }`}
                  >
                    {p.word} {done ? '✓' : ''}
                  </button>
                );
              })}
            </div>
            <div className="space-y-2.5">
              {matchRight.map((r) => {
                const done = matchedIds.includes(r.id);
                return (
                  <button
                    key={r.id}
                    type="button"
                    disabled={done}
                    onClick={() => handleMatchRightTap(r.id)}
                    className={`w-full min-h-[48px] px-4 rounded-xl border text-left text-sm font-medium font-hindi ${
                      done
                        ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-blue-500'
                    }`}
                  >
                    {r.text} {done ? '✓' : ''}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : currentQ ? (
        <section className="relative overflow-hidden rounded-[28px] border border-[#e5d8f7] dark:border-[#513b70] bg-white dark:bg-[#1b1230] p-5 sm:p-8 space-y-6 shadow-[0_12px_36px_rgba(76,29,149,0.08)] dark:shadow-[0_18px_55px_rgba(0,0,0,0.28)]">
          <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#a981e8] via-[#8b5bd6] to-[#ff5b46]" />
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="inline-flex items-center rounded-full bg-[#f3eaff] dark:bg-[#302044] px-3.5 py-2 text-xs font-bold text-[#5b3299] dark:text-[#d9c4ff]">
              {sessionTitle} · Question {idx + 1} of {questions.length}
              {currentQ.classLevel ? ` · ${currentQ.classLevel}` : ''}
            </span>
            <button
              type="button"
              onClick={() => voiceController.speak(currentQ.targetWord, 'en')}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[#d7c0ff] dark:border-[#594276] bg-white dark:bg-[#2b1d40] px-4 text-sm font-bold text-[#6d35c5] dark:text-[#d9c4ff] hover:bg-[#f8f3ff] dark:hover:bg-[#38264f] transition-colors"
            >
              <Volume2 className="w-4 h-4" /> Pronounce
            </button>
          </div>

          <div className="space-y-2">
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#211342] dark:text-[#fffaff] leading-snug">
              {currentQ.prompt}
            </h2>
            {languageMode !== 'en' && currentQ.promptHindi && (
              <p className="font-hindi text-base leading-relaxed text-[#78688d] dark:text-[#c5b3df]">{currentQ.promptHindi}</p>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-[#78688d] dark:text-[#b9a7d4]">
            <span className="h-px flex-1 bg-[#eadcff] dark:bg-[#49345f]" />
            Select one answer
            <span className="h-px flex-1 bg-[#eadcff] dark:bg-[#49345f]" />
          </div>

          <div className="grid grid-cols-1 gap-3">
            {currentQ.options.map((option, optIdx) => {
              const letter = String.fromCharCode(65 + optIdx);
              const isSelected = isExamStyle ? examAnswers[currentQ.id] === option : selectedOption === option;
              const isCorrect = option === currentQ.correctAnswer;
              let btnStyle =
                'border-[#e5d8f7] dark:border-[#594276] bg-[#f8f3ff] dark:bg-[#302044] hover:border-[#8b5bd6] dark:hover:border-[#a981e8] text-[#211342] dark:text-[#fffaff] hover:shadow-md';
              if (isExamStyle) {
                if (isSelected) {
                  btnStyle = 'border-[#8b5bd6] bg-[#eadcff] dark:bg-[#49316a] text-[#4c1d95] dark:text-[#f3eaff] ring-2 ring-[#d7c0ff] dark:ring-[#8b5bd6]';
                }
              } else if (selectedOption !== null) {
                if (isCorrect) {
                  btnStyle =
                    'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200';
                } else if (isSelected) {
                  btnStyle = 'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-900 dark:text-rose-200';
                } else {
                  btnStyle = 'border-[#e5d8f7] dark:border-[#49345f] bg-[#f8f3ff] dark:bg-[#281a39] opacity-55 text-[#78688d] dark:text-[#b9a7d4]';
                }
              }

              return (
                <button
                  key={option}
                  type="button"
                  disabled={!isExamStyle && selectedOption !== null}
                  onClick={() => handleSelectOption(option)}
                  className={`group w-full min-h-[62px] px-4 sm:px-5 py-3.5 rounded-2xl border-2 text-left text-base font-semibold font-hindi flex items-center justify-between gap-3 transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a981e8] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#1b1230] ${btnStyle}`}
                >
                  <span className="flex items-center gap-3">
                    <strong className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/80 dark:bg-[#211532] font-mono text-sm text-[#6d35c5] dark:text-[#d9c4ff] shadow-sm">{letter}</strong>
                    <span>{option}</span>
                  </span>
                  {!isExamStyle && selectedOption !== null && isCorrect && (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  )}
                  {!isExamStyle && selectedOption !== null && isSelected && !isCorrect && (
                    <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {isExamStyle ? (
            <div className="pt-3 flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => setIdx((i) => Math.max(0, i - 1))}
                className="min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 disabled:opacity-40 text-xs font-bold text-slate-700 dark:text-slate-200"
              >
                ← Previous
              </button>
              <button
                type="button"
                onClick={handleNext}
                className="min-h-[42px] px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
              >
                {idx + 1 >= questions.length ? 'Submit & Grade Test' : 'Next Question →'}
              </button>
            </div>
          ) : (
            selectedOption !== null && (
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-4 space-y-2">
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  {selectedOption === currentQ.correctAnswer ? 'Correct Answer!' : 'Explanation'}
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-200">{currentQ.explanationEn}</p>
                <p className="font-hindi text-sm text-blue-700 dark:text-blue-400">{currentQ.explanationHi}</p>
                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={handleNext}
                    className="min-h-[44px] px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
                  >
                    {idx + 1 >= questions.length ? 'Finish Practice' : 'Next Question →'}
                  </button>
                </div>
              </div>
            )
          )}
        </section>
      ) : null}
    </div>
  );
};
