import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  BarChart3,
  Bookmark,
  BookOpen,
  Brain,
  Calendar,
  Dices,
  FileSpreadsheet,
  History,
  Printer,
  UserPlus,
  Users,
  Volume2,
} from 'lucide-react';
import { BankQuestion, GameId, QuestionTopicId, StudentProfile, ViewId, VocabWord } from '../types/vocab';
import { buildRevisionQueue } from '../utils/srsEngine';
import { BADGE_DEFINITIONS } from '../utils/storage';
import { voiceController } from '../utils/voiceController';
import { AdvancedLearningLab } from './AdvancedLearningLab';
import { AnalyticsView } from './AnalyticsView';
import { WorksheetGenerator } from './WorksheetGenerator';

export type ToolsTab =
  | 'analytics'
  | 'learning-lab'
  | 'worksheets'
  | 'dictionary'
  | 'random'
  | 'planner'
  | 'notebooks'
  | 'profile'
  | 'deploy-guide';

interface ToolsViewProps {
  words: VocabWord[];
  questionBank: BankQuestion[];
  totalBankQuestions: number;
  wordOfTheDay: VocabWord;
  profiles: StudentProfile[];
  activeProfile: StudentProfile;
  initialTab?: ToolsTab;
  onOpenWordInStudio: (wordId: string) => void;
  onSwitchProfile: (profileId: string) => void;
  onCreateProfile: (name: string, studentClass: string, dailyGoal: number) => void;
  onUpdateProfile: (patch: Partial<Pick<StudentProfile, 'name' | 'studentClass' | 'dailyGoal'>>) => void;
  onNavigate: (view: ViewId) => void;
  onLaunchPracticeTopic: (topic: QuestionTopicId) => void;
  onLaunchGame: (gameId: GameId) => void;
  onLaunchDailyChallenge: () => void;
  onToggleWeak: (wordId: string) => void;
  onMarkLearned: (wordId: string) => void;
}

