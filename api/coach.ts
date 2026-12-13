import { GoogleGenAI } from '@google/genai';
import { generateRuleBasedCoachReply, hasConcerningMedicalSymptom } from '../src/utils/coachFallback';

export default async function handler(req: { method?: string; body?: Record<string, unknown> }, res: { status: (code: number) => { json: (data: unknown) => void } }) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body = req.body || {};
  const message = typeof body.message === 'string' ? body.message : '';
  const profile = (body.profile as Parameters<typeof generateRuleBasedCoachReply>[0]['profile']) || null;
  const runs = (body.runs as Parameters<typeof generateRuleBasedCoachReply>[0]['runs']) || [];
  const plan = (body.plan as Parameters<typeof generateRuleBasedCoachReply>[0]['plan']) || null;
  const recoveryLogs = (body.recoveryLogs as Parameters<typeof generateRuleBasedCoachReply>[0]['recoveryLogs']) || [];

  if (!message.trim()) {
    return res.status(400).json({ error: 'Message is required.' });
  }

  if (hasConcerningMedicalSymptom(message)) {
    return res.status(200).json({
      reply: generateRuleBasedCoachReply({ message, profile, runs, plan, recoveryLogs }),
      source: 'rule-based',
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return res.status(200).json({
      reply: generateRuleBasedCoachReply({ message, profile, runs, plan, recoveryLogs }),
      source: 'rule-based',
    });
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Athlete: ${profile?.name || 'Runner'} (${profile?.experience || 'Intermediate'}, Goal: ${profile?.primaryGoal || 'General'}). Question: ${message}`,
      config: {
        systemInstruction:
          'You are PACEUP Coach, a digital running coach. Never diagnose medical conditions or injuries; advise medical evaluation for pain or concerning symptoms. Give concise, practical running advice.',
      },
    });

    return res.status(200).json({
      reply: response.text?.trim() || generateRuleBasedCoachReply({ message, profile, runs, plan, recoveryLogs }),
      source: 'gemini',
    });
  } catch {
    return res.status(200).json({
      reply: generateRuleBasedCoachReply({ message, profile, runs, plan, recoveryLogs }),
      source: 'rule-based',
    });
  }
}
