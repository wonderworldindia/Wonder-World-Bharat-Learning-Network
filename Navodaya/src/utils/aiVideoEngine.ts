import { LanguageMode, VocabWord } from '../types/vocab';

export type AiTeacherAvatarId = 'ananya' | 'vishwendra';

export type VideoSceneId =
  | 'intro'
  | 'word-write'
  | 'synonyms'
  | 'antonyms'
  | 'examples'
  | 'trick-recap';

export interface AiTeacherAvatarConfig {
  id: AiTeacherAvatarId;
  name: string;
  hindiName: string;
  role: string;
  imageUrl: string;
  /** Safe unobstructed whiteboard drawing rectangle inside 1280x720 HD canvas */
  boardRect: { x: number; y: number; w: number; h: number };
}

export const AI_TEACHER_AVATARS: Record<AiTeacherAvatarId, AiTeacherAvatarConfig> = {
  ananya: {
    id: 'ananya',
    name: 'Ms. Ananya (AI Teacher)',
    hindiName: 'अनन्या मैम (AI शिक्षिका)',
    role: 'Classroom Vocabulary Educator · English & Hindi',
    imageUrl: '/src/assets/images/ai_teacher_classroom_stage_1796910671322.jpg',
    boardRect: { x: 560, y: 120, w: 608, h: 378 },
  },
  vishwendra: {
    id: 'vishwendra',
    name: 'Vishwendra Sir (AI Mentor)',
    hindiName: 'विश्वेन्द्र सर (AI मेंटर)',
    role: 'JNVST, Sainik & Competitive Exam Guide',
    imageUrl: '/src/assets/images/ai_teacher_sir_stage_1796910672939.jpg',
    boardRect: { x: 558, y: 122, w: 572, h: 420 },
  },
};

export interface PreloadedVideoLesson {
  id: string;
  title: string;
  hindiTitle: string;
  subtitle: string;
  levelTag: string;
  avatar: AiTeacherAvatarId;
  wordNames: string[];
}

export const PRELOADED_VIDEO_LESSONS: PreloadedVideoLesson[] = [
  {
    id: 'ch11-masterclass',
    title: 'Chapter 11: Magic Synonyms & Antonyms',
    hindiTitle: 'अध्याय 11: प्रमुख समानार्थी और विलोम शब्द',
    subtitle: 'Must-know Navodaya Class 9 textbook vocabulary taught step-by-step on the whiteboard.',
    levelTag: 'JNVST Class 9 · Ch. 11',
    avatar: 'ananya',
    wordNames: ['Affection', 'Astute', 'Benevolent', 'Diligent', 'Intrepid'],
  },
  {
    id: 'jnvst-9-ranker',
    title: 'JNVST Class 9 High-Frequency Exam Pack',
    hindiTitle: 'नवोदय कक्षा 9 परीक्षा विशेष शब्दावली',
    subtitle: 'Frequently repeated entrance exam words with memory tricks and contrast pairs.',
    levelTag: 'JNVST Class 9 · Competitive',
    avatar: 'vishwendra',
    wordNames: ['Abandon', 'Candid', 'Eradicate', 'Meticulous', 'Persevere'],
  },
  {
    id: 'jnvst-6-sainik',
    title: 'JNVST Class 6 & Sainik School Essentials',
    hindiTitle: 'नवोदय कक्षा 6 एवं सैनिक स्कूल मूल शब्द',
    subtitle: 'Clear definitions, everyday example sentences, and easy Hindi explanations.',
    levelTag: 'Class 6 · Sainik School',
    avatar: 'ananya',
    wordNames: ['Brave', 'Compassion', 'Generous', 'Jovial', 'Noble'],
  },
  {
    id: 'class-3-5-magic',
    title: 'Classes 3–5 Basic Magic Words Class',
    hindiTitle: 'कक्षा 3–5 प्रारंभिक जादुई शब्द कक्षा',
    subtitle: 'Friendly beginner English vocabulary for young learners with pronunciation drills.',
    levelTag: 'Classes 3–5 · Basic',
    avatar: 'ananya',
    wordNames: ['Bright', 'Calm', 'Eager', 'Honest', 'Polite'],
  },
  {
    id: 'army-cbse-traps',
    title: 'Army School & CBSE Confusing Pairs',
    hindiTitle: 'आर्मी स्कूल और CBSE कठिन शब्द अभ्यास',
    subtitle: 'Master tricky adjectives and verbs that decide top ranks in objective papers.',
    levelTag: 'Army School · CBSE 9–10',
    avatar: 'vishwendra',
    wordNames: ['Adept', 'Cynical', 'Pragmatic', 'Reluctant', 'Steadfast'],
  },
  {
    id: 'power-verbs-pack',
    title: 'Action Verbs & Expression Booster',
    hindiTitle: 'महत्वपूर्ण क्रिया शब्द और वाक्य निर्माण',
    subtitle: 'Strengthen sentence completion and fill-in-the-blanks with high-impact verbs.',
    levelTag: 'Classes 7–10 · All Tracks',
    avatar: 'vishwendra',
    wordNames: ['Concur', 'Impede', 'Implore', 'Liberate', 'Refute'],
  },
];

