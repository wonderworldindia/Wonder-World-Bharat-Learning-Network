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

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
    });
  });

  app.post('/api/tutor', async (req, res) => {
    try {
      const { question, wordContext, languageMode } = req.body ?? {};
      if (typeof question !== 'string' || !question.trim()) {
        return res.status(400).json({ error: 'Please enter a valid vocabulary question.' });
      }
      if (question.length > 600) {
        return res.status(400).json({ error: 'Question is too long (maximum 600 characters).' });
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
      const message = err instanceof Error ? err.message : 'Unable to reach AI Tutor right now.';
      return res.status(500).json({ error: message, code: 'AI_ERROR' });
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
