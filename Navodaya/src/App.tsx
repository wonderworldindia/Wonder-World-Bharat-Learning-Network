import { useEffect, useMemo, useState } from 'react';
import { buildBuiltInQuestionBank, mergeQuestionBank } from './data/questionBank';
import { getWordOfTheDay, mergeVocabCategories } from './data/vocabDatabase';
import {
  BankQuestion,
  CustomQuestion,
  ExamAttemptRecord,
  GameId,
  LanguageMode,
  PracticeModeId,
  QuestionTopicId,
  StudentProfile,
  TopicPerformance,
  ViewId,
  VocabWord,
} from './types/vocab';
import { SRSQuality, updateSRSRecord } from './utils/srsEngine';
import { soundFx } from './utils/soundEffects';
import {
  createDefaultProfile,
  evaluateBadges,
  getTodayIso,
  loadPersistedStore,
  PersistedStore,
  savePersistedStore,
} from './utils/storage';
import { AppShell } from './components/AppShell';
import { DashboardView } from './components/DashboardView';
import { WordStudioView } from './components/WordStudioView';
import { ExplorerView } from './components/ExplorerView';
import { GamesView } from './components/GamesView';
import { PracticeView } from './components/PracticeView';
import { ExamView } from './components/ExamView';
import { AiTutorView } from './components/AiTutorView';
import { AiVideoLessonView } from './components/AiVideoLessonView';
import { TeacherPanelView } from './components/TeacherPanelView';
import { ToolsTab, ToolsView } from './components/ToolsView';
import { VoiceStudioDrawer } from './components/VoiceStudioDrawer';
import { ParentDashboardView } from './components/ParentDashboardView';
import { LearnerOnboarding } from './components/LearnerOnboarding';