export interface VideoSceneSpec {
  id: VideoSceneId;
  title: string;
  badge: string;
  durationSec: number;
  startSec: number;
  endSec: number;
  narrationEn: string;
  narrationHi: string;
  narrationBoth: string;
  accentHex: string;
}

export interface WordVideoScript {
  word: VocabWord;
  scenes: VideoSceneSpec[];
  totalDurationSec: number;
}

export function resolvePreloadedLessonWords(
  lesson: PreloadedVideoLesson,
  allWords: VocabWord[],
): VocabWord[] {
  const byLower = new Map<string, VocabWord>();
  for (const w of allWords) {
    byLower.set(w.word.trim().toLowerCase(), w);
  }
  const matched: VocabWord[] = [];
  for (const name of lesson.wordNames) {
    const found = byLower.get(name.trim().toLowerCase());
    if (found) matched.push(found);
  }
  if (matched.length > 0) return matched;
  return allWords.slice(0, 5);
}

export function buildWordVideoScript(word: VocabWord): WordVideoScript {
  const synWords = word.synonyms.slice(0, 4).map((s) => s.word);
  const antWords = word.antonyms.slice(0, 4).map((a) => a.word);
  const synList = synWords.join(', ');
  const antList = antWords.join(', ');

  const rawScenes: Omit<VideoSceneSpec, 'startSec' | 'endSec'>[] = [
    {
      id: 'intro',
      title: 'Classroom Intro',
      badge: '1. Welcome',
      durationSec: 3.6,
      narrationEn: `Hello Wonder World scholars! Let's learn a magic word today: ${word.word}.`,
      narrationHi: `नमस्ते वंडर वर्ल्ड विद्यार्थियों! आज हम एक शानदार शब्द सीखेंगे: ${word.word}, जिसका अर्थ है ${word.hindiMeaning}।`,
      narrationBoth: `Let's learn a magic word today: ${word.word}! हिंदी में इसका अर्थ है ${word.hindiMeaning}।`,
      accentHex: '#2563eb',
    },
    {
      id: 'word-write',
      title: 'Word & Meaning',
      badge: '2. Whiteboard',
      durationSec: 5.0,
      narrationEn: `${word.word} is a ${word.partOfSpeech}. It means ${word.definition}`,
      narrationHi: `${word.word} का हिंदी अर्थ है ${word.hindiMeaning}। ${word.hindiExplanation}`,
      narrationBoth: `${word.word}, meaning ${word.hindiMeaning}. ${word.definition}`,
      accentHex: '#dc2626',
    },
    {
      id: 'synonyms',
      title: 'Synonyms (समानार्थी)',
      badge: '3. Synonyms',
      durationSec: 5.0,
      narrationEn: `Synonyms of ${word.word} are: ${synList}. Remember these similar words for your exam.`,
      narrationHi: `${word.word} के समानार्थी शब्द हैं: ${synList}। इन्हें परीक्षा के लिए याद रखें।`,
      narrationBoth: `Synonyms of ${word.word} are ${synList}. ये सभी समान अर्थ वाले शब्द हैं।`,
      accentHex: '#059669',
    },
    {
      id: 'antonyms',
      title: 'Antonyms (विलोम)',
      badge: '4. Antonyms',
      durationSec: 5.0,
      narrationEn: `Now let's learn the opposites. Antonyms of ${word.word} are: ${antList}.`,
      narrationHi: `अब विलोम शब्द सीखें। ${word.word} के विपरीत शब्द हैं: ${antList}।`,
      narrationBoth: `Antonyms, या विलोम शब्द of ${word.word} are ${antList}.`,
      accentHex: '#e11d48',
    },
    {
      id: 'examples',
      title: 'Sentence Usage',
      badge: '5. Examples',
      durationSec: 5.4,
      narrationEn: `Let's use ${word.word} in a sentence: ${word.exampleSentence}`,
      narrationHi: `वाक्य में प्रयोग देखें: ${word.exampleSentence}। हिंदी अनुवाद: ${word.exampleHindi}`,
      narrationBoth: `Example sentence: ${word.exampleSentence}. हिंदी में: ${word.exampleHindi}`,
      accentHex: '#4f46e5',
    },
    {
      id: 'trick-recap',
      title: 'Memory Trick & Recap',
      badge: '6. Memory Trick',
      durationSec: 4.5,
      narrationEn: `Memory trick: ${word.memoryTrick} Great job! You mastered ${word.word}.`,
      narrationHi: `याद रखने की ट्रिक: ${word.memoryTrick}। शाबाश! आपने ${word.word} सीख लिया।`,
      narrationBoth: `Memory trick: ${word.memoryTrick}. Well done Wonder World student!`,
      accentHex: '#d97706',
    },
  ];

  let cursor = 0;
  const scenes: VideoSceneSpec[] = rawScenes.map((s) => {
    const startSec = Number(cursor.toFixed(2));
    const endSec = Number((cursor + s.durationSec).toFixed(2));
    cursor = endSec;
    return { ...s, startSec, endSec };
  });

  return {
    word,
    scenes,
    totalDurationSec: Number(cursor.toFixed(2)),
  };
}

