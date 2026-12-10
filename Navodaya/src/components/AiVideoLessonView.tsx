import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Download,
  Film,
  ListVideo,
  Pause,
  Play,
  RotateCcw,
  Search,
  SkipBack,
  SkipForward,
  Sparkles,
  Upload,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CLASS_LEVEL_META } from '../data/questionBank';
import { ClassLevelId, LanguageMode, StudentProfile, VocabWord } from '../types/vocab';
import {
  AI_TEACHER_AVATARS,
  AiTeacherAvatarId,
  buildWordVideoScript,
  getNarrationForMode,
  getSceneAtTime,
  PRELOADED_VIDEO_LESSONS,
  renderAiTeacherFrame,
  resolvePreloadedLessonWords,
} from '../utils/aiVideoEngine';
import { voiceController } from '../utils/voiceController';

interface AiVideoLessonViewProps {
  words: VocabWord[];
  initialWordId?: string;
  profile: StudentProfile;
  languageMode: LanguageMode;
  onOpenWordInStudio: (wordId: string) => void;
  onToggleLearned: (wordId: string) => void;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const AiVideoLessonView: React.FC<AiVideoLessonViewProps> = ({
  words,
  initialWordId,
  profile,
  languageMode,
  onOpenWordInStudio,
  onToggleLearned,
}) => {
  const [deckTab, setDeckTab] = useState<'preloaded' | 'data-gen'>('preloaded');
  const [stageMode, setStageMode] = useState<'ai-stage' | 'video-file'>('ai-stage');
  const [avatarId, setAvatarId] = useState<AiTeacherAvatarId>('ananya');
  const [activeLessonId, setActiveLessonId] = useState<string>(PRELOADED_VIDEO_LESSONS[0].id);

  // Word selection
  const [selectedWordId, setSelectedWordId] = useState<string>(() => {
    if (initialWordId && words.some((w) => w.id === initialWordId)) return initialWordId;
    const firstLessonWords = resolvePreloadedLessonWords(PRELOADED_VIDEO_LESSONS[0], words);
    return firstLessonWords[0]?.id ?? words[0]?.id ?? '';
  });

  // Sync if user navigated here from Word Studio with a specific word
  useEffect(() => {
    if (initialWordId && words.some((w) => w.id === initialWordId)) {
      setSelectedWordId(initialWordId);
      setCurrentTimeSec(0);
      setIsPlaying(false);
    }
  }, [initialWordId, words]);

  // Data-driven word picker filters
  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState<ClassLevelId | 'all'>('all');
  const [listScope, setListScope] = useState<'all' | 'textbook' | 'weak'>('all');

  // Playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [playbackSpeed, setPlaybackSpeed] = useState<0.8 | 1 | 1.25>(1);
  const [autoAdvance, setAutoAdvance] = useState(true);

  // Real WebM video generator + local custom video upload state
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const [genProgressPct, setGenProgressPct] = useState(0);
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
  const [generatedVideoName, setGeneratedVideoName] = useState<string>('');
  const [uploadedVideoUrl, setUploadedVideoUrl] = useState<string | null>(null);
  const [uploadedVideoName, setUploadedVideoName] = useState<string>('');
  const [videoNotice, setVideoNotice] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImagesRef = useRef<Partial<Record<AiTeacherAvatarId, HTMLImageElement>>>({});
  const [imagesTick, setImagesTick] = useState(0);
  const lastSpokenKeyRef = useRef<string>('');
  const timeRef = useRef<number>(0);

  const activeLesson = useMemo(
    () => PRELOADED_VIDEO_LESSONS.find((l) => l.id === activeLessonId) ?? PRELOADED_VIDEO_LESSONS[0],
    [activeLessonId],
  );

  const lessonWords = useMemo(
    () => resolvePreloadedLessonWords(activeLesson, words),
    [activeLesson, words],
  );

  const currentWord = useMemo(
    () => words.find((w) => w.id === selectedWordId) ?? lessonWords[0] ?? words[0],
    [words, selectedWordId, lessonWords],
  );

  const script = useMemo(() => buildWordVideoScript(currentWord), [currentWord]);
  const avatar = AI_TEACHER_AVATARS[avatarId];
  const { scene: activeScene, sceneIndex } = useMemo(
    () => getSceneAtTime(script.scenes, currentTimeSec),
    [script.scenes, currentTimeSec],
  );

  const filteredDataWords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return words
      .filter((w) => {
        if (listScope === 'textbook' && w.sourceType !== 'textbook') return false;
        if (listScope === 'weak' && !profile.weakWordIds.includes(w.id)) return false;
        if (classFilter !== 'all' && w.classLevel !== classFilter) return false;
        if (!q) return true;
        return (
          w.word.toLowerCase().includes(q) ||
          w.hindiMeaning.includes(searchQuery.trim()) ||
          w.synonyms.some((s) => s.word.toLowerCase().includes(q))
        );
      })
      .slice(0, 60);
  }, [words, searchQuery, classFilter, listScope, profile.weakWordIds]);

  // Preload both classroom avatar images once
  useEffect(() => {
    (['ananya', 'vishwendra'] as AiTeacherAvatarId[]).forEach((id) => {
      if (bgImagesRef.current[id]) return;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        bgImagesRef.current[id] = img;
        setImagesTick((t) => t + 1);
      };
      img.src = AI_TEACHER_AVATARS[id].imageUrl;
    });
  }, []);

  // Revoke object URLs on unmount
  useEffect(() => {
    return () => {
      voiceController.stop();
      if (generatedVideoUrl) URL.revokeObjectURL(generatedVideoUrl);
      if (uploadedVideoUrl) URL.revokeObjectURL(uploadedVideoUrl);
    };
  }, [generatedVideoUrl, uploadedVideoUrl]);

  // Helper to select a new word cleanly
  const selectWordForVideo = useCallback((wordId: string, autoPlay = false) => {
    voiceController.stop();
    lastSpokenKeyRef.current = '';
    setSelectedWordId(wordId);
    setCurrentTimeSec(0);
    timeRef.current = 0;
    setStageMode('ai-stage');
    setIsPlaying(autoPlay);
  }, []);

  // Helper to load a pre-loaded lesson playlist
  const selectPreloadedLesson = (lessonId: string, autoPlay = true) => {
    const found = PRELOADED_VIDEO_LESSONS.find((l) => l.id === lessonId);
    if (!found) return;
    setActiveLessonId(found.id);
    setAvatarId(found.avatar);
    const resolved = resolvePreloadedLessonWords(found, words);
    if (resolved[0]) {
      selectWordForVideo(resolved[0].id, autoPlay);
    }
  };

  // Navigate to previous/next word inside active lesson playlist (or full vocabulary)
  const stepPlaylistWord = useCallback(
    (delta: number, autoPlay: boolean) => {
      const idxInLesson = lessonWords.findIndex((w) => w.id === currentWord.id);
      if (idxInLesson >= 0) {
        const nextIdx = (idxInLesson + delta + lessonWords.length) % lessonWords.length;
        selectWordForVideo(lessonWords[nextIdx].id, autoPlay);
      } else {
        const idxAll = words.findIndex((w) => w.id === currentWord.id);
        const nextIdx = (idxAll + delta + words.length) % words.length;
        selectWordForVideo(words[nextIdx].id, autoPlay);
      }
    },
    [lessonWords, currentWord.id, words, selectWordForVideo],
  );

  // Render canvas frame whenever state or time changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderAiTeacherFrame(ctx, {
      script,
      currentTimeSec,
      languageMode,
      avatar,
      bgImage: bgImagesRef.current[avatarId] ?? null,
      isPlaying: isPlaying || isGeneratingVideo,
    });
  }, [script, currentTimeSec, languageMode, avatar, avatarId, isPlaying, isGeneratingVideo, imagesTick]);

  // Synchronized Teacher Voice narration on scene change
  useEffect(() => {
    if (!isPlaying || !voiceEnabled || isGeneratingVideo) return;
    const speakKey = `${currentWord.id}-${activeScene.id}-${languageMode}`;
    if (lastSpokenKeyRef.current === speakKey) return;
    lastSpokenKeyRef.current = speakKey;
    const { text, lang } = getNarrationForMode(activeScene, languageMode);
    voiceController.setRate(playbackSpeed === 0.8 ? 0.85 : playbackSpeed === 1.25 ? 1.12 : 0.96);
    voiceController.speak(text, lang);
  }, [isPlaying, voiceEnabled, isGeneratingVideo, currentWord.id, activeScene, languageMode, playbackSpeed]);

  // Stop speech when paused
  useEffect(() => {
    if (!isPlaying) {
      voiceController.stop();
    }
  }, [isPlaying]);

  // Main requestAnimationFrame playback loop
  useEffect(() => {
    if (!isPlaying || isGeneratingVideo) return;
    let rafId = 0;
    let lastTs = performance.now();
    timeRef.current = currentTimeSec;

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000) * playbackSpeed;
      lastTs = now;
      const nextTime = timeRef.current + dt;

      if (nextTime >= script.totalDurationSec) {
        timeRef.current = script.totalDurationSec;
        setCurrentTimeSec(script.totalDurationSec);
        if (autoAdvance && lessonWords.some((w) => w.id === currentWord.id)) {
          stepPlaylistWord(1, true);
        } else {
          setIsPlaying(false);
        }
        return;
      }

      timeRef.current = nextTime;
      setCurrentTimeSec(nextTime);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, isGeneratingVideo, playbackSpeed, script.totalDurationSec, autoAdvance, currentWord.id]);

  // Generate a real playable & downloadable .webm video from the live HD canvas
  const handleGenerateWebmVideo = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (typeof MediaRecorder === 'undefined' || typeof canvas.captureStream !== 'function') {
      setVideoNotice('Video file recording is not supported in this browser; use the live AI Teacher Classroom player instead.');
      return;
    }

    voiceController.stop();
    setIsPlaying(false);
    setStageMode('ai-stage');
    setVideoNotice(null);
    setIsGeneratingVideo(true);
    setGenProgressPct(2);

    try {
      const stream = canvas.captureStream(30);
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : MediaRecorder.isTypeSupported('video/webm;codecs=vp8')
          ? 'video/webm;codecs=vp8'
          : 'video/webm';

      const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 2_500_000 });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      const recordingDone = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
      });

      recorder.start(120);

      // Render entire 6-scene lesson smoothly at 30fps (compressed 2.5x render speed so generation takes ~11s)
      const totalSec = script.totalDurationSec;
      const ctx = canvas.getContext('2d');
      const fps = 30;
      const speedFactor = 2.5;
      const realDurationMs = (totalSec / speedFactor) * 1000;
      const startMs = performance.now();

      await new Promise<void>((resolve) => {
        const step = (now: number) => {
          const elapsedMs = now - startMs;
          const progress = Math.min(1, elapsedMs / realDurationMs);
          const simTime = progress * totalSec;
          if (ctx) {
            renderAiTeacherFrame(ctx, {
              script,
              currentTimeSec: simTime,
              languageMode,
              avatar,
              bgImage: bgImagesRef.current[avatarId] ?? null,
              isPlaying: true,
            });
          }
          setCurrentTimeSec(simTime);
          setGenProgressPct(Math.max(4, Math.round(progress * 100)));

          if (progress < 1) {
            setTimeout(() => requestAnimationFrame(step), Math.floor(1000 / fps));
          } else {
            resolve();
          }
        };
        requestAnimationFrame(step);
      });

      recorder.stop();
      const blob = await recordingDone;
      if (generatedVideoUrl) URL.revokeObjectURL(generatedVideoUrl);
      const url = URL.createObjectURL(blob);
      setGeneratedVideoUrl(url);
      setGeneratedVideoName(`wonder-world-${currentWord.word.toLowerCase()}-lesson.webm`);
      setStageMode('video-file');
      setVideoNotice(
        `HD AI Teacher lesson video for "${currentWord.word}" generated! Watch it below or click Download Video (.webm).`,
      );
    } catch {
      setVideoNotice('Could not record WebM video in this browser environment. The live interactive AI Whiteboard Class remains ready.');
    } finally {
      setIsGeneratingVideo(false);
      setGenProgressPct(0);
    }
  };

  const handleUploadLocalVideo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (uploadedVideoUrl) URL.revokeObjectURL(uploadedVideoUrl);
    const url = URL.createObjectURL(file);
    setUploadedVideoUrl(url);
    setUploadedVideoName(file.name);
    setStageMode('video-file');
    setVideoNotice(`Loaded classroom video "${file.name}" into the Wonder World Video Panel.`);
  };

  const isLearned = profile.learnedWordIds.includes(currentWord.id);
  const activeVideoUrl = uploadedVideoUrl || generatedVideoUrl;
  const activeVideoFilename = uploadedVideoUrl ? uploadedVideoName : generatedVideoName;

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
            <Video className="w-7 h-7 text-blue-600 dark:text-blue-400 shrink-0" />
            AI Teacher Video Classroom
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Watch pre-loaded AI Teacher whiteboard classes or instantly generate a narrated lesson video from any of the {words.length} vocabulary words.
          </p>
        </div>

        {/* AI Teacher Persona Switcher */}
        <div
          role="group"
          aria-label="Choose AI Teacher avatar"
          className="inline-flex items-center p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 self-start"
        >
          {(['ananya', 'vishwendra'] as AiTeacherAvatarId[]).map((id) => {
            const cfg = AI_TEACHER_AVATARS[id];
            const active = avatarId === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setAvatarId(id)}
                className={`min-h-[38px] px-3.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {id === 'ananya' ? 'Ms. Ananya (AI Teacher)' : 'Vishwendra Sir (AI Mentor)'}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Two-Zone Video Classroom Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT ZONE: HD 16:9 AI Teacher Video Stage + Transport + Script */}
        <div className="lg:col-span-8 space-y-5">
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
            {/* Stage Mode Bar */}
            <div className="px-4 sm:px-5 py-3 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setStageMode('ai-stage')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                    stageMode === 'ai-stage'
                      ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" /> Live AI Whiteboard Class
                </button>
                <button
                  type="button"
                  onClick={() => setStageMode('video-file')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                    stageMode === 'video-file'
                      ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Film className="w-3.5 h-3.5" /> Exported / Uploaded Video
                </button>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {currentWord.word}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-hindi">{currentWord.hindiMeaning}</span>
              </div>
            </div>

            {/* 16:9 Stage Area */}
            {stageMode === 'ai-stage' ? (
              <div className="relative bg-slate-950 aspect-video w-full">
                <canvas
                  ref={canvasRef}
                  width={1280}
                  height={720}
                  data-testid="ai-teacher-video-canvas"
                  onClick={() => {
                    if (isGeneratingVideo) return;
                    if (currentTimeSec >= script.totalDurationSec) {
                      setCurrentTimeSec(0);
                      timeRef.current = 0;
                      lastSpokenKeyRef.current = '';
                      setIsPlaying(true);
                    } else {
                      setIsPlaying((p) => !p);
                    }
                  }}
                  className="w-full h-full block cursor-pointer"
                />

                {/* Inviting Center Play Button when Paused */}
                {!isPlaying && !isGeneratingVideo && (
                  <button
                    type="button"
                    aria-label={`Play AI Teacher video lesson for ${currentWord.word}`}
                    onClick={() => {
                      if (currentTimeSec >= script.totalDurationSec) {
                        setCurrentTimeSec(0);
                        timeRef.current = 0;
                        lastSpokenKeyRef.current = '';
                      }
                      setIsPlaying(true);
                    }}
                    className="absolute inset-0 flex items-center justify-center bg-slate-950/20 hover:bg-slate-950/30 transition-colors"
                  >
                    <span className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-blue-600/95 hover:bg-blue-500 text-white shadow-xl flex items-center justify-center ring-4 ring-white/40">
                      <Play className="w-8 h-8 sm:w-9 sm:h-9 ml-1 fill-current" />
                    </span>
                  </button>
                )}

                {/* Video Recording Progress Overlay */}
                {isGeneratingVideo && (
                  <div className="absolute inset-0 bg-slate-950/65 backdrop-blur-xs flex flex-col items-center justify-center gap-3 text-white p-6 text-center">
                    <div className="font-display text-lg font-extrabold">
                      Generating HD Video for &ldquo;{currentWord.word}&rdquo;...
                    </div>
                    <div className="w-64 max-w-full h-2.5 rounded-full bg-white/20 overflow-hidden">
                      <div
                        className="h-full bg-cyan-400 transition-all"
                        style={{ width: `${genProgressPct}%` }}
                      />
                    </div>
                    <div className="text-xs text-slate-200 tabular-nums">
                      Rendering 6 whiteboard scenes · {genProgressPct}%
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-slate-950 aspect-video w-full flex flex-col items-center justify-center p-4">
                {activeVideoUrl ? (
                  <video
                    key={activeVideoUrl}
                    src={activeVideoUrl}
                    controls
                    playsInline
                    className="w-full h-full rounded-xl bg-black"
                  />
                ) : (
                  <div className="text-center text-slate-200 max-w-md space-y-4 p-6">
                    <Film className="w-10 h-10 text-cyan-400 mx-auto" />
                    <div className="font-display text-lg font-bold">
                      No Exported or Uploaded Video Yet
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Click <strong>Generate Video (.webm)</strong> below to render &ldquo;{currentWord.word}&rdquo; into a real downloadable classroom video, or load your own MP4/WebM AI teacher clip.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2.5">
                      <button
                        type="button"
                        onClick={handleGenerateWebmVideo}
                        className="min-h-[40px] px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <Film className="w-4 h-4" /> Generate Video (.webm)
                      </button>
                      <label className="min-h-[40px] px-4 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
                        <Upload className="w-4 h-4" /> Load MP4 / WebM
                        <input
                          type="file"
                          accept="video/*"
                          onChange={handleUploadLocalVideo}
                          className="sr-only"
                        />
                      </label>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Video Transport & Controls */}
            <div className="p-4 sm:p-5 space-y-4">
              {/* Scrubber Bar */}
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono font-bold text-slate-600 dark:text-slate-300 tabular-nums w-11">
                  {formatClock(currentTimeSec)}
                </span>
                <input
                  type="range"
                  aria-label="Seek lesson video timeline"
                  min={0}
                  max={script.totalDurationSec}
                  step={0.1}
                  value={Math.min(currentTimeSec, script.totalDurationSec)}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    timeRef.current = val;
                    setCurrentTimeSec(val);
                    lastSpokenKeyRef.current = '';
                  }}
                  className="flex-1 accent-blue-600 cursor-pointer"
                />
                <span className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400 tabular-nums w-11 text-right">
                  {formatClock(script.totalDurationSec)}
                </span>
              </div>

              {/* Primary Playback + Export Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isGeneratingVideo}
                    onClick={() => {
                      if (!isPlaying && currentTimeSec >= script.totalDurationSec) {
                        setCurrentTimeSec(0);
                        timeRef.current = 0;
                        lastSpokenKeyRef.current = '';
                      }
                      setStageMode('ai-stage');
                      setIsPlaying((p) => !p);
                    }}
                    className="min-h-[42px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    {isPlaying ? 'Pause' : 'Play Lesson'}
                  </button>

                  <button
                    type="button"
                    aria-label="Restart lesson video"
                    onClick={() => {
                      voiceController.stop();
                      lastSpokenKeyRef.current = '';
                      timeRef.current = 0;
                      setCurrentTimeSec(0);
                      setStageMode('ai-stage');
                      setIsPlaying(true);
                    }}
                    className="min-h-[42px] min-w-[42px] rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    aria-label="Previous word in playlist"
                    onClick={() => stepPlaylistWord(-1, isPlaying)}
                    className="min-h-[42px] min-w-[42px] rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
                  >
                    <SkipBack className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    aria-label="Next word in playlist"
                    onClick={() => stepPlaylistWord(1, isPlaying)}
                    className="min-h-[42px] min-w-[42px] rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
                  >
                    <SkipForward className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setVoiceEnabled((v) => {
                        if (v) voiceController.stop();
                        return !v;
                      });
                    }}
                    className={`min-h-[42px] px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 ${
                      voiceEnabled
                        ? 'border-cyan-200 dark:border-cyan-800 bg-cyan-50 dark:bg-cyan-950/40 text-cyan-800 dark:text-cyan-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-500'
                    }`}
                  >
                    {voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                    {voiceEnabled ? 'AI Voice On' : 'Voice Muted'}
                  </button>

                  <select
                    aria-label="Video playback speed"
                    value={playbackSpeed}
                    onChange={(e) => setPlaybackSpeed(Number(e.target.value) as 0.8 | 1 | 1.25)}
                    className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs font-bold text-slate-800 dark:text-slate-200"
                  >
                    <option value={0.8}>0.8x Slow</option>
                    <option value={1}>1.0x Normal</option>
                    <option value={1.25}>1.25x Fast</option>
                  </select>
                </div>

                {/* Generate WebM Video + Load Local Video */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isGeneratingVideo}
                    onClick={handleGenerateWebmVideo}
                    className="min-h-[42px] px-3.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 disabled:opacity-50 text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Film className="w-4 h-4" />
                    {isGeneratingVideo ? `Rendering ${genProgressPct}%` : 'Generate Video (.webm)'}
                  </button>

                  {activeVideoUrl && (
                    <a
                      href={activeVideoUrl}
                      download={activeVideoFilename || 'wonder-world-lesson.webm'}
                      className="min-h-[42px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Download className="w-4 h-4" /> Download Video
                    </a>
                  )}

                  <label className="min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" /> Load Video
                    <input
                      type="file"
                      accept="video/*"
                      onChange={handleUploadLocalVideo}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              {videoNotice && (
                <div className="rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 px-3.5 py-2.5 text-xs font-semibold text-blue-800 dark:text-blue-200">
                  {videoNotice}
                </div>
              )}

              {/* 6-Scene Quick Jump Strip */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-500 dark:text-slate-400">
                    Lesson Chapters (Jump to Any Scene)
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoAdvance}
                      onChange={(e) => setAutoAdvance(e.target.checked)}
                      className="accent-blue-600"
                    />
                    Auto-Next Word
                  </label>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-1.5">
                  {script.scenes.map((s, idx) => {
                    const active = idx === sceneIndex;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          timeRef.current = s.startSec;
                          setCurrentTimeSec(s.startSec);
                          lastSpokenKeyRef.current = '';
                          setStageMode('ai-stage');
                          setIsPlaying(true);
                        }}
                        className={`px-2.5 py-2 rounded-xl text-xs font-bold text-center transition-colors border ${
                          active
                            ? 'bg-blue-600 border-blue-600 text-white'
                            : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {s.badge}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Synchronized Bilingual Whiteboard Notes Card */}
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {currentWord.partOfSpeech} · {currentWord.pronunciation} · {currentWord.classLevel ?? 'Class 9'}
                </div>
                <h2 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5">
                  {currentWord.word}{' '}
                  <span className="font-hindi text-lg font-bold text-blue-700 dark:text-blue-400 ml-1">
                    ({currentWord.hindiMeaning})
                  </span>
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleLearned(currentWord.id)}
                  className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border ${
                    isLearned
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {isLearned ? 'Learned' : 'Mark Learned'}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenWordInStudio(currentWord.id)}
                  className="min-h-[38px] px-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <BookOpen className="w-4 h-4" /> Open in Word Studio
                </button>
              </div>
            </div>

            <p className="text-sm text-slate-700 dark:text-slate-300">{currentWord.definition}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900 p-3">
                <div className="font-bold text-emerald-700 dark:text-emerald-400 mb-1">Synonyms (समानार्थी)</div>
                <div className="text-slate-800 dark:text-slate-200 font-medium">
                  {currentWord.synonyms.map((s) => s.word).join(', ')}
                </div>
              </div>
              <div className="rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-100 dark:border-rose-900 p-3">
                <div className="font-bold text-rose-700 dark:text-rose-400 mb-1">Antonyms (विलोम)</div>
                <div className="text-slate-800 dark:text-slate-200 font-medium">
                  {currentWord.antonyms.map((a) => a.word).join(', ')}
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900 p-3 text-xs font-hindi text-amber-900 dark:text-amber-200">
              <strong>Memory Trick:</strong> {currentWord.memoryTrick}
            </div>
          </div>
        </div>

        {/* RIGHT ZONE: Pre-Loaded AI Video Playlist + Generate From Data (881 Words) */}
        <aside className="lg:col-span-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
          <div
            role="tablist"
            aria-label="Video lesson library source"
            className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800"
          >
            <button
              type="button"
              role="tab"
              aria-selected={deckTab === 'preloaded'}
              onClick={() => setDeckTab('preloaded')}
              className={`min-h-[38px] rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                deckTab === 'preloaded'
                  ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <ListVideo className="w-3.5 h-3.5" /> Pre-Loaded Classes
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={deckTab === 'data-gen'}
              onClick={() => setDeckTab('data-gen')}
              className={`min-h-[38px] rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                deckTab === 'data-gen'
                  ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" /> From Data ({words.length})
            </button>
          </div>

          {deckTab === 'preloaded' ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  Curated AI Teacher Video Series ({PRELOADED_VIDEO_LESSONS.length})
                </div>
                <div className="space-y-2">
                  {PRELOADED_VIDEO_LESSONS.map((lesson) => {
                    const active = lesson.id === activeLesson.id;
                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => selectPreloadedLesson(lesson.id, true)}
                        className={`w-full text-left p-3 rounded-2xl border transition-colors space-y-1 ${
                          active
                            ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-500'
                            : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="text-[11px] font-semibold text-blue-700 dark:text-blue-400">
                          {lesson.levelTag} · {lesson.wordNames.length} Words
                        </div>
                        <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-snug">
                          {lesson.title}
                        </div>
                        <div className="text-[11px] font-hindi text-slate-500 dark:text-slate-400">
                          {lesson.hindiTitle}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Playlist Word Queue */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <div className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  Words in This Video Class
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {lessonWords.map((w, idx) => {
                    const active = w.id === currentWord.id;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => selectWordForVideo(w.id, true)}
                        className={`w-full py-2.5 px-2.5 rounded-xl text-left flex items-center justify-between gap-2 transition-colors ${
                          active
                            ? 'bg-blue-600 text-white'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">
                            {idx + 1}. {w.word}
                          </div>
                          <div
                            className={`text-[11px] font-hindi truncate ${
                              active ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {w.hindiMeaning}
                          </div>
                        </div>
                        <Play className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-white' : 'text-blue-600'}`} />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Pick any word from the {words.length}-word Wonder World database to instantly teach it on the AI whiteboard.
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search English or Hindi word..."
                  aria-label="Search vocabulary for AI video generation"
                  className="w-full min-h-[40px] pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <select
                  aria-label="Filter video words by class"
                  value={classFilter}
                  onChange={(e) => setClassFilter(e.target.value as ClassLevelId | 'all')}
                  className="min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  <option value="all">All Classes (3–10)</option>
                  {CLASS_LEVEL_META.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.id}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter video words by source"
                  value={listScope}
                  onChange={(e) => setListScope(e.target.value as typeof listScope)}
                  className="min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  <option value="all">All {words.length} Words</option>
                  <option value="textbook">Chapter 11 Textbook</option>
                  <option value="weak">Weak Words ({profile.weakWordIds.length})</option>
                </select>
              </div>

              <div className="max-h-[430px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 pr-1">
                {filteredDataWords.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-6">
                    No matching words found. Clear search or class filter to browse all {words.length} words.
                  </p>
                ) : (
                  filteredDataWords.map((w) => {
                    const active = w.id === currentWord.id;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => selectWordForVideo(w.id, true)}
                        className={`w-full py-2.5 px-2.5 rounded-xl text-left flex items-center justify-between gap-2 transition-colors ${
                          active
                            ? 'bg-blue-600 text-white'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">
                            {w.word}{' '}
                            <span
                              className={`text-[10px] font-medium ml-1 ${
                                active ? 'text-blue-100' : 'text-slate-400'
                              }`}
                            >
                              {w.classLevel ?? ''}
                            </span>
                          </div>
                          <div
                            className={`text-[11px] font-hindi truncate ${
                              active ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {w.hindiMeaning}
                          </div>
                        </div>
                        <span
                          className={`text-[11px] font-bold shrink-0 inline-flex items-center gap-1 ${
                            active ? 'text-white' : 'text-blue-600 dark:text-blue-400'
                          }`}
                        >
                          <Play className="w-3 h-3" /> Teach
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