export default function App() {
  const [store, setStore] = useState<PersistedStore>(() => loadPersistedStore());
  const [showOnboarding, setShowOnboarding] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !window.localStorage.getItem('wonder_world_vocab_master_v1') && !window.localStorage.getItem('wonder_world_onboarding_complete_v1');
  });
  const [activeView, setActiveView] = useState<ViewId>('dashboard');
  const [selectedWordId, setSelectedWordId] = useState<string>('JNV-001');
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [fullscreenStudio, setFullscreenStudio] = useState(false);

  const [pendingPracticeMode, setPendingPracticeMode] = useState<PracticeModeId | null>(null);
  const [pendingPracticeTopic, setPendingPracticeTopic] = useState<QuestionTopicId | null>(null);
  const [pendingGameId, setPendingGameId] = useState<GameId | null>(null);
  const [toolsInitialTab, setToolsInitialTab] = useState<ToolsTab>('analytics');

  // Persist to localStorage on every store update
  useEffect(() => {
    savePersistedStore(store);
  }, [store]);

  // Sync Tailwind v4 `.dark` class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (store.darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [store.darkMode]);

  // Sync sound mute
  useEffect(() => {
    soundFx.muted = store.soundMuted;
  }, [store.soundMuted]);

  const allWords = useMemo(
    () => mergeVocabCategories(store.textbookWords, store.additionalWords, store.studentWords),
    [store.textbookWords, store.additionalWords, store.studentWords],
  );

  const builtInQuestions = useMemo(() => buildBuiltInQuestionBank(allWords), [allWords]);

  const questionBank = useMemo(
    () =>
      mergeQuestionBank(
        builtInQuestions,
        store.customQuestions,
        store.questionOverrides,
        store.deletedQuestionIds,
      ),
    [builtInQuestions, store.customQuestions, store.questionOverrides, store.deletedQuestionIds],
  );

  const activeProfile = useMemo(
    () => store.profiles.find((p) => p.id === store.activeProfileId) ?? store.profiles[0],
    [store.profiles, store.activeProfileId],
  );

  const wordOfTheDay = useMemo(() => getWordOfTheDay(allWords), [allWords]);

  const selectedWord = useMemo(
    () => allWords.find((w) => w.id === selectedWordId) ?? allWords[0],
    [allWords, selectedWordId],
  );

  const mutateActiveProfile = (updater: (p: StudentProfile) => StudentProfile) => {
    setStore((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) => {
        if (p.id !== prev.activeProfileId) return p;
        const updated = updater(p);
        return { ...updated, badges: evaluateBadges(updated) };
      }),
    }));
  };

  const mergeTopicStats = (
    existing: Record<string, TopicPerformance> | undefined,
    incoming: Record<string, TopicPerformance> | undefined,
  ): Record<string, TopicPerformance> => {
    const out: Record<string, TopicPerformance> = { ...(existing ?? {}) };
    if (!incoming) return out;
    for (const [topic, stat] of Object.entries(incoming)) {
      const prev = out[topic] ?? { attempted: 0, correct: 0 };
      out[topic] = {
        attempted: prev.attempted + stat.attempted,
        correct: prev.correct + stat.correct,
      };
    }
    return out;
  };

  const bumpTodayActivity = (
    p: StudentProfile,
    delta: Partial<{
      wordsLearned: number;
      quizzesCompleted: number;
      gamesPlayed: number;
      questionsAttempted: number;
      correctAnswers: number;
    }>,
  ): StudentProfile['dailyActivity'] => {
    const today = getTodayIso();
    const cur = p.dailyActivity[today] ?? {
      date: today,
      wordsLearned: 0,
      quizzesCompleted: 0,
      gamesPlayed: 0,
      minutesStudied: 0,
      questionsAttempted: 0,
      correctAnswers: 0,
    };
    return {
      ...p.dailyActivity,
      [today]: {
        ...cur,
        wordsLearned: Math.max(0, cur.wordsLearned + (delta.wordsLearned ?? 0)),
        quizzesCompleted: cur.quizzesCompleted + (delta.quizzesCompleted ?? 0),
        gamesPlayed: cur.gamesPlayed + (delta.gamesPlayed ?? 0),
        minutesStudied: cur.minutesStudied + 2,
        questionsAttempted: (cur.questionsAttempted ?? 0) + (delta.questionsAttempted ?? 0),
        correctAnswers: (cur.correctAnswers ?? 0) + (delta.correctAnswers ?? 0),
      },
    };
  };

  const handleToggleLearned = (wordId: string) => {
    mutateActiveProfile((p) => {
      const exists = p.learnedWordIds.includes(wordId);
      if (exists) {
        return {
          ...p,
          learnedWordIds: p.learnedWordIds.filter((id) => id !== wordId),
          dailyActivity: bumpTodayActivity(p, { wordsLearned: -1 }),
        };
      }
      soundFx.playCelebrate();
      return {
        ...p,
        learnedWordIds: [...p.learnedWordIds, wordId],
        weakWordIds: p.weakWordIds.filter((id) => id !== wordId),
        stars: p.stars + 10,
        coins: p.coins + 5,
        srs: {
          ...p.srs,
          [wordId]: updateSRSRecord(p.srs[wordId], wordId, 'good'),
        },
        dailyActivity: bumpTodayActivity(p, { wordsLearned: 1 }),
      };
    });
  };

  const handleToggleFavourite = (wordId: string) => {
    mutateActiveProfile((p) => ({
      ...p,
      favouriteWordIds: p.favouriteWordIds.includes(wordId)
        ? p.favouriteWordIds.filter((id) => id !== wordId)
        : [...p.favouriteWordIds, wordId],
    }));
  };

  const handleToggleWeak = (wordId: string) => {
    mutateActiveProfile((p) => ({
      ...p,
      weakWordIds: p.weakWordIds.includes(wordId)
        ? p.weakWordIds.filter((id) => id !== wordId)
        : [...p.weakWordIds, wordId],
    }));
  };

  const handleRateSRS = (wordId: string, quality: SRSQuality) => {
    mutateActiveProfile((p) => {
      const updatedRec = updateSRSRecord(p.srs[wordId], wordId, quality);
      const isNowWeak = quality === 'again';
      const nextWeak = isNowWeak
        ? Array.from(new Set([...p.weakWordIds, wordId]))
        : p.weakWordIds.filter((id) => id !== wordId);
      const nextLearned =
        updatedRec.status === 'learned'
          ? Array.from(new Set([...p.learnedWordIds, wordId]))
          : p.learnedWordIds;
      return {
        ...p,
        srs: { ...p.srs, [wordId]: updatedRec },
        weakWordIds: nextWeak,
        learnedWordIds: nextLearned,
        stars: p.stars + (quality === 'again' ? 1 : 5),
        coins: p.coins + (quality === 'again' ? 0 : 3),
        dailyActivity: bumpTodayActivity(p, { wordsLearned: quality === 'again' ? 0 : 1 }),
      };
    });
  };

  const handleRecordSearch = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    mutateActiveProfile((p) => ({
      ...p,
      searchHistory: [clean, ...p.searchHistory.filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(0, 12),
    }));
  };

  const handleCompleteGame = (payload: {
    gameId: GameId;
    score: number;
    maxScore: number;
    starsEarned: number;
    coinsEarned: number;
    isDailyChallenge?: boolean;
    completedDailyQuestionIds?: string[];
    missedDailyQuestionIds?: string[];
    clearedDailyQuestionIds?: string[];
  }) => {
    mutateActiveProfile((p) => {
      const nextCompletedDaily = payload.completedDailyQuestionIds
        ? Array.from(new Set([...(p.completedDailyQuestionIds ?? []), ...payload.completedDailyQuestionIds]))
        : p.completedDailyQuestionIds ?? [];
      const clearedSet = new Set(payload.clearedDailyQuestionIds ?? []);
      const nextMissedDaily = Array.from(
        new Set([
          ...(p.dailyMissedQuestionIds ?? []).filter((id) => !clearedSet.has(id)),
          ...(payload.missedDailyQuestionIds ?? []),
        ]),
      );

      return {
        ...p,
        stars: p.stars + payload.starsEarned,
        coins: p.coins + payload.coinsEarned,
        dailyChallengeCompletedDate: payload.isDailyChallenge ? getTodayIso() : p.dailyChallengeCompletedDate,
        completedDailyQuestionIds: nextCompletedDaily,
        dailyMissedQuestionIds: nextMissedDaily,
        dailyActivity: bumpTodayActivity(p, {
          gamesPlayed: 1,
          questionsAttempted: payload.maxScore,
          correctAnswers: payload.score,
        }),
      };
    });
  };

  const handleFinishPractice = (payload: {
    mode: PracticeModeId | 'smart-test';
    title: string;
    totalQuestions: number;
    correctCount: number;
    weakWordIds: string[];
    topicBreakdown?: Record<string, { attempted: number; correct: number }>;
  }) => {
    const pct = payload.totalQuestions > 0 ? Math.round((payload.correctCount / payload.totalQuestions) * 100) : 0;
    const record: ExamAttemptRecord = {
      id: `prac-${Date.now()}`,
      date: new Date().toISOString(),
      title: payload.title,
      level: payload.mode,
      totalQuestions: payload.totalQuestions,
      correctCount: payload.correctCount,
      incorrectCount: payload.totalQuestions - payload.correctCount,
      unansweredCount: 0,
      percentage: pct,
      timeSpentSeconds: 0,
      weakWordIds: payload.weakWordIds,
      topicBreakdown: payload.topicBreakdown,
    };
    mutateActiveProfile((p) => {
      const nextSrs = { ...p.srs };
      for (const wid of payload.weakWordIds) {
        nextSrs[wid] = updateSRSRecord(nextSrs[wid], wid, 'again');
      }
      return {
        ...p,
        stars: p.stars + Math.max(5, Math.round(pct / 5)),
        coins: p.coins + Math.max(5, Math.round(pct / 4)),
        weakWordIds: Array.from(new Set([...p.weakWordIds, ...payload.weakWordIds])),
        srs: nextSrs,
        topicStats: mergeTopicStats(p.topicStats, payload.topicBreakdown),
        examHistory: [record, ...p.examHistory].slice(0, 40),
        dailyActivity: bumpTodayActivity(p, {
          quizzesCompleted: 1,
          questionsAttempted: payload.totalQuestions,
          correctAnswers: payload.correctCount,
        }),
      };
    });
  };

  const handleSaveExamResult = (attempt: ExamAttemptRecord) => {
    mutateActiveProfile((p) => {
      const nextSrs = { ...p.srs };
      for (const wid of attempt.weakWordIds) {
        nextSrs[wid] = updateSRSRecord(nextSrs[wid], wid, 'again');
      }
      return {
        ...p,
        stars: p.stars + Math.max(10, Math.round(attempt.percentage / 3)),
        coins: p.coins + Math.max(10, Math.round(attempt.percentage / 2)),
        weakWordIds: Array.from(new Set([...p.weakWordIds, ...attempt.weakWordIds])),
        srs: nextSrs,
        topicStats: mergeTopicStats(p.topicStats, attempt.topicBreakdown),
        examHistory: [attempt, ...p.examHistory].slice(0, 40),
        dailyActivity: bumpTodayActivity(p, {
          quizzesCompleted: 1,
          questionsAttempted: attempt.correctCount + attempt.incorrectCount,
          correctAnswers: attempt.correctCount,
        }),
      };
    });
  };

  // Teacher Panel mutations keeping 3 categories separate
  const handleAddWord = (word: VocabWord) => {
    setStore((prev) => ({
      ...prev,
      studentWords: [word, ...prev.studentWords],
    }));
  };

  const handleUpdateWord = (updated: VocabWord) => {
    setStore((prev) => ({
      ...prev,
      textbookWords: prev.textbookWords.map((w) => (w.id === updated.id ? updated : w)),
      additionalWords: prev.additionalWords.map((w) => (w.id === updated.id ? updated : w)),
      studentWords: prev.studentWords.map((w) => (w.id === updated.id ? updated : w)),
    }));
  };

  const handleDeleteWord = (target: VocabWord) => {
    setStore((prev) => ({
      ...prev,
      textbookWords: prev.textbookWords.filter((w) => w.id !== target.id),
      additionalWords: prev.additionalWords.filter((w) => w.id !== target.id),
      studentWords: prev.studentWords.filter((w) => w.id !== target.id),
    }));
  };

  const handleBulkAddWords = (newWords: VocabWord[]) => {
    setStore((prev) => ({
      ...prev,
      studentWords: [...newWords, ...prev.studentWords],
    }));
  };

  const handleAddCustomQuestion = (q: CustomQuestion) => {
    setStore((prev) => ({
      ...prev,
      customQuestions: [q, ...prev.customQuestions],
    }));
  };

  const handleUpdateQuestion = (id: string, patch: Partial<BankQuestion>) => {
    setStore((prev) => ({
      ...prev,
      questionOverrides: {
        ...prev.questionOverrides,
        [id]: { ...(prev.questionOverrides[id] ?? {}), ...patch },
      },
    }));
  };

  const handleDeleteQuestion = (id: string) => {
    setStore((prev) => ({
      ...prev,
      customQuestions: prev.customQuestions.filter((q) => q.id !== id),
      deletedQuestionIds: Array.from(new Set([...prev.deletedQuestionIds, id])),
    }));
  };

  const handleBulkAddQuestions = (questions: CustomQuestion[]) => {
    setStore((prev) => ({
      ...prev,
      customQuestions: [...questions, ...prev.customQuestions],
    }));
  };

  const handleResetProgress = () => {
    mutateActiveProfile((p) => {
      const fresh = createDefaultProfile(p.name, p.studentClass);
      return { ...fresh, id: p.id, dailyGoal: p.dailyGoal };
    });
  };

  const openWordInStudio = (wordId: string) => {
    setSelectedWordId(wordId);
    setActiveView('studio');
  };

  const openToolsTab = (tab: ToolsTab) => {
    setToolsInitialTab(tab);
    setActiveView('tools');
  };

  const openWorksheetsInMainApp = () => openToolsTab('worksheets');

  const finishOnboarding = (name: string, studentClass: string) => {
    const profile = createDefaultProfile(name, studentClass);
    setStore((prev) => ({
      ...prev,
      profiles: [profile, ...prev.profiles.filter((p) => !(p.name === 'Aarav Sharma' && p.studentClass === 'JNVST Class 9'))],
      activeProfileId: profile.id,
    }));
    window.localStorage.setItem('wonder_world_onboarding_complete_v1', 'true');
    setShowOnboarding(false);
  };

  if (showOnboarding) return <LearnerOnboarding onComplete={finishOnboarding} />;

  return (
    <>
      <AppShell
        activeView={activeView}
        onNavigate={(v) => {
          setFullscreenStudio(false);
          setActiveView(v);
        }}
        languageMode={store.languageMode}
        onChangeLanguage={(mode: LanguageMode) => setStore((prev) => ({ ...prev, languageMode: mode }))}
        darkMode={store.darkMode}
        onToggleDarkMode={() => setStore((prev) => ({ ...prev, darkMode: !prev.darkMode }))}
        soundMuted={store.soundMuted}
        onToggleSound={() => setStore((prev) => ({ ...prev, soundMuted: !prev.soundMuted }))}
        onOpenVoiceStudio={() => setVoiceOpen(true)}
        onOpenWorksheets={openWorksheetsInMainApp}
        profile={activeProfile}
        fullscreen={fullscreenStudio && activeView === 'studio'}
      >
        {activeView === 'dashboard' && (
          <DashboardView
            words={allWords}
            questionBankCount={questionBank.length}
            wordOfTheDay={wordOfTheDay}
            profile={activeProfile}
            languageMode={store.languageMode}
            onNavigate={setActiveView}
            onOpenWordInStudio={openWordInStudio}
            onLaunchPracticeMode={(mode) => {
              setPendingPracticeTopic(null);
              setPendingPracticeMode(mode);
              setActiveView('practice');
            }}
            onLaunchDailyChallenge={() => {
              setPendingGameId('daily-challenge');
              setActiveView('games');
            }}
            onOpenWorksheets={openWorksheetsInMainApp}
            onOpenAnalytics={() => openToolsTab('analytics')}
            onOpenLearningLab={() => openToolsTab('learning-lab')}
          />
        )}

        {activeView === 'studio' && (
          <WordStudioView
            words={allWords}
            selectedWordId={selectedWord?.id ?? allWords[0]?.id ?? ''}
            onSelectWord={setSelectedWordId}
            profile={activeProfile}
            languageMode={store.languageMode}
            fullscreen={fullscreenStudio}
            onToggleFullscreen={() => setFullscreenStudio((f) => !f)}
            onToggleLearned={handleToggleLearned}
            onToggleFavourite={handleToggleFavourite}
            onToggleWeak={handleToggleWeak}
            onRateSRS={handleRateSRS}
            onOpenVideoLesson={(wordId) => {
              setSelectedWordId(wordId);
              setFullscreenStudio(false);
              setActiveView('video-lessons');
            }}
          />
        )}

        {activeView === 'explorer' && (
          <ExplorerView
            words={allWords}
            learnedWordIds={activeProfile.learnedWordIds}
            searchHistory={activeProfile.searchHistory}
            onRecordSearch={handleRecordSearch}
            onOpenWordInStudio={openWordInStudio}
          />
        )}

        {activeView === 'games' && (
          <GamesView
            words={allWords}
            questionBank={questionBank}
            profile={activeProfile}
            initialGameId={pendingGameId}
            onClearInitialGame={() => setPendingGameId(null)}
            onCompleteGame={handleCompleteGame}
          />
        )}

        {activeView === 'practice' && (
          <PracticeView
            words={allWords}
            questionBank={questionBank}
            customQuestions={store.customQuestions}
            languageMode={store.languageMode}
            initialMode={pendingPracticeMode}
            initialTopic={pendingPracticeTopic}
            onClearInitialMode={() => {
              setPendingPracticeMode(null);
              setPendingPracticeTopic(null);
            }}
            onFinishPractice={handleFinishPractice}
          />
        )}

        {activeView === 'exam' && (
          <ExamView
            words={allWords}
            questionBank={questionBank}
            customQuestions={store.customQuestions}
            profile={activeProfile}
            onSaveExamResult={handleSaveExamResult}
          />
        )}

        {activeView === 'tutor' && (
          <AiTutorView
            words={allWords}
            initialWordId={selectedWord?.id}
            languageMode={store.languageMode}
          />
        )}

        {activeView === 'video-lessons' && (
          <AiVideoLessonView
            words={allWords}
            initialWordId={selectedWord?.id}
            profile={activeProfile}
            languageMode={store.languageMode}
            onOpenWordInStudio={openWordInStudio}
            onToggleLearned={handleToggleLearned}
          />
        )}

        {activeView === 'tools' && (
          <ToolsView
            words={allWords}
            questionBank={questionBank}
            totalBankQuestions={questionBank.length}
            wordOfTheDay={wordOfTheDay}
            profiles={store.profiles}
            activeProfile={activeProfile}
            initialTab={toolsInitialTab}
            onOpenWordInStudio={openWordInStudio}
            onSwitchProfile={(id) => setStore((prev) => ({ ...prev, activeProfileId: id }))}
            onCreateProfile={(name, studentClass, dailyGoal) => {
              const p = { ...createDefaultProfile(name, studentClass), dailyGoal };
              setStore((prev) => ({
                ...prev,
                profiles: [...prev.profiles, p],
                activeProfileId: p.id,
              }));
            }}
            onUpdateProfile={(patch) => mutateActiveProfile((p) => ({ ...p, ...patch }))}
            onNavigate={setActiveView}
            onLaunchPracticeTopic={(topic) => {
              setPendingPracticeMode(null);
              setPendingPracticeTopic(topic);
              setActiveView('practice');
            }}
            onLaunchGame={(gameId) => {
              setPendingGameId(gameId);
              setActiveView('games');
            }}
            onLaunchDailyChallenge={() => {
              setPendingGameId('daily-challenge');
              setActiveView('games');
            }}
            onToggleWeak={handleToggleWeak}
            onMarkLearned={(wordId) => {
              if (!activeProfile.learnedWordIds.includes(wordId)) {
                handleToggleLearned(wordId);
              }
            }}
          />
        )}

        {activeView === 'parent' && <ParentDashboardView profiles={store.profiles} />}

        {activeView === 'teacher' && (
          <TeacherPanelView
            words={allWords}
            questionBank={questionBank}
            customQuestions={store.customQuestions}
            profile={activeProfile}
            onAddWord={handleAddWord}
            onUpdateWord={handleUpdateWord}
            onDeleteWord={handleDeleteWord}
            onBulkAddWords={handleBulkAddWords}
            onAddCustomQuestion={handleAddCustomQuestion}
            onUpdateQuestion={handleUpdateQuestion}
            onDeleteQuestion={handleDeleteQuestion}
            onBulkAddQuestions={handleBulkAddQuestions}
            onResetProgress={handleResetProgress}
          />
        )}
      </AppShell>

      <VoiceStudioDrawer
        open={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        sampleWord={selectedWord}
      />
    </>
  );
}
