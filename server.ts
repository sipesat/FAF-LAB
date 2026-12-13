import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { generateRuleBasedCoachReply, hasConcerningMedicalSymptom } from './src/utils/coachFallback.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
    });
  });

  app.post('/api/coach', async (req: Request, res: Response) => {
    try {
      const { message, history = [], profile = null, runs = [], plan = null, recoveryLogs = [] } = req.body || {};

      if (typeof message !== 'string' || !message.trim()) {
        return res.status(400).json({ error: 'Message is required.' });
      }

      if (hasConcerningMedicalSymptom(message)) {
        const safetyReply = generateRuleBasedCoachReply({
          message,
          profile,
          runs,
          plan,
          recoveryLogs,
        });
        return res.json({ reply: safetyReply, source: 'rule-based' });
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        const fallbackReply = generateRuleBasedCoachReply({
          message,
          profile,
          runs,
          plan,
          recoveryLogs,
        });
        return res.json({
          reply: fallbackReply,
          source: 'rule-based',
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

      const recentRunsSummary = Array.isArray(runs) && runs.length > 0
        ? runs.slice(0, 8).map((r: { date: string; distanceKm: number; avgPaceSecondsPerKm: number; workoutType: string; feeling: string }) =>
            `${r.date}: ${r.distanceKm}km (${r.workoutType}, avg pace ${Math.floor(r.avgPaceSecondsPerKm / 60)}:${String(r.avgPaceSecondsPerKm % 60).padStart(2, '0')}/km, feeling ${r.feeling})`
          ).join('\n')
        : 'No runs logged yet.';

      const nextWorkouts = plan?.sessions
        ? plan.sessions
            .filter((s: { completed: boolean; workoutType: string }) => !s.completed && s.workoutType !== 'Rest Day')
            .slice(0, 4)
            .map((s: { date: string; title: string; targetDistanceKm: number; targetPaceRange: string }) =>
              `${s.date}: ${s.title} (${s.targetDistanceKm}km @ ${s.targetPaceRange})`
            )
            .join('\n')
        : 'No training plan generated yet.';

      const recentRecovery = Array.isArray(recoveryLogs) && recoveryLogs.length > 0
        ? `Latest check-in (${recoveryLogs[0].date}): ${recoveryLogs[0].sleepHours}h sleep, fatigue ${recoveryLogs[0].fatigueLevel}/5, soreness ${recoveryLogs[0].muscleSoreness}/5, mood ${recoveryLogs[0].mood}`
        : 'No recovery check-ins logged.';

      const conversationHistory = Array.isArray(history)
        ? history
            .slice(-6)
            .map((m: { role: string; content: string }) => `${m.role === 'user' ? 'Runner' : 'Coach'}: ${m.content}`)
            .join('\n')
        : '';

      const systemInstruction = [
        'You are PACEUP Coach, an expert, empathetic, evidence-based personal digital running coach.',
        'Provide practical, clear, structured coaching tailored to the athlete profile, recent training logs, upcoming sessions, and recovery state.',
        'Strictly obey safety boundaries: NEVER diagnose injuries, illnesses, or medical conditions. If the runner mentions sharp/worsening pain, injury, chest pain, dizziness, or concerning symptoms, instruct them to stop training and seek evaluation from a qualified healthcare professional.',
        'Keep responses concise (120-220 words), actionable, encouraging, and match the user language (Indonesian or English). Do not use markdown tables.',
      ].join(' ');

      const prompt = [
        `ATHLETE PROFILE: ${profile ? `${profile.name}, age ${profile.age}, level ${profile.experience}, goal "${profile.primaryGoal}", weekly target ${profile.currentWeeklyKm}km, frequency ${profile.weeklyFrequency}x/week` : 'Not completed onboarding yet'}`,
        `RECENT RUNS:\n${recentRunsSummary}`,
        `UPCOMING PLAN SESSIONS:\n${nextWorkouts}`,
        `RECOVERY STATE:\n${recentRecovery}`,
        conversationHistory ? `RECENT CONVERSATION:\n${conversationHistory}` : '',
        `RUNNER QUESTION: ${message.trim()}`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction,
        },
      });

      const text = response.text?.trim();
      if (!text) {
        throw new Error('Empty response from Gemini API.');
      }

      return res.json({ reply: text, source: 'gemini' });
    } catch (err) {
      console.error('Coach API error:', err);
      const { message = '', profile = null, runs = [], plan = null, recoveryLogs = [] } = req.body || {};
      // If upstream key fails or rate-limits, return meaningful error status when key is invalid, or safe rule-based fallback
      const errMsg = err instanceof Error ? err.message : 'Upstream coaching error';
      if (errMsg.includes('API_KEY_INVALID') || errMsg.includes('PERMISSION_DENIED')) {
        return res.status(502).json({
          error: 'Gemini API key error. Please verify GEMINI_API_KEY in Settings > Secrets.',
        });
      }
      const fallbackReply = generateRuleBasedCoachReply({
        message: String(message),
        profile,
        runs,
        plan,
        recoveryLogs,
      });
      return res.json({ reply: fallbackReply, source: 'rule-based' });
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
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PACEUP server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
