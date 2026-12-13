import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { HeartPulse, ShieldAlert, Trash2 } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Input, Label, Select, Textarea } from '../components/ui/input';
import { usePaceUpStore } from '../hooks/usePaceUpStore';
import { buildRecoveryRecommendation } from '../utils/analytics';
import { getLocalDateString } from '../utils/pace';

const recoverySchema = z.object({
  date: z.string().min(1),
  sleepHours: z.coerce.number().min(0).max(16),
  fatigueLevel: z.coerce.number().min(1).max(5),
  muscleSoreness: z.coerce.number().min(1).max(5),
  mood: z.enum(['Great', 'Good', 'Neutral', 'Low', 'Stressed']),
  isRestDay: z.boolean(),
  notes: z.string().optional(),
});

type RecoveryInput = z.input<typeof recoverySchema>;
type RecoveryOutput = z.output<typeof recoverySchema>;

export default function RecoveryPage() {
  const { recoveryLogs, addRecoveryLog, deleteRecoveryLog } = usePaceUpStore();

  const { register, handleSubmit, reset } = useForm<RecoveryInput, unknown, RecoveryOutput>({
    resolver: zodResolver(recoverySchema),
    defaultValues: {
      date: getLocalDateString(),
      sleepHours: 7.5,
      fatigueLevel: 2,
      muscleSoreness: 2,
      mood: 'Good',
      isRestDay: false,
      notes: '',
    },
  });

  const onSubmit = (data: RecoveryOutput) => {
    const recommendation = buildRecoveryRecommendation(
      data.sleepHours,
      data.fatigueLevel,
      data.muscleSoreness,
      data.isRestDay
    );
    addRecoveryLog({
      date: data.date,
      sleepHours: data.sleepHours,
      fatigueLevel: data.fatigueLevel,
      muscleSoreness: data.muscleSoreness,
      mood: data.mood,
      isRestDay: data.isRestDay,
      notes: (data.notes || '').trim(),
      recommendation,
    });
    reset({
      date: getLocalDateString(),
      sleepHours: 7.5,
      fatigueLevel: 2,
      muscleSoreness: 2,
      mood: 'Good',
      isRestDay: false,
      notes: '',
    });
  };

  const latest = recoveryLogs[0] || null;

  return (
    <AppShell
      title="Recovery & Wellness"
      subtitle="Track sleep, fatigue, muscle soreness, and readiness check-ins"
    >
      <div className="space-y-6">
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle>Daily Wellness Check-In</CardTitle>
              <CardDescription>Log readiness signals to tailor daily training intensity</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="rec-date">Date</Label>
                    <Input id="rec-date" type="date" {...register('date')} />
                  </div>
                  <div>
                    <Label htmlFor="rec-sleep">Sleep Duration (hrs)</Label>
                    <Input id="rec-sleep" type="number" step="0.5" min={0} max={16} {...register('sleepHours')} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="rec-fatigue">Fatigue Level (1–5)</Label>
                    <Select id="rec-fatigue" {...register('fatigueLevel')}>
                      <option value={1}>1 — Very Fresh</option>
                      <option value={2}>2 — Light Fatigue</option>
                      <option value={3}>3 — Moderate</option>
                      <option value={4}>4 — Heavy Fatigue</option>
                      <option value={5}>5 — Exhausted</option>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="rec-soreness">Muscle Soreness (1–5)</Label>
                    <Select id="rec-soreness" {...register('muscleSoreness')}>
                      <option value={1}>1 — No Soreness</option>
                      <option value={2}>2 — Mild Tightness</option>
                      <option value={3}>3 — Noticeable</option>
                      <option value={4}>4 — Very Sore</option>
                      <option value={5}>5 — Severe Soreness</option>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 items-end">
                  <div>
                    <Label htmlFor="rec-mood">Mood</Label>
                    <Select id="rec-mood" {...register('mood')}>
                      <option value="Great">Great</option>
                      <option value="Good">Good</option>
                      <option value="Neutral">Neutral</option>
                      <option value="Low">Low</option>
                      <option value="Stressed">Stressed</option>
                    </Select>
                  </div>

                  <label className="flex items-center gap-2.5 h-10 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 cursor-pointer text-sm">
                    <input type="checkbox" {...register('isRestDay')} className="accent-[#84cc16]" />
                    <span>Scheduled Rest Day</span>
                  </label>
                </div>

                <div>
                  <Label htmlFor="rec-notes">Recovery Notes</Label>
                  <Textarea
                    id="rec-notes"
                    placeholder="Tight calves, hydration status, mobility routine..."
                    {...register('notes')}
                  />
                </div>

                <Button type="submit" variant="primary" className="w-full">
                  <HeartPulse className="h-4 w-4" />
                  <span>Save Check-In</span>
                </Button>
              </form>
            </CardContent>
          </Card>

          <div className="lg:col-span-7 space-y-6">
            {latest && (
              <Card>
                <CardHeader>
                  <CardTitle>Latest Recovery Guidance ({latest.date})</CardTitle>
                  <CardDescription>
                    Sleep {latest.sleepHours}h · Fatigue {latest.fatigueLevel}/5 · Soreness {latest.muscleSoreness}/5 · Mood {latest.mood}
                  </CardDescription>
                </CardHeader>
                <CardContent className="text-sm text-zinc-700 dark:text-zinc-200 leading-relaxed">
                  {latest.recommendation}
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle>Check-In History</CardTitle>
                <CardDescription>Recorded sleep and soreness logs</CardDescription>
              </CardHeader>
              <CardContent>
                {recoveryLogs.length === 0 ? (
                  <p className="text-sm text-zinc-500 dark:text-zinc-400 py-4">
                    No recovery logs yet. Complete your first check-in to receive tailored readiness recommendations.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {recoveryLogs.map((entry) => (
                      <div
                        key={entry.id}
                        className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular text-zinc-500">
                            <span className="font-semibold text-zinc-900 dark:text-white">{entry.date}</span>
                            <span aria-hidden="true">·</span>
                            <span>{entry.sleepHours}h sleep</span>
                            <span aria-hidden="true">·</span>
                            <span>Fatigue {entry.fatigueLevel}/5</span>
                            <span aria-hidden="true">·</span>
                            <span>Soreness {entry.muscleSoreness}/5</span>
                            {entry.isRestDay && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-[#65a30d] dark:text-[#B8FF00]">Rest Day</span>
                              </>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => deleteRecoveryLog(entry.id)}
                            aria-label={`Delete check-in ${entry.date}`}
                            className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-zinc-500 hover:text-red-500 hover:bg-red-500/10"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                          {entry.recommendation}
                        </p>
                        {entry.notes && (
                          <p className="text-xs text-zinc-500 italic">Note: {entry.notes}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13161A] p-4 flex items-start gap-3 text-xs text-zinc-600 dark:text-zinc-400">
              <ShieldAlert className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
              <p>
                Recovery recommendations are general training load cues and do not constitute medical diagnosis or clinical clearance. Seek medical evaluation for persistent pain, joint swelling, or unusual exhaustion.
              </p>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