export function getSceneAtTime(
  scenes: VideoSceneSpec[],
  timeSec: number,
): { scene: VideoSceneSpec; sceneIndex: number; localProgress: number } {
  if (scenes.length === 0) {
    throw new Error('Video script has no scenes');
  }
  const clamped = Math.max(0, timeSec);
  for (let i = 0; i < scenes.length; i++) {
    const s = scenes[i];
    if (clamped < s.endSec || i === scenes.length - 1) {
      const localProgress = Math.max(0, Math.min(1, (clamped - s.startSec) / Math.max(0.001, s.durationSec)));
      return { scene: s, sceneIndex: i, localProgress };
    }
  }
  const last = scenes[scenes.length - 1];
  return { scene: last, sceneIndex: scenes.length - 1, localProgress: 1 };
}

export function getNarrationForMode(scene: VideoSceneSpec, languageMode: LanguageMode): {
  text: string;
  lang: 'en' | 'hi';
} {
  if (languageMode === 'hi') return { text: scene.narrationHi, lang: 'hi' };
  if (languageMode === 'en') return { text: scene.narrationEn, lang: 'en' };
  return { text: scene.narrationBoth, lang: 'en' };
}

function easeOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - x, 3);
}

function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = w;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawGoldenStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  rotation: number,
  alpha = 1,
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  const grad = ctx.createRadialGradient(0, 0, innerR * 0.2, 0, 0, outerR);
  grad.addColorStop(0, '#fef08a');
  grad.addColorStop(0.55, '#facc15');
  grad.addColorStop(1, '#d97706');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawRedMarkerPen(ctx: CanvasRenderingContext2D, tipX: number, tipY: number, color: string) {
  ctx.save();
  ctx.translate(tipX, tipY);
  ctx.rotate(-0.62);
  // Tip
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(14, -5);
  ctx.lineTo(14, 5);
  ctx.closePath();
  ctx.fill();
  // Barrel
  drawRoundedRect(ctx, 14, -7, 62, 14, 4);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Color stripe on barrel
  ctx.fillStyle = color;
  ctx.fillRect(26, -7, 34, 14);
  // Cap end
  drawRoundedRect(ctx, 74, -7, 14, 14, 3);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

export interface RenderFrameOptions {
  script: WordVideoScript;
  currentTimeSec: number;
  languageMode: LanguageMode;
  avatar: AiTeacherAvatarConfig;
  bgImage: HTMLImageElement | null;
  isPlaying: boolean;
}

/**
 * Renders a crisp 1280x720 HD video frame of the AI Teacher Classroom & Live Animated Whiteboard.
 */
export function renderAiTeacherFrame(
  ctx: CanvasRenderingContext2D,
  opts: RenderFrameOptions,
): void {
  const W = 1280;
  const H = 720;
  const { script, currentTimeSec, languageMode, avatar, bgImage, isPlaying } = opts;
  const { word, scenes, totalDurationSec } = script;
  const { scene, sceneIndex, localProgress } = getSceneAtTime(scenes, currentTimeSec);

  ctx.clearRect(0, 0, W, H);

  // 1. Classroom Stage Background with subtle cinematic breathing motion
  const breathe = isPlaying ? 1 + 0.008 * Math.sin(currentTimeSec * 1.4) : 1;
  const panX = isPlaying ? Math.sin(currentTimeSec * 0.7) * 4 : 0;

  ctx.save();
  if (bgImage && bgImage.complete && bgImage.naturalWidth > 0) {
    const drawW = W * breathe;
    const drawH = H * breathe;
    const ox = (W - drawW) / 2 + panX;
    const oy = (H - drawH) / 2;
    ctx.drawImage(bgImage, ox, oy, drawW, drawH);
  } else {
    // Styled sunlit classroom fallback (Zero-Broken-Image Policy)
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#fef3c7');
    grad.addColorStop(0.45, '#e0f2fe');
    grad.addColorStop(1, '#dbeafe');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();

  // 2. Live Teacher Voice Waveform Badge on top-left when playing
  if (isPlaying) {
    ctx.save();
    drawRoundedRect(ctx, 24, 22, 232, 42, 21);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    for (let i = 0; i < 5; i++) {
      const barH = 8 + Math.abs(Math.sin(currentTimeSec * 8 + i * 1.15)) * 16;
      drawRoundedRect(ctx, 42 + i * 7, 43 - barH / 2, 4, barH, 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 13px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(avatar.id === 'ananya' ? 'Ms. Ananya Teaching' : 'Vishwendra Sir Teaching', 84, 43);
    ctx.restore();
  }

  // 3. Whiteboard Safe Drawing Surface (blends naturally onto the physical whiteboard)
  const br = avatar.boardRect;
  ctx.save();
  drawRoundedRect(ctx, br.x, br.y, br.w, br.h, 12);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.fill();
  ctx.clip();

  // Subtle whiteboard top academy strip
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(br.x, br.y, br.w, 40);
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(br.x, br.y + 40);
  ctx.lineTo(br.x + br.w, br.y + 40);
  ctx.stroke();

  ctx.fillStyle = '#1d4ed8';
  ctx.font = '800 13px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('WONDER WORLD · VOCABULARY MASTER', br.x + 18, br.y + 20);

  ctx.fillStyle = '#64748b';
  ctx.font = '700 12px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(
    `${word.classLevel ?? 'Class 9'} · ${scene.badge}`,
    br.x + br.w - 18,
    br.y + 20,
  );
  ctx.textAlign = 'left';

  const padX = br.x + 26;
  const contentTop = br.y + 56;
  const contentW = br.w - 52;
  const e = easeOutCubic(Math.min(1, localProgress * 1.45));

  // === SCENE 1: INTRO ("Let's learn a magic word today!") ===
  if (scene.id === 'intro') {
    const isPosterFrame = !isPlaying && currentTimeSec < 0.05;
    const introE = isPosterFrame ? 1 : e;
    drawGoldenStar(
      ctx,
      br.x + br.w / 2,
      contentTop + 56,
      36 * introE,
      16 * introE,
      isPosterFrame ? 0.12 : currentTimeSec * 0.8,
      introE,
    );
    ctx.globalAlpha = introE;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#1e293b';
    ctx.font = '800 28px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText("Let's learn a magic word today!", br.x + br.w / 2, contentTop + 128);

    ctx.fillStyle = '#2563eb';
    ctx.font = '700 21px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
    ctx.fillText('आज का विशेष शब्द और अर्थ सीखें', br.x + br.w / 2, contentTop + 166);

    // Preview box
    const revealWordAlpha = isPosterFrame
      ? 1
      : easeOutCubic(Math.max(0, (localProgress - 0.35) / 0.5));
    ctx.globalAlpha = revealWordAlpha;
    drawRoundedRect(ctx, br.x + br.w / 2 - 178, contentTop + 194, 356, 66, 14);
    ctx.fillStyle = '#eff6ff';
    ctx.fill();
    ctx.strokeStyle = '#93c5fd';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#dc2626';
    ctx.font = '800 32px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(word.word.toUpperCase(), br.x + br.w / 2, contentTop + 227);
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
  }

  // === SCENE 2: LIVE MARKER WRITING (Word + Star + Hindi + Definition) ===
  if (scene.id === 'word-write') {
    const displayWord = word.word.toUpperCase();
    const writePhase = Math.min(1, localProgress / 0.45);
    const charCount = Math.max(1, Math.ceil(displayWord.length * writePhase));
    const partialWord = displayWord.slice(0, charCount);

    ctx.font = '800 50px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = '#dc2626';
    const wordY = contentTop + 56;
    ctx.fillText(partialWord, padX, wordY);

    const measuredW = ctx.measureText(partialWord).width;
    if (writePhase < 0.98) {
      drawRedMarkerPen(ctx, padX + measuredW + 4, wordY + 6, '#dc2626');
    } else {
      const starPop = easeOutCubic((localProgress - 0.42) / 0.25);
      drawGoldenStar(
        ctx,
        Math.min(br.x + br.w - 46, padX + measuredW + 34),
        wordY - 12,
        28 * starPop,
        12 * starPop,
        0.2,
        starPop,
      );
    }

    // Underline stroke
    ctx.strokeStyle = '#fca5a5';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(padX, wordY + 26);
    ctx.lineTo(padX + Math.min(contentW - 40, measuredW + 12), wordY + 26);
    ctx.stroke();

    // Pronunciation + POS + Hindi
    const metaAlpha = easeOutCubic(Math.max(0, (localProgress - 0.35) / 0.3));
    ctx.globalAlpha = metaAlpha;
    ctx.fillStyle = '#475569';
    ctx.font = '700 17px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(`${word.partOfSpeech}  ·  ${word.pronunciation}`, padX, wordY + 58);

    if (languageMode !== 'en') {
      ctx.fillStyle = '#1d4ed8';
      ctx.font = '700 26px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`हिंदी अर्थ: ${word.hindiMeaning}`, padX, wordY + 102);
    }

    const defAlpha = easeOutCubic(Math.max(0, (localProgress - 0.55) / 0.3));
    ctx.globalAlpha = defAlpha;
    ctx.fillStyle = '#0f172a';
    ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
    const defLines = wrapCanvasLines(ctx, word.definition, contentW, 3);
    const defStartY = languageMode !== 'en' ? wordY + 144 : wordY + 104;
    defLines.forEach((line, idx) => {
      ctx.fillText(line, padX, defStartY + idx * 26);
    });
    ctx.globalAlpha = 1;
  }

  // === SCENE 3: SYNONYMS BOARD ===
  if (scene.id === 'synonyms') {
    ctx.fillStyle = '#059669';
    ctx.font = '800 24px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(`Synonyms of "${word.word}" (समानार्थी)`, padX, contentTop + 26);

    ctx.strokeStyle = '#a7f3d0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(padX, contentTop + 44);
    ctx.lineTo(padX + contentW, contentTop + 44);
    ctx.stroke();

    const syns = word.synonyms.slice(0, 4);
    syns.forEach((s, idx) => {
      const itemProgress = easeOutCubic(Math.max(0, (localProgress - idx * 0.16) / 0.28));
      if (itemProgress <= 0) return;
      ctx.save();
      ctx.globalAlpha = itemProgress;
      const rowY = contentTop + 64 + idx * 54;
      const offsetX = (1 - itemProgress) * 18;
      drawRoundedRect(ctx, padX + offsetX, rowY, contentW, 44, 10);
      ctx.fillStyle = '#ecfdf5';
      ctx.fill();
      ctx.strokeStyle = '#6ee7b7';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#047857';
      ctx.font = '800 20px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(`✓  ${s.word}`, padX + offsetX + 16, rowY + 23);

      if (s.meaning) {
        ctx.fillStyle = '#334155';
        ctx.font = '600 15px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(s.meaning.slice(0, 34), padX + offsetX + contentW - 14, rowY + 23);
        ctx.textAlign = 'left';
      }
      ctx.restore();
    });
  }

  // === SCENE 4: ANTONYMS BOARD ===
  if (scene.id === 'antonyms') {
    ctx.fillStyle = '#e11d48';
    ctx.font = '800 24px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(`Antonyms of "${word.word}" (विलोम शब्द)`, padX, contentTop + 26);

    ctx.strokeStyle = '#fecdd3';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(padX, contentTop + 44);
    ctx.lineTo(padX + contentW, contentTop + 44);
    ctx.stroke();

    const ants = word.antonyms.slice(0, 4);
    ants.forEach((a, idx) => {
      const itemProgress = easeOutCubic(Math.max(0, (localProgress - idx * 0.16) / 0.28));
      if (itemProgress <= 0) return;
      ctx.save();
      ctx.globalAlpha = itemProgress;
      const rowY = contentTop + 64 + idx * 54;
      const offsetX = (1 - itemProgress) * 18;
      drawRoundedRect(ctx, padX + offsetX, rowY, contentW, 44, 10);
      ctx.fillStyle = '#fff1f2';
      ctx.fill();
      ctx.strokeStyle = '#fda4af';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#be123c';
      ctx.font = '800 20px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(`⇄  ${a.word}`, padX + offsetX + 16, rowY + 23);

      if (a.meaning) {
        ctx.fillStyle = '#334155';
        ctx.font = '600 15px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(a.meaning.slice(0, 34), padX + offsetX + contentW - 14, rowY + 23);
        ctx.textAlign = 'left';
      }
      ctx.restore();
    });
  }

  // === SCENE 5: EXAMPLES & BILINGUAL USAGE ===
  if (scene.id === 'examples') {
    ctx.fillStyle = '#4338ca';
    ctx.font = '800 23px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(`Sentence Usage: "${word.word}"`, padX, contentTop + 26);

    ctx.strokeStyle = '#c7d2fe';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(padX, contentTop + 44);
    ctx.lineTo(padX + contentW, contentTop + 44);
    ctx.stroke();

    const p1 = easeOutCubic(Math.min(1, localProgress / 0.45));
    ctx.save();
    ctx.globalAlpha = p1;
    drawRoundedRect(ctx, padX, contentTop + 58, contentW, 112, 12);
    ctx.fillStyle = '#eef2ff';
    ctx.fill();
    ctx.fillStyle = '#1e1b4b';
    ctx.font = '700 18px "Plus Jakarta Sans", system-ui, sans-serif';
    const ex1Lines = wrapCanvasLines(ctx, `1. ${word.exampleSentence}`, contentW - 28, 3);
    ex1Lines.forEach((l, i) => ctx.fillText(l, padX + 14, contentTop + 82 + i * 24));
    if (languageMode !== 'en' && word.exampleHindi) {
      ctx.fillStyle = '#4338ca';
      ctx.font = '600 15px "Noto Sans Devanagari", sans-serif';
      const hiLines = wrapCanvasLines(ctx, word.exampleHindi, contentW - 28, 2);
      hiLines.forEach((l, i) => ctx.fillText(l, padX + 14, contentTop + 146 + i * 20));
    }
    ctx.restore();

    if (word.secondExampleSentence) {
      const p2 = easeOutCubic(Math.max(0, (localProgress - 0.42) / 0.35));
      ctx.save();
      ctx.globalAlpha = p2;
      drawRoundedRect(ctx, padX, contentTop + 184, contentW, 92, 12);
      ctx.fillStyle = '#f8fafc';
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.font = '600 16px "Plus Jakarta Sans", system-ui, sans-serif';
      const ex2Lines = wrapCanvasLines(ctx, `2. ${word.secondExampleSentence}`, contentW - 28, 3);
      ex2Lines.forEach((l, i) => ctx.fillText(l, padX + 14, contentTop + 210 + i * 23));
      ctx.restore();
    }
  }

  // === SCENE 6: MEMORY TRICK & RECAP ===
  if (scene.id === 'trick-recap') {
    drawGoldenStar(ctx, padX + 22, contentTop + 28, 20, 9, currentTimeSec * 0.9, 1);
    ctx.fillStyle = '#b45309';
    ctx.font = '800 23px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Vishwendra Sir Memory Trick', padX + 52, contentTop + 28);

    drawRoundedRect(ctx, padX, contentTop + 56, contentW, 108, 14);
    ctx.fillStyle = '#fffbeb';
    ctx.fill();
    ctx.strokeStyle = '#fcd34d';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#78350f';
    ctx.font = '700 19px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
    const trickLines = wrapCanvasLines(ctx, word.memoryTrick, contentW - 28, 3);
    trickLines.forEach((l, i) => ctx.fillText(l, padX + 16, contentTop + 88 + i * 28));

    // Quick Recap Strip
    const recapAlpha = easeOutCubic(Math.max(0, (localProgress - 0.35) / 0.35));
    ctx.globalAlpha = recapAlpha;
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 15px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(
      `Word: ${word.word} (${word.hindiMeaning})`,
      padX,
      contentTop + 194,
    );
    ctx.fillStyle = '#047857';
    ctx.font = '600 14px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(
      `Syn: ${word.synonyms.slice(0, 3).map((s) => s.word).join(', ')}`,
      padX,
      contentTop + 220,
    );
    ctx.fillStyle = '#be123c';
    ctx.fillText(
      `Ant: ${word.antonyms.slice(0, 3).map((a) => a.word).join(', ')}`,
      padX,
      contentTop + 244,
    );

    ctx.fillStyle = '#1d4ed8';
    ctx.font = '800 13px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(
      'WONDER WORLD · POWERED BY VISHWA TECH GROUP · 6350248088',
      padX,
      contentTop + 276,
    );
    ctx.globalAlpha = 1;
  }

  ctx.restore();

  // 4. Cinematic Lower-Third Subtitle Scrim + Progress Bar
  const caption = getNarrationForMode(scene, languageMode).text;
  ctx.save();
  const scrimGrad = ctx.createLinearGradient(0, H - 118, 0, H);
  scrimGrad.addColorStop(0, 'rgba(15, 23, 42, 0)');
  scrimGrad.addColorStop(0.35, 'rgba(15, 23, 42, 0.80)');
  scrimGrad.addColorStop(1, 'rgba(15, 23, 42, 0.94)');
  ctx.fillStyle = scrimGrad;
  ctx.fillRect(0, H - 118, W, 118);

  // Caption text (2 lines max, high contrast white)
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 20px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const captionLines = wrapCanvasLines(ctx, caption, W - 120, 2);
  captionLines.forEach((line, idx) => {
    const cy = captionLines.length === 1 ? H - 46 : H - 58 + idx * 26;
    ctx.fillText(line, W / 2, cy);
  });
  ctx.textAlign = 'left';

  // Scene indicator & timestamp
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '700 12px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`Scene ${sceneIndex + 1}/${scenes.length}: ${scene.title}`, 28, H - 16);

  const pct = Math.max(0, Math.min(1, currentTimeSec / Math.max(0.1, totalDurationSec)));
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(0, H - 6, W, 6);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(0, H - 6, W * pct, 6);
  ctx.restore();
}
