import React, { useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Flag,
  GraduationCap,
  Printer,
  RotateCcw,
  Send,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  BankQuestion,
  CompetitiveTrackId,
  CustomQuestion,
  ExamAttemptRecord,
  ExamConfig,
  ExamLevel,
  PracticeQuestion,
  StudentProfile,
  VocabWord,
} from '../types/vocab';
import { bankQuestionToPracticeQuestion, selectSmartTestQuestions } from '../data/questionBank';
import { evaluateExamResponses, ExamEvaluation, generateExamPaper, getExamLevelLabel } from '../utils/quizEngine';
import { soundFx } from '../utils/soundEffects';

interface ExamViewProps {
  words: VocabWord[];
  questionBank: BankQuestion[];
  customQuestions: CustomQuestion[];
  profile: StudentProfile;
  onSaveExamResult: (attempt: ExamAttemptRecord) => void;
}

const COMPETITIVE_PRESETS: {
  id: ExamLevel;
  track: CompetitiveTrackId;
  title: string;
  subtitle: string;
  badge: string;
  defaultCount: 25 | 30 | 50;
  defaultMinutes: number;
}[] = [
  {
    id: 'jnvst-6',
    track: 'JNVST Class 6',
    title: '1. JNVST Class 6 Mock Test',
    subtitle: 'Navodaya Vidyalaya Class 6 entrance synonyms, antonyms, spelling & comprehension',
    badge: 'JNVST VI',
    defaultCount: 25,
    defaultMinutes: 25,
  },
  {
    id: 'jnvst-9',
    track: 'JNVST Class 9',
    title: '2. JNVST Class 9 Mock Test',
    subtitle: 'Chapter 11 & Navodaya Class 9 entrance vocabulary mastery examination',
    badge: 'JNVST IX',
    defaultCount: 30,
    defaultMinutes: 30,
  },
  {
    id: 'sainik',
    track: 'Sainik School',
    title: '3. Sainik School Mock Test',
    subtitle: 'AISSEE English language section — synonyms, antonyms, fill blanks & usage',
    badge: 'AISSEE',
    defaultCount: 30,
    defaultMinutes: 30,
  },
  {
    id: 'army',
    track: 'Army School',
    title: '4. Army School Mock Test',
    subtitle: 'Rashtriya Military & Army Public School English vocabulary paper',
    badge: 'ARMY SCHOOL',
    defaultCount: 30,
    defaultMinutes: 30,
  },
  {
    id: 'cbse-9-10',
    track: 'CBSE Class 9–10',
    title: '5. CBSE Class 9–10 Vocabulary Test',
    subtitle: 'High-precision CBSE board & Olympiad English vocabulary assessment',
    badge: 'CBSE BOARD',
    defaultCount: 25,
    defaultMinutes: 25,
  },
];

