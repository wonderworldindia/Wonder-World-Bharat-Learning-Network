import React from 'react';
import heroWonderWorld from '../assets/images/hero_wonder_world_real_1796905745461.jpg';
import iconWonderWorld from '../assets/images/icon_wonder_world_1796902521772.jpg';
import badgeMasteryTrophy from '../assets/images/badge_mastery_trophy_1796902521383.jpg';
import {
  ArrowRight,
  Award,
  BookCheck,
  BookOpen,
  CalendarCheck,
  Coins,
  Compass,
  FileSpreadsheet,
  Flame,
  Gamepad2,
  GraduationCap,
  Layers,
  Star,
  Target,
  Volume2,
} from 'lucide-react';
import { LanguageMode, StudentProfile, ViewId, VocabWord } from '../types/vocab';
import { BADGE_DEFINITIONS, getTodayIso } from '../utils/storage';
import { voiceController } from '../utils/voiceController';

interface DashboardViewProps {
  words: VocabWord[];
  questionBankCount: number;
  wordOfTheDay: VocabWord;
  profile: StudentProfile;
  languageMode: LanguageMode;
  onNavigate: (view: ViewId) => void;
  onOpenWordInStudio: (wordId: string) => void;
  onLaunchPracticeMode: (mode: 'synonym' | 'antonym' | 'mixed') => void;
  onLaunchDailyChallenge: () => void;
  onOpenWorksheets: () => void;
  onOpenAnalytics: () => void;
  onOpenLearningLab: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  words,
  questionBankCount,
  wordOfTheDay,
  profile,
  languageMode,
  onNavigate,
  onOpenWordInStudio,
  onLaunchPracticeMode,
  onLaunchDailyChallenge,
  onOpenWorksheets,
  onOpenAnalytics,
  onOpenLearningLab,
}) => {
  const totalWords = words.length;
  const learnedCount = profile.learnedWordIds.filter((id) => words.some((w) => w.id === id)).length;
  const remainingCount = Math.max(0, totalWords - learnedCount);
  const overallPercent = totalWords > 0 ? Math.round((learnedCount / totalWords) * 100) : 0;

  const today = getTodayIso();
  const todayWords = profile.dailyActivity[today]?.wordsLearned ?? 0;
  const targetPercent = Math.min(100, Math.round((todayWords / Math.max(1, profile.dailyGoal)) * 100));

  const textbookCount = words.filter((w) => w.sourceType === 'textbook').length;
  const additionalCount = words.filter((w) => w.sourceType === 'additional').length;
  const customCount = words.filter((w) => w.sourceType === 'student').length;

  return (
    <div className="space-y-8">
      {/* Real WONDER WORLD Panoramic Hero Showcase */}
      <section className="relative rounded-3xl overflow-hidden border border-blue-200/80 dark:border-slate-800 shadow-sm bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-900">
        <img
          src={heroWonderWorld}
          alt="Wonder World educational academy floating islands and open golden encyclopedia"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-slate-950/92 via-blue-950/80 to-indigo-950/35"
        />
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 items-end gap-6 p-6 sm:p-8 lg:p-10 min-h-[300px] sm:min-h-[340px]">
          <div className="lg:col-span-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <img
                  src={iconWonderWorld}
                  alt="Wonder World Academy Emblem"
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-xl object-cover border border-white/30 shadow-xs shrink-0"
                />
                <div className="text-xs font-semibold text-cyan-200 tracking-wide leading-snug">
                  WONDER WORLD · POWERED BY VISHWA TECH GROUP · GUIDED BY VISHWENDRA SIR 6350248088
                </div>
              </div>
              <h1
                className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold text-white tracking-tight leading-[1.12] max-w-3xl"
                style={{ textWrap: 'balance' }}
              >
                {languageMode === 'hi'
                  ? 'अंग्रेज़ी शब्दावली, समानार्थी और विलोम में महारत हासिल करें'
                  : 'Master Synonyms & Antonyms for JNVST, Sainik & School Exams'}
              </h1>
              <p className="text-sm sm:text-base text-slate-200 max-w-2xl leading-relaxed">
                {languageMode === 'hi'
                  ? 'कक्षा 3 से 10 और जवाहर नवोदय विद्यालय (कक्षा 6 व 9) के लिए अध्याय 11 का संपूर्ण द्विभाषी अभ्यास, गेम्स, उच्चारण और मॉक टेस्ट।'
                  : 'Complete bilingual Chapter 11 textbook & entrance training for Classes 3–10, JNVST Class 6 & 9, Sainik School, Army School, and CBSE learners — works 100% offline.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('studio')}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-500 hover:bg-blue-400 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 shadow-sm"
              >
                <BookOpen className="w-4 h-4" />
                Start Learning Studio
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('exam')}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/95 hover:bg-white text-slate-900 text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <GraduationCap className="w-4 h-4 text-indigo-700" />
                JNVST Class 9 Mock Test
              </button>
              <button
                type="button"
                onClick={onOpenWorksheets}
                className="min-h-[44px] px-3.5 py-2.5 rounded-xl border border-white/30 bg-slate-950/45 hover:bg-slate-950/65 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 backdrop-blur-xs"
              >
                <FileSpreadsheet className="w-4 h-4 text-cyan-300" />
                Print Worksheets
              </button>
            </div>

            <div className="text-xs text-slate-200/90 flex flex-wrap items-center gap-x-2 gap-y-1 pt-3 border-t border-white/15 tabular-nums">
              <span>{totalWords} Unique Words ({textbookCount} Ch.11 + {additionalCount + customCount} Bank)</span>
              <span aria-hidden="true">·</span>
              <span>{questionBankCount.toLocaleString()}+ Verified Questions</span>
              <span aria-hidden="true">·</span>
              <span>Classes 3–10 &amp; 5 Entrance Tracks</span>
              <span aria-hidden="true">·</span>
              <span>10 Games &amp; Smart Test Generator</span>
            </div>
          </div>
        </div>
      </section>

      {/* All 8 Required Professional Dashboard Cards */}
      <section aria-labelledby="dashboard-overview-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 id="dashboard-overview-heading" className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              Learning Dashboard
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Welcome back, {profile.name} ({profile.studentClass}) · {profile.streakDays}-day streak
            </p>
          </div>
          <div className="flex items-center gap-4 text-sm font-semibold tabular-nums">
            <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
              <Star className="w-4 h-4 fill-current" /> {profile.stars} Stars
            </span>
            <span className="inline-flex items-center gap-1.5 text-blue-600 dark:text-blue-400">
              <Coins className="w-4 h-4" /> {profile.coins} Coins
            </span>
            <span className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
              <Flame className="w-4 h-4" /> {profile.streakDays}d
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Total Vocabulary Words */}
          <button
            type="button"
            onClick={() => onNavigate('explorer')}
            className="text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 hover:border-blue-400 dark:hover:border-blue-600 transition-colors flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                1. Total Vocabulary Words
              </span>
              <Layers className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <div
                data-testid="total-vocab-count"
                className="font-display text-3xl font-extrabold text-slate-900 dark:text-white tabular-nums"
              >
                {totalWords}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                {textbookCount} textbook · {questionBankCount.toLocaleString()}+ questions
              </div>
            </div>
          </button>

          {/* Card 2: Words Learned */}
          <button
            type="button"
            onClick={() => onNavigate('studio')}
            className="text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 hover:border-emerald-400 dark:hover:border-emerald-600 transition-colors flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">2. Words Learned</span>
              <BookCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <div
                data-testid="words-learned-count"
                className="font-display text-3xl font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums"
              >
                {learnedCount}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                {overallPercent}% of vocabulary mastered
              </div>
            </div>
          </button>

          {/* Card 3: Words Remaining */}
          <button
            type="button"
            onClick={() => onNavigate('studio')}
            className="text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 hover:border-violet-400 dark:hover:border-violet-600 transition-colors flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">3. Words Remaining</span>
              <BookOpen className="w-5 h-5 text-violet-600 dark:text-violet-400" />
            </div>
            <div>
              <div className="font-display text-3xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                {remainingCount}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Tap to continue learning next word
              </div>
            </div>
          </button>

          {/* Card 4: Synonyms Practice */}
          <button
            type="button"
            onClick={() => onLaunchPracticeMode('synonym')}
            className="text-left rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white p-5 hover:opacity-95 transition-opacity flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-blue-100">4. Synonyms Practice</span>
              <Compass className="w-5 h-5 text-cyan-200" />
            </div>
            <div>
              <div className="font-display text-xl font-bold">Similar Meanings</div>
              <div className="text-xs text-blue-100 mt-1 inline-flex items-center gap-1">
                Start 10-question quiz <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </div>
          </button>

          {/* Card 5: Antonyms Practice */}
          <button
            type="button"
            onClick={() => onLaunchPracticeMode('antonym')}
            className="text-left rounded-2xl bg-gradient-to-br from-violet-600 to-purple-700 text-white p-5 hover:opacity-95 transition-opacity flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-violet-100">5. Antonyms Practice</span>
              <Target className="w-5 h-5 text-violet-200" />
            </div>
            <div>
              <div className="font-display text-xl font-bold">Opposite Meanings</div>
              <div className="text-xs text-violet-100 mt-1 inline-flex items-center gap-1">
                Start 10-question quiz <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </div>
          </button>

          {/* Card 6: Today's Learning Target */}
          <button
            type="button"
            onClick={() => onNavigate('tools')}
            className="text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 hover:border-cyan-400 dark:hover:border-cyan-600 transition-colors flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                6. Today&apos;s Learning Target
              </span>
              <CalendarCheck className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
            </div>
            <div>
              <div className="flex items-baseline justify-between">
                <span className="font-display text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                  {todayWords} / {profile.dailyGoal}
                </span>
                <span className="text-xs font-semibold text-cyan-700 dark:text-cyan-400 tabular-nums">
                  {targetPercent}%
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 mt-2 overflow-hidden">
                <div
                  className="h-full bg-cyan-600 rounded-full transition-all"
                  style={{ width: `${targetPercent}%` }}
                />
              </div>
            </div>
          </button>

          {/* Card 7: Daily Quiz */}
          <button
            type="button"
            onClick={onLaunchDailyChallenge}
            className="text-left rounded-2xl bg-gradient-to-br from-cyan-600 to-blue-700 text-white p-5 hover:opacity-95 transition-opacity flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-cyan-100">7. Daily Quiz</span>
              <Gamepad2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-display text-xl font-bold">
                {profile.dailyChallengeCompletedDate === today ? 'Completed Today' : 'Daily Challenge'}
              </div>
              <div className="text-xs text-cyan-100 mt-1 inline-flex items-center gap-1">
                Earn +30 Coins &amp; +20 Stars <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </div>
          </button>

          {/* Card 8: Student Progress & Analytics */}
          <button
            type="button"
            onClick={onOpenAnalytics}
            className="text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 hover:border-blue-400 dark:hover:border-blue-600 transition-colors flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">8. Student Analytics</span>
              <Award className="w-5 h-5 text-amber-500" />
            </div>
            <div>
              <div className="font-display text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                {profile.badges.length} / {BADGE_DEFINITIONS.length} Badges
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                {profile.examHistory.length} tests · {profile.weakWordIds.length} weak · View Analytics →
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* Word of the Day + Student Progress & Quick Modules */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Word of the Day Card */}
        <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-7 flex flex-col justify-between gap-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-violet-700 dark:text-violet-400">
                Word of the Day · {wordOfTheDay.sourceReference}
              </div>
              <h3 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
                {wordOfTheDay.word}
              </h3>
              <div className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                {wordOfTheDay.partOfSpeech} · {wordOfTheDay.pronunciation} ·{' '}
                <span className="font-hindi font-semibold text-blue-700 dark:text-blue-400">
                  {wordOfTheDay.hindiMeaning}
                </span>
              </div>
            </div>
            <button
              type="button"
              aria-label={`Listen to ${wordOfTheDay.word}`}
              onClick={() => voiceController.speak(wordOfTheDay.word, 'en')}
              className="min-h-[44px] min-w-[44px] rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60 flex items-center justify-center shrink-0"
            >
              <Volume2 className="w-5 h-5" />
            </button>
          </div>

          <p className="text-sm sm:text-base text-slate-700 dark:text-slate-200 leading-relaxed">
            {wordOfTheDay.definition}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div>
              <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                Synonyms (समानार्थी)
              </div>
              <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
                {wordOfTheDay.synonyms.map((s) => s.word).join(', ')}
              </div>
            </div>
            <div>
              <div className="text-xs font-semibold text-rose-700 dark:text-rose-400 mb-1">
                Antonyms (विलोम)
              </div>
              <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
                {wordOfTheDay.antonyms.map((a) => a.word).join(', ')}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="text-xs text-slate-600 dark:text-slate-400 font-hindi">
              Memory Trick: {wordOfTheDay.memoryTrick}
            </div>
            <button
              type="button"
              onClick={() => onOpenWordInStudio(wordOfTheDay.id)}
              className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              Study in Word Studio
            </button>
          </div>
        </div>

        {/* Achievement Crest & Progress Summary */}
        <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-7 flex flex-col justify-between gap-5">
          <div className="flex items-center gap-4">
            <img
              src={badgeMasteryTrophy}
              alt="Academic achievement laurel emblem"
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-2xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
            />
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Mastery Journey
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Earn stars, coins, badges, and printable certificates.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-slate-600 dark:text-slate-300">Overall Vocabulary Mastery</span>
              <span className="text-blue-700 dark:text-blue-400 tabular-nums">
                {learnedCount} / {totalWords} ({overallPercent}%)
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 rounded-full transition-all"
                style={{ width: `${overallPercent}%` }}
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Unlocked Achievements
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {BADGE_DEFINITIONS.slice(0, 4).map((b) => {
                const earned = profile.badges.includes(b.id);
                return (
                  <div key={b.id} className="py-2 flex items-center justify-between gap-2">
                    <span className={earned ? 'font-semibold text-slate-900 dark:text-white' : 'text-slate-400'}>
                      {b.title}
                    </span>
                    <span className={earned ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-slate-400'}>
                      {earned ? 'Unlocked' : 'Locked'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <button
              type="button"
              onClick={onOpenAnalytics}
              className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              Student Analytics
            </button>
            <button
              type="button"
              onClick={onOpenLearningLab}
              className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              Learning Lab
            </button>
            <button
              type="button"
              onClick={() => onNavigate('games')}
              className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              Play 10 Games
            </button>
            <button
              type="button"
              onClick={() => onNavigate('practice')}
              className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              Smart Test Bank
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
