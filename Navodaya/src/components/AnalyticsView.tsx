import React, { useMemo, useState } from 'react';
import iconWonderWorld from '../assets/images/icon_wonder_world_1796902521772.jpg';
import {
  AlertCircle,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  GraduationCap,
  Printer,
  Sparkles,
  Target,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { QUESTION_TOPICS } from '../data/questionBank';
import { QuestionTopicId, StudentProfile, ViewId, VocabWord } from '../types/vocab';
import { buildRevisionQueue } from '../utils/srsEngine';
import { BADGE_DEFINITIONS } from '../utils/storage';

interface AnalyticsViewProps {
  words: VocabWord[];
  profile: StudentProfile;
  totalBankQuestions: number;
  onOpenWordInStudio: (wordId: string) => void;
  onLaunchPracticeTopic: (topic: QuestionTopicId) => void;
  onNavigate: (view: ViewId) => void;
  onLaunchDailyChallenge: () => void;
}

type PeriodMode = 'daily' | 'weekly' | 'monthly';

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  words,
  profile,
  totalBankQuestions,
  onOpenWordInStudio,
  onLaunchPracticeTopic,
  onNavigate,
  onLaunchDailyChallenge,
}) => {
  const [period, setPeriod] = useState<PeriodMode>('weekly');

  // Aggregate overall question metrics from examHistory + dailyActivity + topicStats
  const totals = useMemo(() => {
    const historyAttempted = profile.examHistory.reduce(
      (sum, e) => sum + e.correctCount + e.incorrectCount,
      0,
    );
    const historyCorrect = profile.examHistory.reduce((sum, e) => sum + e.correctCount, 0);
    const historyIncorrect = profile.examHistory.reduce((sum, e) => sum + e.incorrectCount, 0);

    const topicValues = Object.values(profile.topicStats ?? {});
    const topicAttempted = topicValues.reduce((sum, t) => sum + t.attempted, 0);
    const topicCorrect = topicValues.reduce((sum, t) => sum + t.correct, 0);

    const attempted = Math.max(historyAttempted, topicAttempted);
    const correct = attempted === topicAttempted ? topicCorrect : historyCorrect;
    const incorrect = Math.max(0, attempted === topicAttempted ? topicAttempted - topicCorrect : historyIncorrect);
    const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;

    return { attempted, correct, incorrect, accuracy };
  }, [profile.examHistory, profile.topicStats]);

  // 10-Topic Performance Table
  const topicRows = useMemo(() => {
    const stats = profile.topicStats ?? {};
    return QUESTION_TOPICS.map((t) => {
      const rec = stats[t.id] ?? { attempted: 0, correct: 0 };
      const accuracy = rec.attempted > 0 ? Math.round((rec.correct / rec.attempted) * 100) : null;
      return {
        ...t,
        attempted: rec.attempted,
        correct: rec.correct,
        accuracy,
      };
    });
  }, [profile.topicStats]);

  // Weakest topic for Personalized Revision Plan
  const weakestTopic = useMemo(() => {
    const attemptedTopics = topicRows.filter((t) => t.attempted > 0 && t.accuracy !== null);
    if (attemptedTopics.length === 0) return QUESTION_TOPICS[0];
    return [...attemptedTopics].sort((a, b) => (a.accuracy ?? 100) - (b.accuracy ?? 100))[0];
  }, [topicRows]);

  // Weak vs Strong Vocabulary Lists
  const weakWords = useMemo(() => {
    const weakSet = new Set(profile.weakWordIds);
    return words
      .filter((w) => {
        if (weakSet.has(w.id)) return true;
        const srs = profile.srs[w.id];
        return Boolean(srs && srs.wrongCount > srs.correctCount);
      })
      .slice(0, 12);
  }, [words, profile.weakWordIds, profile.srs]);

  const strongWords = useMemo(() => {
    const learnedSet = new Set(profile.learnedWordIds);
    return words
      .filter((w) => {
        if (profile.weakWordIds.includes(w.id)) return false;
        const srs = profile.srs[w.id];
        return learnedSet.has(w.id) || Boolean(srs && srs.correctCount >= 2 && srs.wrongCount === 0);
      })
      .slice(0, 12);
  }, [words, profile.learnedWordIds, profile.weakWordIds, profile.srs]);

  const srsDueWords = useMemo(
    () => buildRevisionQueue(words, profile.srs, profile.weakWordIds, 6),
    [words, profile.srs, profile.weakWordIds],
  );

  // Daily / Weekly (7d) / Monthly (30d) Activity Window
  const activityWindow = useMemo(() => {
    const dayCount = period === 'daily' ? 1 : period === 'weekly' ? 7 : 30;
    const today = new Date();
    const days: {
      iso: string;
      shortLabel: string;
      wordsLearned: number;
      questionsAttempted: number;
      correctAnswers: number;
      sessions: number;
      minutes: number;
    }[] = [];

    for (let i = dayCount - 1; i >= 0; i--) {
      const d = new Date(today.getTime() - i * 86400000);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const act = profile.dailyActivity[iso];
      days.push({
        iso,
        shortLabel: `${d.getDate()} ${d.toLocaleString('en', { month: 'short' })}`,
        wordsLearned: act?.wordsLearned ?? 0,
        questionsAttempted: act?.questionsAttempted ?? 0,
        correctAnswers: act?.correctAnswers ?? 0,
        sessions: (act?.quizzesCompleted ?? 0) + (act?.gamesPlayed ?? 0),
        minutes: act?.minutesStudied ?? 0,
      });
    }

    const summary = days.reduce(
      (acc, d) => ({
        wordsLearned: acc.wordsLearned + d.wordsLearned,
        questionsAttempted: acc.questionsAttempted + d.questionsAttempted,
        correctAnswers: acc.correctAnswers + d.correctAnswers,
        sessions: acc.sessions + d.sessions,
        minutes: acc.minutes + d.minutes,
      }),
      { wordsLearned: 0, questionsAttempted: 0, correctAnswers: 0, sessions: 0, minutes: 0 },
    );

    const maxBar = Math.max(
      1,
      ...days.map((d) => d.wordsLearned + d.questionsAttempted + d.sessions * 2),
    );

    return { days, summary, maxBar };
  }, [period, profile.dailyActivity]);

  const missedDailyCount = profile.dailyMissedQuestionIds?.length ?? 0;
  const earnedBadges = BADGE_DEFINITIONS.filter((b) => profile.badges.includes(b.id));
  const masteryPct = words.length > 0 ? Math.round((profile.learnedWordIds.length / words.length) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* KPI Summary Strip */}
      <div className="no-print grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Questions Attempted</span>
            <Target className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="font-display text-3xl font-extrabold text-slate-900 dark:text-white mt-2 tabular-nums">
            {totals.attempted}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            Bank size: {totalBankQuestions.toLocaleString()} questions
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Correct Answers</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="font-display text-3xl font-extrabold text-emerald-700 dark:text-emerald-400 mt-2 tabular-nums">
            {totals.correct}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {profile.examHistory.length} completed tests
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Incorrect Answers</span>
            <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
          </div>
          <div className="font-display text-3xl font-extrabold text-rose-600 dark:text-rose-400 mt-2 tabular-nums">
            {totals.incorrect}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {weakWords.length} weak words tracked
          </div>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-blue-100">
            <span>Overall Accuracy</span>
            <TrendingUp className="w-4 h-4 text-cyan-200" />
          </div>
          <div className="font-display text-3xl font-extrabold mt-2 tabular-nums">
            {totals.accuracy}%
          </div>
          <div className="text-[11px] text-blue-100 mt-1 tabular-nums">
            {profile.learnedWordIds.length} / {words.length} words mastered
          </div>
        </div>
      </div>

      {/* Personalized Revision Plan (Mistake-Driven) */}
      <section className="no-print rounded-3xl bg-gradient-to-r from-indigo-950 via-blue-950 to-slate-900 text-white p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-cyan-300 inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Personalized Revision Plan for {profile.name}
            </div>
            <h2 className="font-display text-xl font-bold mt-0.5">
              Smart Next Steps Based on Your Mistakes &amp; Progress
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs text-blue-200 tabular-nums">
              {profile.streakDays}-day streak · Daily goal: {profile.dailyGoal} words
            </span>
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[38px] px-3.5 rounded-xl bg-white text-slate-900 hover:bg-blue-50 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5 text-blue-700" /> Print Official Report Card
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-white/10 border border-white/15 p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-bold text-cyan-200">Step 1 · Focus Topic</div>
              <div className="font-display text-base font-bold">{weakestTopic.label}</div>
              <p className="text-xs text-blue-100 leading-relaxed">
                {topicRows.find((r) => r.id === weakestTopic.id)?.attempted
                  ? `Your current accuracy in ${weakestTopic.label} is ${topicRows.find((r) => r.id === weakestTopic.id)?.accuracy}%. Practice 10 targeted questions.`
                  : `Start building accuracy in ${weakestTopic.label} (${weakestTopic.targetCount} curated questions).`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onLaunchPracticeTopic(weakestTopic.id)}
              className="min-h-[38px] px-3.5 rounded-xl bg-white text-slate-900 text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-blue-50"
            >
              Practice Topic <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="rounded-2xl bg-white/10 border border-white/15 p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-bold text-amber-200">Step 2 · Weak Word Recovery</div>
              <div className="font-display text-base font-bold">
                {weakWords.length > 0 ? `${weakWords.length} Words Need Revision` : 'All Clear — Learn Next SRS Word'}
              </div>
              <p className="text-xs text-blue-100 leading-relaxed">
                {weakWords.length > 0
                  ? `Priority review: ${weakWords.slice(0, 3).map((w) => w.word).join(', ')}.`
                  : `Recommended today: ${srsDueWords.slice(0, 3).map((w) => w.word).join(', ')}.`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenWordInStudio((weakWords[0] ?? srsDueWords[0] ?? words[0]).id)}
              className="min-h-[38px] px-3.5 rounded-xl bg-cyan-400 text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-cyan-300"
            >
              <BookOpen className="w-3.5 h-3.5" /> Revise in Word Studio
            </button>
          </div>

          <div className="rounded-2xl bg-white/10 border border-white/15 p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-bold text-emerald-200">Step 3 · Exam Readiness</div>
              <div className="font-display text-base font-bold">
                {missedDailyCount > 0 ? `${missedDailyCount} Daily Mistakes Queued` : 'Timed Competitive Mock'}
              </div>
              <p className="text-xs text-blue-100 leading-relaxed">
                {missedDailyCount > 0
                  ? 'Clear your missed Daily Vocabulary Challenge questions to lock in long-term retention.'
                  : 'Test your speed and accuracy under timed JNVST, Sainik, or Army School conditions.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => (missedDailyCount > 0 ? onLaunchDailyChallenge() : onNavigate('exam'))}
              className="min-h-[38px] px-3.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
            >
              <GraduationCap className="w-3.5 h-3.5" />
              {missedDailyCount > 0 ? 'Revise Daily Mistakes' : 'Open Mock Exam Hall'}
            </button>
          </div>
        </div>
      </section>

      {/* Topic-Wise Performance (All 10 Topics A-J) + Daily/Weekly/Monthly Progress */}
      <div className="no-print grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white inline-flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-blue-600 dark:text-blue-400" /> Topic-Wise Performance (10 Topics)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Accuracy tracked live across all 10 question bank categories.
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {topicRows.map((row) => {
              const pct = row.accuracy ?? 0;
              const barColor =
                row.accuracy === null
                  ? 'bg-slate-200 dark:bg-slate-700'
                  : pct >= 75
                    ? 'bg-emerald-500'
                    : pct >= 50
                      ? 'bg-amber-500'
                      : 'bg-rose-500';
              return (
                <div key={row.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-slate-900 dark:text-white truncate">
                        {row.code}. {row.label}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                        {row.attempted > 0 ? `${row.correct}/${row.attempted} (${pct}%)` : 'Not attempted yet'}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${barColor}`}
                        style={{ width: `${row.accuracy === null ? 0 : Math.max(4, pct)}%` }}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onLaunchPracticeTopic(row.id)}
                    className="min-h-[34px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-blue-950/50 text-xs font-semibold text-blue-700 dark:text-blue-300 shrink-0"
                  >
                    Practice
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Daily / Weekly / Monthly Progress Panel */}
        <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white inline-flex items-center gap-2">
              <Calendar className="w-5 h-5 text-violet-600 dark:text-violet-400" /> Study Progress
            </h2>
            <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-800">
              {(['daily', 'weekly', 'monthly'] as PeriodMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPeriod(m)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold capitalize transition-colors ${
                    period === m
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-3">
              <div className="font-display text-2xl font-extrabold text-blue-700 dark:text-blue-400 tabular-nums">
                {activityWindow.summary.wordsLearned}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Words Learned</div>
            </div>
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-3">
              <div className="font-display text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                {activityWindow.summary.questionsAttempted}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Questions Solved</div>
            </div>
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-3">
              <div className="font-display text-2xl font-extrabold text-violet-700 dark:text-violet-400 tabular-nums">
                {activityWindow.summary.sessions}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Quizzes &amp; Games</div>
            </div>
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-3">
              <div className="font-display text-2xl font-extrabold text-amber-600 dark:text-amber-400 tabular-nums">
                {activityWindow.summary.minutes}m
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Study Minutes</div>
            </div>
          </div>

          {/* Visual Bar Activity Strip */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {period === 'daily' ? 'Today’s Activity' : period === 'weekly' ? 'Last 7 Days Activity' : 'Last 30 Days Activity'}
            </div>
            <div className="h-32 flex items-end gap-1 pt-2 border-b border-slate-100 dark:border-slate-800">
              {activityWindow.days.map((d) => {
                const score = d.wordsLearned + d.questionsAttempted + d.sessions * 2;
                const heightPct = score > 0 ? Math.max(12, Math.round((score / activityWindow.maxBar) * 100)) : 4;
                return (
                  <div
                    key={d.iso}
                    title={`${d.shortLabel}: ${d.wordsLearned} words, ${d.questionsAttempted} Qs, ${d.sessions} sessions`}
                    className="flex-1 flex flex-col items-center justify-end h-full"
                  >
                    <div
                      className={`w-full rounded-t-md transition-all ${
                        score > 0 ? 'bg-blue-600 dark:bg-blue-500' : 'bg-slate-200 dark:bg-slate-800'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="flex justify-between text-[10px] text-slate-400 tabular-nums">
              <span>{activityWindow.days[0]?.shortLabel}</span>
              <span>{activityWindow.days[activityWindow.days.length - 1]?.shortLabel}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Weak Vocabulary vs Strong Vocabulary */}
      <div className="no-print grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white inline-flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-rose-500" /> Weak Vocabulary ({weakWords.length})
            </h2>
            <span className="text-xs text-slate-500">Needs Revision</span>
          </div>
          {weakWords.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No weak words flagged yet! Any missed quiz or exam questions will automatically show up here.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-72 overflow-y-auto">
              {weakWords.map((w) => (
                <div key={w.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">{w.word}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-hindi">{w.hindiMeaning}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenWordInStudio(w.id)}
                    className="px-3 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs font-semibold"
                  >
                    Revise
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white inline-flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-500" /> Strong Vocabulary ({strongWords.length})
            </h2>
            <span className="text-xs text-slate-500">Mastered</span>
          </div>
          {strongWords.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Mark words as learned in Word Studio or answer them right in quizzes to build your Strong Vocabulary list.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-72 overflow-y-auto">
              {strongWords.map((w) => (
                <div key={w.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">{w.word}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-hindi">{w.hindiMeaning}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenWordInStudio(w.id)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs font-semibold"
                  >
                    Review
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Test & Exam History */}
      {profile.examHistory.length > 0 && (
        <div className="no-print rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Recent Test &amp; Exam Attempts ({profile.examHistory.length})
          </h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {profile.examHistory.slice(0, 8).map((rec) => (
              <div key={rec.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-bold text-sm text-slate-900 dark:text-white">{rec.title}</div>
                  <div className="text-slate-500 dark:text-slate-400">
                    {new Date(rec.date).toLocaleDateString()} · {rec.correctCount}/{rec.totalQuestions} correct
                  </div>
                </div>
                <span
                  className={`font-display text-base font-extrabold tabular-nums ${
                    rec.percentage >= 75
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : rec.percentage >= 50
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {rec.percentage}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Official Printable WONDER WORLD Student Progress Report Card */}
      <section
        data-testid="student-report-card"
        className="rounded-3xl bg-white text-slate-900 border-2 border-blue-700 shadow-sm p-6 sm:p-8 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b-2 border-slate-900 pb-4">
          <div className="flex items-center gap-3">
            <img
              src={iconWonderWorld}
              alt="Wonder World Emblem"
              referrerPolicy="no-referrer"
              className="w-11 h-11 rounded-xl object-cover border border-slate-300 shrink-0"
            />
            <div>
              <div className="text-[11px] font-extrabold tracking-widest text-blue-700">
                WONDER WORLD – VOCABULARY MASTER
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
                Official Student Progress Report Card
              </h2>
              <div className="text-[11px] font-semibold text-slate-600">
                POWERED BY VISHWA TECH GROUP · GUIDED BY VISHWENDRA SIR 6350248088
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="no-print min-h-[40px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0"
          >
            <Printer className="w-4 h-4" /> Print Report Card
          </button>
        </div>

        {/* Candidate Details Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50 border border-slate-200 rounded-xl p-3.5">
          <div>
            <div className="text-slate-500 font-medium">Student Name</div>
            <div className="font-bold text-slate-900 text-sm mt-0.5">{profile.name}</div>
          </div>
          <div>
            <div className="text-slate-500 font-medium">Class / Exam Target</div>
            <div className="font-bold text-slate-900 text-sm mt-0.5">{profile.studentClass}</div>
          </div>
          <div>
            <div className="text-slate-500 font-medium">Report Date</div>
            <div className="font-bold text-slate-900 text-sm mt-0.5">{new Date().toLocaleDateString()}</div>
          </div>
          <div>
            <div className="text-slate-500 font-medium">Streak &amp; Rewards</div>
            <div className="font-bold text-slate-900 text-sm mt-0.5 tabular-nums">
              {profile.streakDays}d · {profile.stars}★ · {profile.coins} Coins
            </div>
          </div>
        </div>

        {/* Core Academic Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="rounded-xl border border-slate-200 p-3">
            <div className="text-[11px] font-semibold text-slate-500">Vocabulary Mastered</div>
            <div className="font-display text-xl font-extrabold text-blue-700 mt-1 tabular-nums">
              {profile.learnedWordIds.length} / {words.length}
            </div>
            <div className="text-[11px] text-slate-500 tabular-nums">{masteryPct}% complete</div>
          </div>
          <div className="rounded-xl border border-slate-200 p-3">
            <div className="text-[11px] font-semibold text-slate-500">Questions Attempted</div>
            <div className="font-display text-xl font-extrabold text-slate-900 mt-1 tabular-nums">
              {totals.attempted}
            </div>
            <div className="text-[11px] text-slate-500 tabular-nums">{profile.examHistory.length} tests logged</div>
          </div>
          <div className="rounded-xl border border-slate-200 p-3">
            <div className="text-[11px] font-semibold text-slate-500">Correct Answers</div>
            <div className="font-display text-xl font-extrabold text-emerald-700 mt-1 tabular-nums">
              {totals.correct}
            </div>
            <div className="text-[11px] text-slate-500 tabular-nums">{totals.incorrect} incorrect</div>
          </div>
          <div className="rounded-xl border border-slate-200 p-3">
            <div className="text-[11px] font-semibold text-slate-500">Overall Accuracy</div>
            <div className="font-display text-xl font-extrabold text-indigo-700 mt-1 tabular-nums">
              {totals.accuracy}%
            </div>
            <div className="text-[11px] text-slate-500">
              {totals.accuracy >= 85
                ? 'Grade A+ (Excellent)'
                : totals.accuracy >= 70
                  ? 'Grade A (Very Good)'
                  : totals.attempted > 0
                    ? 'Grade B (Improving)'
                    : 'Ready to Begin'}
            </div>
          </div>
        </div>

        {/* 10-Topic Performance Summary Table */}
        <div className="space-y-2 print-break-inside-avoid">
          <h3 className="font-display text-sm font-extrabold uppercase tracking-wide text-slate-800">
            10-Topic Vocabulary Skill Breakdown ({totalBankQuestions.toLocaleString()}-Question Bank)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-300 px-2.5 py-1.5 text-left">Code &amp; Topic</th>
                  <th className="border border-slate-300 px-2.5 py-1.5 text-center w-24">Attempted</th>
                  <th className="border border-slate-300 px-2.5 py-1.5 text-center w-24">Correct</th>
                  <th className="border border-slate-300 px-2.5 py-1.5 text-center w-28">Accuracy</th>
                </tr>
              </thead>
              <tbody>
                {topicRows.map((row) => (
                  <tr key={row.id}>
                    <td className="border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-800">
                      {row.code}. {row.label}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-1.5 text-center tabular-nums">
                      {row.attempted}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-1.5 text-center tabular-nums">
                      {row.correct}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-1.5 text-center font-bold tabular-nums">
                      {row.accuracy === null ? '—' : `${row.accuracy}%`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Weak Words to Revise & Earned Badges */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs print-break-inside-avoid">
          <div className="rounded-xl border border-slate-200 p-3.5 space-y-1.5">
            <div className="font-bold text-slate-800">Priority Words to Revise</div>
            {weakWords.length === 0 ? (
              <p className="text-slate-600">
                No weak words flagged yet. Recommended next study focus: {srsDueWords.slice(0, 4).map((w) => w.word).join(', ')}.
              </p>
            ) : (
              <p className="text-slate-700 font-hindi leading-relaxed">
                {weakWords.slice(0, 8).map((w) => `${w.word} (${w.hindiMeaning})`).join(' · ')}
              </p>
            )}
          </div>
          <div className="rounded-xl border border-slate-200 p-3.5 space-y-1.5">
            <div className="font-bold text-slate-800 inline-flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-amber-600" /> Achievement Badges Earned ({earnedBadges.length}/{BADGE_DEFINITIONS.length})
            </div>
            {earnedBadges.length === 0 ? (
              <p className="text-slate-600">
                Complete your first Daily Challenge or Quiz to unlock Wonder World achievement badges.
              </p>
            ) : (
              <p className="text-slate-700 leading-relaxed">
                {earnedBadges.map((b) => b.title).join(' · ')}
              </p>
            )}
          </div>
        </div>

        {/* Official Signature Block */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6 border-t border-slate-200 text-xs text-slate-700 print-break-inside-avoid">
          <div>
            <div className="font-semibold text-slate-500">Recommended Next Focus</div>
            <div className="font-bold text-slate-900 mt-1">
              {weakestTopic.code}. {weakestTopic.label}
            </div>
          </div>
          <div className="text-center">
            <div className="h-8 border-b border-slate-400" />
            <div className="mt-1 font-semibold">Parent / Guardian Signature</div>
          </div>
          <div className="text-center">
            <div className="h-8 border-b border-slate-400" />
            <div className="mt-1 font-semibold">Guided By: Vishwendra Sir (6350248088)</div>
          </div>
        </div>
      </section>
    </div>
  );
};