export const ExamView: React.FC<ExamViewProps> = ({
  words,
  questionBank,
  customQuestions,
  profile,
  onSaveExamResult,
}) => {
  const [phase, setPhase] = useState<'setup' | 'instructions' | 'running' | 'results'>('setup');
  const [config, setConfig] = useState<ExamConfig>({
    level: 'jnvst-9',
    questionCount: 25,
    timeLimitMinutes: 25,
  });

  const [questions, setQuestions] = useState<PracticeQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [markedForReview, setMarkedForReview] = useState<string[]>([]);
  const [secondsLeft, setSecondsLeft] = useState(1500);
  const [evaluation, setEvaluation] = useState<ExamEvaluation | null>(null);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);

  const openInstructions = (customCfg?: ExamConfig) => {
    if (customCfg) setConfig(customCfg);
    setPhase('instructions');
  };

  const startExam = (customCfg?: ExamConfig) => {
    const activeCfg = customCfg ?? config;
    setConfig(activeCfg);

    let paper: PracticeQuestion[] = [];
    const preset = COMPETITIVE_PRESETS.find((p) => p.id === activeCfg.level);
    if (questionBank.length >= 50) {
      if (preset) {
        paper = selectSmartTestQuestions(questionBank, {
          examTrack: preset.track,
          count: activeCfg.questionCount,
        }).map(bankQuestionToPracticeQuestion);
      } else {
        const diff =
          activeCfg.level === 'basic' || activeCfg.level === 'intermediate' || activeCfg.level === 'advanced'
            ? activeCfg.level
            : 'all';
        paper = selectSmartTestQuestions(questionBank, {
          difficulty: diff,
          count: activeCfg.questionCount,
        }).map(bankQuestionToPracticeQuestion);
      }
    } else {
      paper = generateExamPaper(words, activeCfg, customQuestions);
    }

    setQuestions(paper);
    setCurrentIdx(0);
    setAnswers({});
    setMarkedForReview([]);
    setSecondsLeft(activeCfg.timeLimitMinutes * 60);
    setEvaluation(null);
    setShowSubmitConfirm(false);
    setPhase('running');
  };

  const handleSubmitExam = () => {
    const res = evaluateExamResponses(questions, answers);
    setEvaluation(res);
    setShowSubmitConfirm(false);
    setPhase('results');
    soundFx.playCelebrate();

    const attempt: ExamAttemptRecord = {
      id: `exam-${Date.now()}`,
      date: new Date().toISOString(),
      title: getExamLevelLabel(config.level),
      level: config.level,
      totalQuestions: res.totalQuestions,
      correctCount: res.correctCount,
      incorrectCount: res.incorrectCount,
      unansweredCount: res.unansweredCount,
      percentage: res.percentage,
      timeSpentSeconds: Math.max(1, config.timeLimitMinutes * 60 - secondsLeft),
      weakWordIds: res.weakWordIds,
      topicBreakdown: res.byTopic,
    };
    onSaveExamResult(attempt);
  };

  useEffect(() => {
    if (phase !== 'running') return;
    if (secondsLeft <= 0) {
      handleSubmitExam();
      return;
    }
    const id = window.setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, secondsLeft]);

  const formatClock = (totalSec: number) => {
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (phase === 'setup') {
    const generalLevels: { id: ExamLevel; title: string; subtitle: string; badge: string }[] = [
      { id: 'basic', title: 'LEVEL 1: BASIC', subtitle: 'Foundation synonyms, antonyms & meanings (Classes 3–5)', badge: 'Starter' },
      { id: 'intermediate', title: 'LEVEL 2: INTERMEDIATE', subtitle: 'Middle-school standard vocabulary (Classes 6–8)', badge: 'Standard' },
      { id: 'advanced', title: 'LEVEL 3: ADVANCED', subtitle: 'Challenging competitive vocabulary (Classes 9–10)', badge: 'Competitive' },
    ];

    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Competitive Examination Mode
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            5 dedicated national entrance mock exams powered by the {questionBank.length.toLocaleString()}-question bank, with timer, question navigator, Mark for Review, auto-submit &amp; printable scorecard.
          </p>
        </div>

        {/* Wonder World Examination Hall Hero Banner */}
        <div className="relative rounded-3xl overflow-hidden border border-blue-200/80 dark:border-slate-800 bg-gradient-to-r from-slate-950 via-blue-950 to-indigo-900 text-white">
          <img
            src="/src/assets/images/bg_wonder_exam_hall_1796905743863.jpg"
            alt="Wonder World classical academy library and examination hall"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-slate-950/92 via-blue-950/78 to-slate-950/45"
          />
          <div className="relative z-10 p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-amber-300">
                COMPETITIVE ENTRANCE HALL · {words.length} WORDS · {questionBank.length.toLocaleString()} VERIFIED QUESTIONS
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold">
                JNVST · Sainik School · Army School · CBSE Mock Suite
              </h2>
              <p className="text-sm text-slate-200 max-w-xl">
                Simulated exam hall environment with pre-exam instructions, question palette, Mark for Review, automatic timeout submission, and bilingual explanations.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openInstructions({ level: 'jnvst-9', questionCount: 30, timeLimitMinutes: 30 })}
              className="min-h-[48px] px-6 rounded-xl bg-white text-blue-700 hover:bg-blue-50 text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 shadow-xs"
            >
              <GraduationCap className="w-5 h-5" /> Launch JNVST Class 9 Mock
            </button>
          </div>
        </div>

        {/* 5 Dedicated Competitive Mock Tests */}
        <section className="space-y-3">
          <h2 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
            5 Dedicated Competitive Entrance Mock Examinations
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {COMPETITIVE_PRESETS.map((preset) => (
              <div
                key={preset.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between gap-4 hover:border-blue-500 transition-colors"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-blue-700 dark:text-blue-400">{preset.badge}</span>
                    <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      {preset.defaultCount} Qs · {preset.defaultMinutes} min
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">{preset.title}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{preset.subtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    openInstructions({
                      level: preset.id,
                      questionCount: preset.defaultCount,
                      timeLimitMinutes: preset.defaultMinutes,
                    })
                  }
                  className="min-h-[42px] w-full rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                >
                  Open Exam Instructions →
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Custom Exam Builder */}
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-6">
          <div className="space-y-3">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Custom Examination Builder (Choose Paper, Count &amp; Timer)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                ...generalLevels,
                ...COMPETITIVE_PRESETS.map((p) => ({
                  id: p.id,
                  title: p.title.replace(/^\d+\.\s*/, ''),
                  subtitle: p.subtitle,
                  badge: p.badge,
                })),
              ].map((lvl) => {
                const selected = config.level === lvl.id;
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => setConfig((c) => ({ ...c, level: lvl.id }))}
                    className={`text-left rounded-2xl p-3.5 border transition-colors ${
                      selected
                        ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-400'
                    }`}
                  >
                    <div className="text-[11px] font-bold text-blue-700 dark:text-blue-400">{lvl.badge}</div>
                    <div className="font-display font-bold text-xs sm:text-sm text-slate-900 dark:text-white mt-0.5">
                      {lvl.title}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="space-y-2.5">
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                Number of Non-Repeating Questions
              </div>
              <div className="flex flex-wrap gap-2">
                {([10, 20, 25, 30, 50, 100] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setConfig((c) => ({ ...c, questionCount: cnt }))}
                    className={`min-h-[42px] px-4 rounded-xl text-sm font-bold tabular-nums border ${
                      config.questionCount === cnt
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {cnt} Qs
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="text-sm font-bold text-slate-900 dark:text-white">Time Duration</div>
              <div className="flex flex-wrap gap-2">
                {[10, 15, 20, 25, 30, 45, 60].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setConfig((c) => ({ ...c, timeLimitMinutes: mins }))}
                    className={`min-h-[42px] px-4 rounded-xl text-sm font-bold tabular-nums border ${
                      config.timeLimitMinutes === mins
                        ? 'bg-violet-600 text-white border-violet-600'
                        : 'border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {mins} min
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Selected: <strong>{getExamLevelLabel(config.level)}</strong> · {config.questionCount} questions ·{' '}
              {config.timeLimitMinutes} minutes
            </div>
            <button
              type="button"
              onClick={() => openInstructions()}
              className="min-h-[48px] px-7 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold"
            >
              Review Instructions &amp; Start
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Pre-Examination Instructions Screen
  if (phase === 'instructions') {
    return (
      <div className="max-w-3xl mx-auto rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="space-y-1">
            <div className="text-xs font-bold text-blue-700 dark:text-blue-400 inline-flex items-center gap-1.5">
              <FileText className="w-4 h-4" /> GENERAL EXAMINATION INSTRUCTIONS
            </div>
            <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
              {getExamLevelLabel(config.level)}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Candidate: <strong>{profile.name}</strong> ({profile.studentClass}) · {config.questionCount} Questions ·{' '}
              {config.timeLimitMinutes} Minutes
            </p>
          </div>
          <ShieldCheck className="w-8 h-8 text-emerald-600 shrink-0" />
        </div>

        <ol className="space-y-3 text-sm text-slate-700 dark:text-slate-200 list-decimal pl-5">
          <li>
            This examination contains <strong>{config.questionCount} non-repeating multiple-choice questions</strong> covering Synonyms, Antonyms, Meanings, Fill in the Blanks, Spelling, and Usage.
          </li>
          <li>
            Total time allowed is <strong>{config.timeLimitMinutes} minutes</strong>. The exam will <strong>automatically submit</strong> when the countdown reaches 00:00.
          </li>
          <li>
            Use the <strong>Question Navigator</strong> on the right to jump to any question at any time.
          </li>
          <li>
            Click <strong>Mark for Review</strong> on tricky questions to revisit them before final submission.
          </li>
          <li>
            After submission, you will receive a full <strong>Scorecard</strong>, topic-wise accuracy breakdown, bilingual explanations, and a printable <strong>Wonder World Achievement Certificate</strong> (60%+).
          </li>
        </ol>

        <div className="rounded-2xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 p-4 text-xs text-blue-900 dark:text-blue-200 font-hindi">
          निर्देश: प्रत्येक प्रश्न के 4 विकल्प हैं। समय समाप्त होने पर परीक्षा स्वतः जमा (Auto-Submit) हो जाएगी। शुभकामनाएँ! — GUIDED BY VISHWENDRA SIR
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={() => setPhase('setup')}
            className="min-h-[44px] px-5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200"
          >
            ← Change Exam Settings
          </button>
          <button
            type="button"
            onClick={() => startExam()}
            className="min-h-[48px] px-7 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold"
          >
            I Am Ready — Begin Examination
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'running' && questions[currentIdx]) {
    const q = questions[currentIdx];
    const isMarked = markedForReview.includes(q.id);
    const answeredCount = Object.keys(answers).length;

    return (
      <div className="space-y-6">
        {/* Top Exam Status Bar */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-blue-700 dark:text-blue-400">
              {getExamLevelLabel(config.level)}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Answered {answeredCount}/{questions.length} · Marked for Review: {markedForReview.length}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div
              className={`px-3.5 py-2 rounded-xl font-mono text-sm font-bold tabular-nums inline-flex items-center gap-1.5 ${
                secondsLeft < 60
                  ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
              }`}
            >
              <Clock className="w-4 h-4" />
              {formatClock(secondsLeft)}
            </div>
            <button
              type="button"
              onClick={() => setShowSubmitConfirm(true)}
              className="min-h-[40px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" /> Submit Test
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Active Question Panel */}
          <div className="lg:col-span-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                Question {currentIdx + 1} of {questions.length}
              </span>
              <span className="capitalize">
                {q.classLevel ? `${q.classLevel} · ` : ''}
                {q.difficulty} · {q.topic ?? q.mode}
              </span>
            </div>

            <div className="space-y-1.5">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-snug">{q.prompt}</h2>
              {q.promptHindi && <p className="font-hindi text-sm text-slate-500 dark:text-slate-400">{q.promptHindi}</p>}
            </div>

            <div className="space-y-2.5">
              {q.options.map((opt, idxOpt) => {
                const chosen = answers[q.id] === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                    className={`w-full min-h-[52px] px-4 py-3 rounded-xl border text-left text-sm font-semibold font-hindi transition-colors ${
                      chosen
                        ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-900 dark:text-blue-200'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white hover:border-blue-400'
                    }`}
                  >
                    <strong className="mr-2.5 font-mono">{String.fromCharCode(65 + idxOpt)}.</strong>
                    {opt}
                  </button>
                );
              })}
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 disabled:opacity-40 text-xs font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1"
              >
                <ChevronLeft className="w-4 h-4" /> Previous
              </button>

              <button
                type="button"
                onClick={() =>
                  setMarkedForReview((prev) =>
                    prev.includes(q.id) ? prev.filter((id) => id !== q.id) : [...prev, q.id],
                  )
                }
                className={`min-h-[44px] px-4 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 ${
                  isMarked
                    ? 'bg-amber-500 border-amber-500 text-white'
                    : 'border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300'
                }`}
              >
                <Flag className="w-3.5 h-3.5" /> {isMarked ? 'Marked for Review' : 'Mark for Review'}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (currentIdx + 1 < questions.length) {
                    setCurrentIdx((i) => i + 1);
                  } else {
                    setShowSubmitConfirm(true);
                  }
                }}
                className="min-h-[44px] px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1"
              >
                {currentIdx + 1 < questions.length ? (
                  <>
                    Next <ChevronRight className="w-4 h-4" />
                  </>
                ) : (
                  'Review & Submit'
                )}
              </button>
            </div>
          </div>

          {/* Question Navigation Palette */}
          <aside className="lg:col-span-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">Question Navigator</h3>
            <div className="grid grid-cols-5 gap-2 max-h-[340px] overflow-y-auto pr-1">
              {questions.map((item, i) => {
                const answered = Boolean(answers[item.id]);
                const marked = markedForReview.includes(item.id);
                const active = i === currentIdx;
                let cls = 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-transparent';
                if (marked) cls = 'bg-amber-500 text-white border-amber-500';
                else if (answered) cls = 'bg-emerald-600 text-white border-emerald-600';
                if (active) cls += ' ring-2 ring-blue-600 ring-offset-2 dark:ring-offset-slate-900';

                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={`Go to question ${i + 1}`}
                    onClick={() => setCurrentIdx(i)}
                    className={`h-10 rounded-xl border text-xs font-bold tabular-nums transition-all ${cls}`}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <span>Green: Answered</span>
              <span>Amber: Review</span>
              <span>Gray: Unanswered</span>
            </div>
          </aside>
        </div>

        {/* Submit Confirmation Modal */}
        {showSubmitConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4">
            <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">Submit Examination?</h3>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                You have answered <strong>{answeredCount}</strong> of <strong>{questions.length}</strong> questions
                {markedForReview.length > 0 ? ` (${markedForReview.length} marked for review)` : ''}.
              </p>
              <div className="flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowSubmitConfirm(false)}
                  className="min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Continue Exam
                </button>
                <button
                  type="button"
                  onClick={handleSubmitExam}
                  className="min-h-[42px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                >
                  Confirm &amp; View Result
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Results & Detailed Answer Key
  if (phase === 'results' && evaluation) {
    return (
      <div className="space-y-6">
        {evaluation.percentage >= 60 && (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-blue-600 dark:border-blue-500 p-6 sm:p-8 text-center space-y-3 print-break-inside-avoid">
            <div className="text-xs font-bold tracking-widest text-blue-700 dark:text-blue-400">
              WONDER WORLD – VOCABULARY MASTER · CERTIFICATE OF ACHIEVEMENT
            </div>
            <div className="flex justify-center">
              <Award className="w-10 h-10 text-amber-500" />
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              {profile.name}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Class: <strong>{profile.studentClass}</strong> · Successfully completed{' '}
              <strong>{getExamLevelLabel(config.level)}</strong> with{' '}
              <strong className="text-blue-700 dark:text-blue-400">{evaluation.percentage}%</strong> ({evaluation.grade}).
            </p>
            <div className="text-xs text-slate-500 dark:text-slate-400 pt-2">
              POWERED BY VISHWA TECH GROUP · GUIDED BY VISHWENDRA SIR 6350248088 · {new Date().toLocaleDateString()}
            </div>
          </div>
        )}

        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
            <div>
              <div className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                Examination Scorecard &amp; Performance Analysis
              </div>
              <h2 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white mt-1 tabular-nums">
                {evaluation.percentage}% · {evaluation.grade}
              </h2>
            </div>
            <div className="no-print flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5"
              >
                <Printer className="w-4 h-4" /> Print Scorecard / Certificate
              </button>
              <button
                type="button"
                onClick={() => setPhase('setup')}
                className="min-h-[42px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4" /> Take Another Exam
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 tabular-nums">
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Total Questions</div>
              <div className="font-display text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
                {evaluation.totalQuestions}
              </div>
            </div>
            <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 p-4">
              <div className="text-xs text-emerald-700 dark:text-emerald-400">Correct Answers</div>
              <div className="font-display text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 mt-1">
                {evaluation.correctCount}
              </div>
            </div>
            <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/30 p-4">
              <div className="text-xs text-rose-700 dark:text-rose-400">Incorrect Answers</div>
              <div className="font-display text-2xl font-extrabold text-rose-700 dark:text-rose-400 mt-1">
                {evaluation.incorrectCount}
              </div>
            </div>
            <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/30 p-4">
              <div className="text-xs text-amber-700 dark:text-amber-400">Unattempted</div>
              <div className="font-display text-2xl font-extrabold text-amber-700 dark:text-amber-400 mt-1">
                {evaluation.unansweredCount}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            {(['basic', 'intermediate', 'advanced'] as const).map((lvl) => {
              const stat = evaluation.byDifficulty[lvl];
              const pct = stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : 0;
              return (
                <div
                  key={lvl}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 flex items-center justify-between text-xs tabular-nums"
                >
                  <span className="capitalize font-semibold text-slate-700 dark:text-slate-200">{lvl} Level</span>
                  <span className="font-bold text-blue-700 dark:text-blue-400">
                    {stat.correct}/{stat.total} ({pct}%)
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-4">
          <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Detailed Answer Key &amp; Bilingual Explanations
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {questions.map((q, idxQ) => {
              const given = answers[q.id];
              const ok = given === q.correctAnswer;
              return (
                <div key={q.id} className="py-4 space-y-1.5 print-break-inside-avoid">
                  <div className="flex items-start justify-between gap-3">
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      Q{idxQ + 1}. {q.prompt}
                    </div>
                    {ok ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    ) : (
                      <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                    )}
                  </div>
                  <div className="text-xs flex flex-wrap gap-x-4 gap-y-1 font-hindi">
                    <span
                      className={
                        ok
                          ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                          : 'text-rose-700 dark:text-rose-400 font-semibold'
                      }
                    >
                      Your Answer: {given || 'Unanswered'}
                    </span>
                    <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                      Correct Answer: {q.correctAnswer}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{q.explanationEn}</p>
                  <p className="text-xs text-blue-700 dark:text-blue-400 font-hindi">{q.explanationHi}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return null;
};
