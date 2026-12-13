import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Circle, RefreshCw, SlidersHorizontal } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Dialog } from '../components/ui/dialog';
import { Progress } from '../components/ui/progress';
import { usePaceUpStore } from '../hooks/usePaceUpStore';
import { TrainingSession } from '../types/running';
import { cn } from '../lib/utils';

export default function TrainingPlanPage() {
  const { profile, plan, regeneratePlan, toggleSessionCompleted } = usePaceUpStore();
  const [selectedWeek, setSelectedWeek] = useState(1);
  const [activeSession, setActiveSession] = useState<TrainingSession | null>(null);

  const weekNumbers = useMemo(() => {
    if (!plan) return [];
    return Array.from({ length: plan.totalWeeks }, (_, i) => i + 1);
  }, [plan]);

  const weekSessions = useMemo(() => {
    if (!plan) return [];
    return plan.sessions.filter((s) => s.weekNumber === selectedWeek);
  }, [plan, selectedWeek]);

  const weekSummary = useMemo(() => {
    const totalKm = weekSessions.reduce((s, x) => s + x.targetDistanceKm, 0);
    const activeRuns = weekSessions.filter((s) => s.workoutType !== 'Rest Day');
    const completedRuns = activeRuns.filter((s) => s.completed);
    return {
      totalKm: Number(totalKm.toFixed(1)),
      activeCount: activeRuns.length,
      completedCount: completedRuns.length,
    };
  }, [weekSessions]);

  const overallCompletion = useMemo(() => {
    if (!plan) return 0;
    const active = plan.sessions.filter((s) => s.workoutType !== 'Rest Day');
    if (active.length === 0) return 0;
    const done = active.filter((s) => s.completed).length;
    return Math.round((done / active.length) * 100);
  }, [plan]);

  return (
    <AppShell
      title="Personalized Training Plan"
      subtitle={plan ? `${plan.name} · ${plan.level}` : 'Progressive periodized running schedule'}
      action={
        profile ? (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              regeneratePlan();
              setSelectedWeek(1);
            }}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Regenerate Plan</span>
          </Button>
        ) : undefined
      }
    >
      {!plan || !profile ? (
        <Card>
          <CardContent className="p-10 text-center space-y-4">
            <h2 className="font-display text-3xl font-bold text-zinc-900 dark:text-white">
              No Training Plan Generated Yet
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 max-w-md mx-auto">
              Complete the Personal Running Assessment so PACEUP can build a progressive, recovery-balanced plan tailored to your mileage, availability, and target distance.
            </p>
            <Link to="/onboarding" className="inline-block">
              <Button size="lg" variant="primary">
                <SlidersHorizontal className="h-4 w-4" />
                <span>Start Running Assessment</span>
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Block Summary Bar */}
          <Card>
            <CardContent className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-1">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {plan.goal} · {plan.totalWeeks} Weeks · Started {plan.startDate}
                  {plan.targetDate ? ` · Target Event ${plan.targetDate}` : ''}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950 dark:text-white">
                  {plan.name}
                </h2>
              </div>

              <div className="w-full md:w-72 space-y-2">
                <div className="flex justify-between text-xs font-medium">
                  <span className="text-zinc-500 dark:text-zinc-400">Overall Block Completion</span>
                  <span className="font-mono-tabular text-zinc-900 dark:text-white">{overallCompletion}%</span>
                </div>
                <Progress value={overallCompletion} />
              </div>
            </CardContent>
          </Card>

          {/* Week Selector Strip */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {weekNumbers.map((wk) => (
              <button
                key={wk}
                type="button"
                onClick={() => setSelectedWeek(wk)}
                className={cn(
                  'h-10 px-4 rounded-xl border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors',
                  selectedWeek === wk
                    ? 'border-[#84cc16] dark:border-[#B8FF00] bg-zinc-900 text-white dark:bg-[#B8FF00] dark:text-zinc-950'
                    : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13161A] text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                )}
              >
                Week {wk}
              </button>
            ))}
          </div>

          {/* Week Volume Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 px-1">
            <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Week {selectedWeek} Target Volume:{' '}
              <span className="font-mono-tabular font-bold text-zinc-950 dark:text-white">
                {weekSummary.totalKm} km
              </span>
            </p>
            <p className="text-xs font-mono-tabular text-zinc-500 dark:text-zinc-400">
              {weekSummary.completedCount} / {weekSummary.activeCount} workouts completed
            </p>
          </div>

          {/* Daily Workout Cards */}
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            {weekSessions.map((session) => {
              const isRest = session.workoutType === 'Rest Day';
              return (
                <Card
                  key={session.id}
                  className={cn(
                    'flex flex-col justify-between transition-colors',
                    session.completed && 'border-[#84cc16]/60 dark:border-[#B8FF00]/50'
                  )}
                >
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400 font-mono-tabular">
                      <span>
                        {session.dayOfWeek} · {session.date}
                      </span>
                      <span>{session.intensity}</span>
                    </div>
                    <CardTitle className="mt-1">{session.title}</CardTitle>
                    <CardDescription>{session.workoutType}</CardDescription>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    {!isRest ? (
                      <div className="grid grid-cols-3 gap-2 py-2.5 border-y border-zinc-200 dark:border-zinc-800 text-xs">
                        <div>
                          <p className="text-zinc-500">Distance</p>
                          <p className="font-mono-tabular font-semibold text-zinc-900 dark:text-white mt-0.5">
                            {session.targetDistanceKm} km
                          </p>
                        </div>
                        <div>
                          <p className="text-zinc-500">Est. Time</p>
                          <p className="font-mono-tabular font-semibold text-zinc-900 dark:text-white mt-0.5">
                            {session.estimatedDurationMin} min
                          </p>
                        </div>
                        <div>
                          <p className="text-zinc-500">Target Pace</p>
                          <p className="font-mono-tabular font-semibold text-[#0ea5e9] mt-0.5">
                            {session.targetPaceRange.replace(' /km', '')}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 py-2.5 border-y border-zinc-200 dark:border-zinc-800">
                        Scheduled recovery day — no running volume.
                      </p>
                    )}

                    <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
                      {session.description}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <Button
                        size="sm"
                        variant={session.completed ? 'primary' : 'outline'}
                        onClick={() => toggleSessionCompleted(session.id)}
                      >
                        {session.completed ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <Circle className="h-3.5 w-3.5" />
                        )}
                        <span>{session.completed ? 'Completed' : 'Mark Done'}</span>
                      </Button>

                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setActiveSession(session)}
                      >
                        Instructions
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* Session Detail Modal */}
      <Dialog
        open={Boolean(activeSession)}
        onClose={() => setActiveSession(null)}
        title={activeSession?.title || ''}
        description={
          activeSession
            ? `${activeSession.date} (${activeSession.dayOfWeek}) · ${activeSession.workoutType}`
            : undefined
        }
      >
        {activeSession && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-3 gap-3 pb-4 border-b border-zinc-200 dark:border-zinc-800">
              <div>
                <p className="text-xs text-zinc-500">Target Distance</p>
                <p className="font-mono-tabular font-semibold text-zinc-900 dark:text-white">
                  {activeSession.targetDistanceKm} km
                </p>
              </div>
              <div>
                <p className="text-xs text-zinc-500">Est. Duration</p>
                <p className="font-mono-tabular font-semibold text-zinc-900 dark:text-white">
                  {activeSession.estimatedDurationMin} min
                </p>
              </div>
              <div>
                <p className="text-xs text-zinc-500">Target Pace</p>
                <p className="font-mono-tabular font-semibold text-[#65a30d] dark:text-[#B8FF00]">
                  {activeSession.targetPaceRange}
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Session Purpose</p>
              <p className="text-zinc-800 dark:text-zinc-200 mt-1">{activeSession.purpose}</p>
            </div>

            <div>
              <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Main Workout</p>
              <p className="text-zinc-800 dark:text-zinc-200 mt-1">{activeSession.description}</p>
            </div>

            <div>
              <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Warm-Up Protocol</p>
              <p className="text-zinc-800 dark:text-zinc-200 mt-1">{activeSession.warmup}</p>
            </div>

            <div>
              <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Cool-Down Protocol</p>
              <p className="text-zinc-800 dark:text-zinc-200 mt-1">{activeSession.cooldown}</p>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-zinc-200 dark:border-zinc-800">
              <Button
                variant={activeSession.completed ? 'outline' : 'primary'}
                onClick={() => {
                  toggleSessionCompleted(activeSession.id);
                  setActiveSession({ ...activeSession, completed: !activeSession.completed });
                }}
              >
                {activeSession.completed ? 'Mark Incomplete' : 'Mark Completed'}
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </AppShell>
  );
}