export const ToolsView: React.FC<ToolsViewProps> = ({
  words,
  questionBank,
  totalBankQuestions,
  wordOfTheDay,
  profiles,
  activeProfile,
  initialTab = 'analytics',
  onOpenWordInStudio,
  onSwitchProfile,
  onCreateProfile,
  onUpdateProfile,
  onNavigate,
  onLaunchPracticeTopic,
  onLaunchGame,
  onLaunchDailyChallenge,
  onToggleWeak,
  onMarkLearned,
}) => {
  const [tab, setTab] = useState<ToolsTab>(initialTab);
  const [dictLetter, setDictLetter] = useState('A');
  const [randomWord, setRandomWord] = useState<VocabWord>(wordOfTheDay);

  // Profile form state
  const [editName, setEditName] = useState(activeProfile.name);
  const [editClass, setEditClass] = useState(activeProfile.studentClass);
  const [editGoal, setEditGoal] = useState(activeProfile.dailyGoal);
  const [newProfileName, setNewProfileName] = useState('');
  const [newProfileClass, setNewProfileClass] = useState('Class 6');

  React.useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  React.useEffect(() => {
    setEditName(activeProfile.name);
    setEditClass(activeProfile.studentClass);
    setEditGoal(activeProfile.dailyGoal);
  }, [activeProfile.id, activeProfile.name, activeProfile.studentClass, activeProfile.dailyGoal]);

  const revisionQueue = useMemo(
    () => buildRevisionQueue(words, activeProfile.srs, activeProfile.weakWordIds, 12),
    [words, activeProfile.srs, activeProfile.weakWordIds],
  );

  const favouriteWords = words.filter((w) => activeProfile.favouriteWordIds.includes(w.id));
  const weakWords = words.filter((w) => activeProfile.weakWordIds.includes(w.id));

  // Build 28-day vocabulary calendar grid
  const calendarDays = useMemo(() => {
    const out: { iso: string; label: string; count: number }[] = [];
    const today = new Date();
    for (let i = 27; i >= 0; i--) {
      const d = new Date(today.getTime() - i * 86400000);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const act = activeProfile.dailyActivity[iso];
      out.push({
        iso,
        label: `${d.getDate()} ${d.toLocaleString('en', { month: 'short' })}`,
        count: (act?.wordsLearned ?? 0) + (act?.quizzesCompleted ?? 0) + (act?.gamesPlayed ?? 0),
      });
    }
    return out;
  }, [activeProfile.dailyActivity]);

  const rollRandomWord = () => {
    const idx = Math.floor(Math.random() * words.length);
    setRandomWord(words[idx]);
  };

  const dictWords = words
    .filter((w) => w.word.toUpperCase().startsWith(dictLetter))
    .sort((a, b) => a.word.localeCompare(b.word));

  return (
    <div className="space-y-6">
      <div className="no-print">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
          Smart Tools, Worksheets &amp; Student Hub
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Student Analytics, Advanced Learning Lab, Printable Worksheets, A–Z Dictionary, Revision Calendar, Notebooks &amp; Profiles.
        </p>
      </div>

      {/* Tool Tabs */}
      <div role="tablist" aria-label="Smart tools navigation" className="no-print flex items-center gap-1.5 overflow-x-auto sm:overflow-visible sm:flex-wrap pb-1">
        {(
          [
            { id: 'analytics', label: 'Student Analytics', icon: <BarChart3 className="w-3.5 h-3.5" /> },
            { id: 'learning-lab', label: 'Advanced Learning Lab', icon: <Brain className="w-3.5 h-3.5" /> },
            { id: 'worksheets', label: 'Printable Worksheets', icon: <FileSpreadsheet className="w-3.5 h-3.5" /> },
            { id: 'dictionary', label: 'A–Z Dictionary', icon: <BookOpen className="w-3.5 h-3.5" /> },
            { id: 'random', label: 'Random & Word of Day', icon: <Dices className="w-3.5 h-3.5" /> },
            { id: 'planner', label: 'Calendar & Revision', icon: <Calendar className="w-3.5 h-3.5" /> },
            { id: 'notebooks', label: 'Favourites & Weak List', icon: <Bookmark className="w-3.5 h-3.5" /> },
            { id: 'profile', label: 'Student Profile & Badges', icon: <Users className="w-3.5 h-3.5" /> },
            { id: 'deploy-guide', label: 'Offline & GitHub Guide', icon: <History className="w-3.5 h-3.5" /> },
          ] as { id: ToolsTab; label: string; icon: React.ReactNode }[]
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors ${
              tab === t.id
                ? 'bg-blue-600 text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB: Student Analytics Dashboard */}
      {tab === 'analytics' && (
        <AnalyticsView
          words={words}
          profile={activeProfile}
          totalBankQuestions={totalBankQuestions}
          onOpenWordInStudio={onOpenWordInStudio}
          onLaunchPracticeTopic={onLaunchPracticeTopic}
          onNavigate={onNavigate}
          onLaunchDailyChallenge={onLaunchDailyChallenge}
        />
      )}

      {/* TAB: Advanced Learning Lab */}
      {tab === 'learning-lab' && (
        <AdvancedLearningLab
          words={words}
          profile={activeProfile}
          onOpenWordInStudio={onOpenWordInStudio}
          onNavigate={onNavigate}
          onLaunchGame={onLaunchGame}
          onToggleWeak={onToggleWeak}
          onMarkLearned={onMarkLearned}
        />
      )}

      {/* TAB: Printable Worksheet Generator */}
      {tab === 'worksheets' && (
        <WorksheetGenerator words={words} questionBank={questionBank} profile={activeProfile} />
      )}

      {/* TAB: A-Z Dictionary */}
      {tab === 'dictionary' && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5">
          <div className="flex flex-wrap gap-1">
            {Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i)).map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => setDictLetter(ch)}
                className={`w-9 h-9 rounded-lg text-xs font-bold ${
                  dictLetter === ch
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {ch}
              </button>
            ))}
          </div>

          {dictWords.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
              No dictionary entries starting with &ldquo;{dictLetter}&rdquo; yet. Teachers can add words in the Teacher Panel.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {dictWords.map((w) => (
                <div key={w.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-display text-lg font-bold text-slate-900 dark:text-white">{w.word}</span>
                      <span className="text-xs text-slate-500">{w.partOfSpeech} · {w.pronunciation}</span>
                    </div>
                    <div className="font-hindi text-sm font-semibold text-blue-700 dark:text-blue-400">
                      {w.hindiMeaning}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{w.definition}</p>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Syn: {w.synonyms.map((s) => s.word).join(', ')} · Ant: {w.antonyms.map((a) => a.word).join(', ')}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      aria-label={`Listen to ${w.word}`}
                      onClick={() => voiceController.speak(w.word, 'en')}
                      className="min-h-[40px] min-w-[40px] rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenWordInStudio(w.id)}
                      className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200"
                    >
                      Study
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: Random Word Generator + Word of the Day */}
      {tab === 'random' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-blue-600 dark:text-blue-400">Random Word Generator</div>
              <button
                type="button"
                onClick={rollRandomWord}
                className="min-h-[40px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Dices className="w-4 h-4" /> Pick Random Word
              </button>
            </div>
            <h2 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">{randomWord.word}</h2>
            <div className="font-hindi text-lg font-bold text-blue-700 dark:text-blue-400">{randomWord.hindiMeaning}</div>
            <p className="text-sm text-slate-600 dark:text-slate-300">{randomWord.definition}</p>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Synonyms: {randomWord.synonyms.map((s) => s.word).join(', ')}
              <br />
              Antonyms: {randomWord.antonyms.map((a) => a.word).join(', ')}
            </div>
            <button
              type="button"
              onClick={() => onOpenWordInStudio(randomWord.id)}
              className="min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              Open in Studio
            </button>
          </div>

          <div className="rounded-3xl bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 text-white p-6 space-y-4">
            <div className="text-xs font-bold text-cyan-200">Word of the Day · {new Date().toLocaleDateString()}</div>
            <h2 className="font-display text-3xl font-extrabold">{wordOfTheDay.word}</h2>
            <div className="font-hindi text-lg font-bold text-cyan-200">{wordOfTheDay.hindiMeaning}</div>
            <p className="text-sm text-blue-100">{wordOfTheDay.definition}</p>
            <p className="text-xs text-blue-100 font-hindi">Trick: {wordOfTheDay.memoryTrick}</p>
            <button
              type="button"
              onClick={() => onOpenWordInStudio(wordOfTheDay.id)}
              className="min-h-[42px] px-4 rounded-xl bg-white text-blue-700 text-xs font-bold"
            >
              Practice Word of the Day
            </button>
          </div>
        </div>
      )}

      {/* TAB: Vocabulary Calendar & Daily Revision Planner */}
      {tab === 'planner' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              28-Day Vocabulary Calendar
            </h2>
            <div className="grid grid-cols-7 gap-2">
              {calendarDays.map((d) => (
                <div
                  key={d.iso}
                  title={`${d.label}: ${d.count} activities`}
                  className={`rounded-xl p-2 text-center border text-[11px] tabular-nums ${
                    d.count >= 5
                      ? 'bg-emerald-600 border-emerald-600 text-white font-bold'
                      : d.count >= 1
                        ? 'bg-blue-100 dark:bg-blue-950/60 border-blue-300 dark:border-blue-800 text-blue-800 dark:text-blue-200 font-semibold'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-800 text-slate-400'
                  }`}
                >
                  <div>{d.label.split(' ')[0]}</div>
                  <div className="text-[10px] opacity-80">{d.count}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Daily Revision Planner (Smart SRS Queue)
            </h2>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-80 overflow-y-auto">
              {revisionQueue.map((w) => (
                <div key={w.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-sm text-slate-900 dark:text-white">{w.word}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-hindi">{w.hindiMeaning}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenWordInStudio(w.id)}
                    className="px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-semibold"
                  >
                    Revise
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB: Favourite Words & Difficult Words Notebook */}
      {tab === 'notebooks' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white inline-flex items-center gap-2">
              <Bookmark className="w-5 h-5 text-amber-500" /> Favourite Words ({favouriteWords.length})
            </h2>
            {favouriteWords.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Bookmark any word inside Word Studio to keep it in your Favourite Words list.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {favouriteWords.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => onOpenWordInStudio(w.id)}
                    className="w-full py-3 text-left flex items-center justify-between hover:text-blue-600"
                  >
                    <span className="font-semibold text-sm">{w.word}</span>
                    <span className="text-xs text-slate-500 font-hindi">{w.hindiMeaning}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white inline-flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-rose-500" /> Difficult / Weak Words Notebook ({weakWords.length})
            </h2>
            {weakWords.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Words missed in quizzes or marked difficult automatically appear here for extra revision.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {weakWords.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => onOpenWordInStudio(w.id)}
                    className="w-full py-3 text-left flex items-center justify-between hover:text-rose-600"
                  >
                    <span className="font-semibold text-sm">{w.word}</span>
                    <span className="text-xs text-slate-500 font-hindi">{w.hindiMeaning}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: Student Profiles, Badges & Printable Achievement Certificate */}
      {tab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Student Profile &amp; Daily Goal
            </h2>

            {profiles.length > 1 && (
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-slate-500">Switch Student Profile</div>
                <div className="flex flex-wrap gap-2">
                  {profiles.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onSwitchProfile(p.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                        p.id === activeProfile.id
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {p.name} ({p.studentClass})
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!editName.trim()) return;
                onUpdateProfile({ name: editName.trim(), studentClass: editClass, dailyGoal: editGoal });
              }}
              className="space-y-3"
            >
              <div>
                <label htmlFor="p-name" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Student Name
                </label>
                <input
                  id="p-name"
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="p-class" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Class / Exam
                  </label>
                  <select
                    id="p-class"
                    value={editClass}
                    onChange={(e) => setEditClass(e.target.value)}
                    className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-white"
                  >
                    {[
                      'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10',
                      'JNVST Class 6', 'JNVST Class 9', 'Sainik School', 'Army School', 'General Learner',
                    ].map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="p-goal" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Daily Goal (Words)
                  </label>
                  <input
                    id="p-goal"
                    type="number"
                    min={3}
                    max={50}
                    value={editGoal}
                    onChange={(e) => setEditGoal(Math.max(3, Math.min(50, Number(e.target.value))))}
                    className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="min-h-[42px] px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
              >
                Save Profile Changes
              </button>
            </form>

            {/* Add another student profile */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newProfileName.trim()) return;
                onCreateProfile(newProfileName.trim(), newProfileClass, 10);
                setNewProfileName('');
              }}
              className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5"
            >
              <div className="text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5">
                <UserPlus className="w-4 h-4 text-violet-600" /> Add Another Student Profile
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={newProfileName}
                  onChange={(e) => setNewProfileName(e.target.value)}
                  placeholder="Student name..."
                  aria-label="New student profile name"
                  className="flex-1 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-white"
                />
                <select
                  aria-label="New student class"
                  value={newProfileClass}
                  onChange={(e) => setNewProfileClass(e.target.value)}
                  className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs font-semibold text-slate-900 dark:text-white"
                >
                  <option value="Class 6">Class 6</option>
                  <option value="JNVST Class 6">JNVST Class 6</option>
                  <option value="JNVST Class 9">JNVST Class 9</option>
                  <option value="Sainik School">Sainik School</option>
                </select>
                <button
                  type="submit"
                  className="min-h-[40px] px-4 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold"
                >
                  Create
                </button>
              </div>
            </form>
          </div>

          {/* Badges & Printable Certificate */}
          <div className="lg:col-span-6 space-y-5">
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white inline-flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-500" /> Learning Badges
                </h2>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="no-print min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Printer className="w-3.5 h-3.5" /> Print Certificate
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {BADGE_DEFINITIONS.map((b) => {
                  const earned = activeProfile.badges.includes(b.id);
                  return (
                    <div
                      key={b.id}
                      className={`rounded-xl border p-3 ${
                        earned
                          ? 'border-amber-300 dark:border-amber-700 bg-amber-50/70 dark:bg-amber-950/30'
                          : 'border-slate-200 dark:border-slate-800 opacity-55'
                      }`}
                    >
                      <div className="text-xs font-bold text-slate-900 dark:text-white">{b.title}</div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">{b.description}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-3xl bg-white text-slate-900 border-2 border-blue-600 p-6 text-center space-y-2">
              <div className="text-[11px] font-extrabold tracking-widest text-blue-700">
                WONDER WORLD – VOCABULARY MASTER · PROGRESS CERTIFICATE
              </div>
              <div className="font-display text-2xl font-extrabold">{activeProfile.name}</div>
              <p className="text-xs text-slate-600">
                Class: {activeProfile.studentClass} · Mastered <strong>{activeProfile.learnedWordIds.length}</strong> words ·{' '}
                <strong>{activeProfile.stars}</strong> Stars · <strong>{activeProfile.coins}</strong> Coins
              </p>
              <div className="text-[11px] text-slate-500 pt-1">
                POWERED BY VISHWA TECH GROUP · GUIDED BY VISHWENDRA SIR 6350248088
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: Installation & GitHub Pages Deployment Guide */}
      {tab === 'deploy-guide' && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-5 text-sm text-slate-700 dark:text-slate-300">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Offline Installation &amp; GitHub Pages Deployment Guide
          </h2>
          <div className="space-y-3">
            <h3 className="font-bold text-slate-900 dark:text-white">1. Offline Usage &amp; Mobile App Installation (PWA)</h3>
            <p>
              All {words.length} unique bilingual vocabulary words, {totalBankQuestions.toLocaleString()}+ practice questions across Classes 3–10,
              all 5 competitive mock exams, 10 games, Student Analytics, Advanced Learning Lab, Voice Studio, Printable Worksheets, and the Offline Smart Tutor run directly in your browser without internet.
              On Android Chrome or Desktop Edge/Chrome, click <strong>Install App</strong> to add Wonder World to your home screen.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="font-bold text-slate-900 dark:text-white">2. Deploy Static Build to GitHub Pages</h3>
            <ol className="list-decimal pl-5 space-y-1.5">
              <li>Push this project repository to GitHub.</li>
              <li>Run <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">npm install &amp;&amp; npm run build</code> to generate the static <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">dist/</code> folder.</li>
              <li>In GitHub Repository Settings → Pages, publish the <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">dist</code> output (using GitHub Actions or <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">gh-pages</code> branch).</li>
              <li>Students can open the GitHub Pages link on any phone or computer; all progress saves locally in their browser.</li>
            </ol>
          </div>
        </div>
      )}
    </div>
  );
};
