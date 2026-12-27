import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Lightweight per-process abuse guard. Use a shared gateway limiter when
  // deploying multiple server instances or serverless functions.
  const tutorRateWindowMs = 10 * 60 * 1000;
  const tutorRateLimit = 20;
  const tutorRequests = new Map<string, { count: number; resetAt: number }>();

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
    });
  });

  app.post('/api/tutor', async (req, res) => {
    const now = Date.now();
    // Opportunistically discard expired buckets without background timers.
    for (const [key, bucket] of tutorRequests) {
      if (bucket.resetAt <= now) tutorRequests.delete(key);
    }
    const clientKey = req.ip || 'unknown';
    const bucket = tutorRequests.get(clientKey);
    if (!bucket || bucket.resetAt <= now) {
      tutorRequests.set(clientKey, { count: 1, resetAt: now + tutorRateWindowMs });
    } else if (bucket.count >= tutorRateLimit) {
      res.setHeader('Retry-After', String(Math.ceil((bucket.resetAt - now) / 1000)));
      return res.status(429).json({ error: 'Too many tutor requests. Please try again later.', code: 'RATE_LIMITED' });
    } else {
      bucket.count += 1;
    }

    try {
      const { question, wordContext, languageMode } = req.body ?? {};
      if (typeof question !== 'string' || !question.trim()) {
        return res.status(400).json({ error: 'Please enter a valid vocabulary question.' });
      }
      if (question.length > 600) {
        return res.status(400).json({ error: 'Question is too long (maximum 600 characters).' });
      }
      if (languageMode !== undefined && !['hi', 'en', 'both'].includes(languageMode)) {
        return res.status(400).json({ error: 'Please select a supported language mode.' });
      }
      if (wordContext !== undefined && (typeof wordContext !== 'object' || wordContext === null || Array.isArray(wordContext) || JSON.stringify(wordContext).length > 4000)) {
        return res.status(400).json({ error: 'Invalid word context.' });
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        return res.status(503).json({
          error: 'Online AI tutor is not configured in this environment. Switched to Instant Offline Tutor.',
          code: 'AI_UNAVAILABLE',
        });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const langInstruction =
        languageMode === 'hi'
          ? 'Respond primarily in clear, child-friendly Hindi (Devanagari) with key English vocabulary words in brackets.'
          : languageMode === 'en'
            ? 'Respond in simple, encouraging English suitable for Classes 3 to 10.'
            : 'Respond bilingually in simple English paired with clear Hindi (Devanagari) explanations.';

      const contextText =
        wordContext && typeof wordContext === 'object'
          ? `Focused textbook word context: ${JSON.stringify({
              word: wordContext.word,
              hindiMeaning: wordContext.hindiMeaning,
              synonyms: wordContext.synonyms,
              antonyms: wordContext.antonyms,
              definition: wordContext.definition,
              exampleSentence: wordContext.exampleSentence,
            })}`
          : 'No specific word selected; answer based on the student question.';

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `${contextText}\n\nStudent Question: ${question.trim()}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            `You are a warm, encouraging English Vocabulary Teacher for "WONDER WORLD – VOCABULARY MASTER" (guided by Vishwendra Sir) teaching students in Classes 3 to 10 preparing for JNVST Class 6 & 9, Sainik School, Army School, and CBSE exams. ${langInstruction} Keep answers well-structured, concise (under 220 words), accurate, and easy to memorize.`,
        },
      });

      const reply = response.text?.trim();
      if (!reply) {
        return res.status(502).json({ error: 'The AI tutor returned an empty response. Please try again.' });
      }

      return res.json({ reply, source: 'ai' });
    } catch (err: unknown) {
      // Keep provider, key, and infrastructure details in server logs only.
      console.error('AI Tutor request failed:', err instanceof Error ? err.message : 'Unknown error');
      return res.status(500).json({ error: 'Unable to reach AI Tutor right now. Please try again.', code: 'AI_ERROR' });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Wonder World Vocabulary Master running on http://localhost:${PORT}`);
  });
}

startServer();
