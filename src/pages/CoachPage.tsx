import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, Send, ShieldAlert, Trash2 } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { usePaceUpStore } from '../hooks/usePaceUpStore';
import { generateRuleBasedCoachReply } from '../utils/coachFallback';
import { cn } from '../lib/utils';

const QUICK_PROMPTS = [
  'What workout should I do today?',
  'Evaluate my recent running performance',
  'Explain my training pace zones',
  'Should I take a rest or recovery day?',
  'Give me motivation for staying consistent',
];

export default function CoachPage() {
  const { profile, runs, plan, recoveryLogs, coachMessages, addCoachMessage, clearCoachHistory } =
    usePaceUpStore();
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    setErrorMsg(null);
    addCoachMessage({ role: 'user', content: trimmed });
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: coachMessages.slice(-6),
          profile,
          runs: runs.slice(0, 12),
          plan,
          recoveryLogs: recoveryLogs.slice(0, 5),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Coach service failed.');
      }

      addCoachMessage({
        role: 'coach',
        content: data.reply,
        source: data.source || 'gemini',
      });
    } catch (err) {
      // Seamless local rule-based fallback if network/serverless is offline
      const fallback = generateRuleBasedCoachReply({
        message: trimmed,
        profile,
        runs,
        plan,
        recoveryLogs,
      });
      addCoachMessage({
        role: 'coach',
        content: fallback,
        source: 'rule-based',
      });
      if (err instanceof Error && err.message.includes('API key')) {
        setErrorMsg(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <AppShell
      title="AI Running Coach"
      subtitle="Context-aware daily guidance, pace coaching, and recovery strategy"
      action={
        coachMessages.length > 0 ? (
          <Button size="sm" variant="ghost" onClick={clearCoachHistory}>
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear Chat</span>
          </Button>
        ) : undefined
      }
    >
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Main Conversation Panel */}
        <Card className="lg:col-span-8 flex flex-col min-h-[540px]">
          <CardHeader className="border-b border-zinc-200 dark:border-zinc-800">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-zinc-900 dark:bg-[#B8FF00] text-white dark:text-zinc-950 flex items-center justify-center shrink-0">
                  <Bot className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle>PACEUP Coach</CardTitle>
                  <CardDescription>
                    Uses your profile, training schedule, recent runs, and recovery check-ins
                  </CardDescription>
                </div>
              </div>
            </div>
          </CardHeader>

          <CardContent className="flex-1 flex flex-col justify-between p-6 gap-4">
            <div className="space-y-4 overflow-y-auto max-h-[420px] pr-1">
              {coachMessages.length === 0 ? (
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0F1215] p-6 space-y-3">
                  <p className="text-sm font-semibold text-zinc-900 dark:text-white">
                    Ready when you are{profile?.name ? `, ${profile.name.split(' ')[0]}` : ''}.
                  </p>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    Ask me what workout fits your readiness today, how to hit your tempo pace, how your recent mileage is progressing, or when to schedule a rest day.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-2">
                    {QUICK_PROMPTS.map((qp) => (
                      <button
                        key={qp}
                        type="button"
                        onClick={() => sendMessage(qp)}
                        className="text-left text-xs font-medium px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#13161A] hover:border-[#84cc16] dark:hover:border-[#B8FF00] transition-colors"
                      >
                        {qp}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                coachMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={cn(
                      'flex flex-col max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line',
                      msg.role === 'user'
                        ? 'ml-auto bg-zinc-900 text-white dark:bg-[#B8FF00] dark:text-zinc-950 font-medium'
                        : 'mr-auto border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0F1215] text-zinc-800 dark:text-zinc-200'
                    )}
                  >
                    <span>{msg.content}</span>
                    <span className="mt-1.5 text-[11px] opacity-60 font-mono-tabular">
                      {msg.role === 'user' ? 'You' : msg.source === 'rule-based' ? 'Coach (Rule Engine)' : 'PACEUP Coach'}
                    </span>
                  </div>
                ))
              )}

              {loading && (
                <div className="mr-auto rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0F1215] px-4 py-3 text-sm text-zinc-500">
                  Analyzing your training context...
                </div>
              )}
            </div>

            {errorMsg && (
              <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-600 dark:text-amber-300">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about today's run, pace zones, fatigue, or race prep..."
                disabled={loading}
              />
              <Button type="submit" variant="primary" disabled={loading || !input.trim()}>
                <Send className="h-4 w-4" />
                <span>Send</span>
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Right Context & Safety Guardrail Column */}
        <div className="lg:col-span-4 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Quick Topics</CardTitle>
              <CardDescription>One-click coaching check-ins</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {QUICK_PROMPTS.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  disabled={loading}
                  onClick={() => sendMessage(qp)}
                  className="w-full text-left px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800/70 transition-colors"
                >
                  {qp}
                </button>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Active Athlete Context</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
              <div className="flex justify-between py-1 border-b border-zinc-200 dark:border-zinc-800">
                <span>Profile</span>
                <span className="font-medium text-zinc-900 dark:text-white">
                  {profile ? `${profile.name} (${profile.experience})` : 'Not set'}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-zinc-200 dark:border-zinc-800">
                <span>Goal</span>
                <span className="font-medium text-zinc-900 dark:text-white">
                  {profile?.primaryGoal || '—'}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-zinc-200 dark:border-zinc-800">
                <span>Logged Runs</span>
                <span className="font-mono-tabular font-medium text-zinc-900 dark:text-white">
                  {runs.length}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span>Recovery Logs</span>
                <span className="font-mono-tabular font-medium text-zinc-900 dark:text-white">
                  {recoveryLogs.length}
                </span>
              </div>
              {!profile && (
                <Link to="/onboarding" className="block pt-2">
                  <Button size="sm" variant="outline" className="w-full">
                    Complete Assessment
                  </Button>
                </Link>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 flex items-start gap-3">
              <ShieldAlert className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
              <div className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                <p className="font-semibold text-zinc-900 dark:text-white mb-1">Medical &amp; Injury Boundary</p>
                PACEUP Coach provides training guidance only and cannot diagnose injuries or medical conditions. Stop exercising and consult a healthcare professional if you experience sharp pain, chest discomfort, dizziness, or swelling.
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
