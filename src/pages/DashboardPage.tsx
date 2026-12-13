import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, CheckCircle2, Flame, Plus, RefreshCw } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Progress } from '../components/ui/progress';
import { usePaceUpStore } from '../hooks/usePaceUpStore';
import { buildMonthlyMileageChartData, buildWeeklyMileageChartData } from '../utils/analytics';
import { formatDuration, formatPace } from '../utils/pace';
import { cn } from '../lib/utils';

const QUOTES = [
  { text: 'Consistency over months builds the aerobic engine that speedwork alone cannot buy.', author: 'PACEUP Training Principle' },
  { text: 'Run your easy days genuinely easy so your hard days can be meaningfully fast.', author: 'Polarized Endurance Rule' },
  { text: 'Fitness grows during recovery, not during the workout itself. Respect rest days.', author: 'Adaptation Science' },
  { text: 'A missed run is just data; showing up for the next scheduled session is what counts.', author: 'PACEUP Coaching' },
  { text: 'Start slower than your ego wants, finish stronger than your doubts expect.', author: 'Negative Split Mindset' },
];

export default function DashboardPage() {
  const { profile, plan, runs, stats, gamification, toggleSessionCompleted } = usePaceUpStore();
  const [chartView, setChartView] = useState<'weekly' | 'monthly'>('weekly');
  const [quoteIdx, setQuoteIdx] = useState(() => new Date().getDate() % QUOTES.length);

  const todayFormatted = useMemo(
    () =>
      new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }),
    []
  );

  const weeklyChartData = useMemo(() => buildWeeklyMileageChartData(runs, 8), [runs]);
  const monthlyChartData = useMemo(() => buildMonthlyMileageChartData(runs, 6), [runs]);
  const activeChartData: { label: string; distanceKm: number; sessions: number }[] =
    chartView === 'weekly' ? weeklyChartData : monthlyChartData;

  const quote = QUOTES[quoteIdx];
  const greetingName = profile?.name ? profile.name.split(' ')[0] : 'Runner';

  return (
    <AppShell
      title="Dashboard"
      subtitle={todayFormatted}
      action={
        !profile ? (
          <Link to="/onboarding">
            <Button size="sm" variant="outline">
              Complete Assessment
            </Button>
          </Link>
        ) : undefined
      }
    >
      <div className="space-y-6">
        {/* Personal Greeting & Weekly Goal Strip */}
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13161A] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              {todayFormatted}
              {profile ? ` · ${profile.primaryGoal}` : ''}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-zinc-950 dark:text-white">
              Welcome back, {greetingName}.
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 max-w-xl">
              {profile
                ? `Level ${gamification.level} Athlete · ${gamification.totalXp} XP · ${profile.experience} track`
                : 'Complete your Personal Running Assessment to generate a custom weekly schedule and calibrated pace zones.'}
            </p>
          </div>

          <div className="w-full lg:w-80 space-y-2.5">
            <div className="flex items-baseline justify-between text-sm">
              <span className="font-medium text-zinc-700 dark:text-zinc-300">Weekly Target Progress</span>
              <span className="font-mono-tabular font-semibold text-zinc-900 dark:text-white">
                {stats.weeklyDistanceKm.toFixed(1)} / {stats.weeklyTargetKm} km ({stats.weeklyProgressPct}%)
              </span>
            </div>
            <Progress value={stats.weeklyProgressPct} />
            <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
              <span>{Math.max(0, stats.weeklyTargetKm - stats.weeklyDistanceKm).toFixed(1)} km remaining this week</span>
              {!profile && (
                <Link to="/onboarding" className="font-medium text-[#65a30d] dark:text-[#B8FF00] hover:underline">
                  Set Target →
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* 6 Key Metrics Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <Card>
            <CardContent className="p-5">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">This Week</p>
              <p className="font-display text-3xl font-bold mt-1 tabular-nums text-zinc-900 dark:text-white">
                {stats.weeklyDistanceKm.toFixed(1)} <span className="text-base font-sans font-normal text-zinc-500">km</span>
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">This Month</p>
              <p className="font-display text-3xl font-bold mt-1 tabular-nums text-zinc-900 dark:text-white">
                {stats.monthlyDistanceKm.toFixed(1)} <span className="text-base font-sans font-normal text-zinc-500">km</span>
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Total Duration</p>
              <p className="font-mono-tabular text-2xl font-bold mt-1.5 text-zinc-900 dark:text-white">
                {formatDuration(stats.totalDurationSeconds)}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Average Pace</p>
              <p className="font-mono-tabular text-2xl font-bold mt-1.5 text-zinc-900 dark:text-white">
                {stats.avgPaceSecondsPerKm > 0 ? `${formatPace(stats.avgPaceSecondsPerKm)}` : '--:--'}
                <span className="text-xs font-sans font-normal text-zinc-500 ml-1">/km</span>
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Run Sessions</p>
              <p className="font-display text-3xl font-bold mt-1 tabular-nums text-zinc-900 dark:text-white">
                {stats.totalRuns}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Running Streak</p>
              <p className="font-display text-3xl font-bold mt-1 tabular-nums text-zinc-900 dark:text-white flex items-center gap-1.5">
                <Flame className="h-5 w-5 text-orange-500 shrink-0" />
                <span>{stats.streakDays}d</span>
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Chart + Next Workout Split */}
        <div className="grid lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-7">
            <CardHeader className="flex flex-row items-center justify-between gap-4">
              <div>
                <CardTitle>Distance Progression</CardTitle>
                <CardDescription>Computed from your logged training activities</CardDescription>
              </div>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setChartView('weekly')}
                  className={cn(
                    'px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap',
                    chartView === 'weekly'
                      ? 'bg-white dark:bg-[#1d2128] text-zinc-900 dark:text-white shadow-xs'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  )}
                >
                  Weekly
                </button>
                <button
                  type="button"
                  onClick={() => setChartView('monthly')}
                  className={cn(
                    'px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap',
                    chartView === 'monthly'
                      ? 'bg-white dark:bg-[#1d2128] text-zinc-900 dark:text-white shadow-xs'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  )}
                >
                  Monthly
                </button>
              </div>
            </CardHeader>
            <CardContent>
              {runs.length === 0 ? (
                <div className="h-64 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-800 flex flex-col items-center justify-center text-center p-6">
                  <p className="text-sm font-medium text-zinc-900 dark:text-white">No logged runs yet</p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-xs">
                    Record your first activity to visualize weekly and monthly distance trends.
                  </p>
                  <Link to="/activity" className="mt-4">
                    <Button size="sm" variant="primary">
                      <Plus className="h-3.5 w-3.5" />
                      <span>Log First Run</span>
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={activeChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#71717a' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#71717a' }} axisLine={false} tickLine={false} unit=" km" />
                      <Tooltip
                        cursor={{ fill: 'rgba(184,255,0,0.08)' }}
                        contentStyle={{
                          backgroundColor: '#13161A',
                          border: '1px solid #27272a',
                          borderRadius: '10px',
                          fontSize: '12px',
                          color: '#fff',
                        }}
                        formatter={(value: unknown) => [`${value} km`, 'Distance']}
                      />
                      <Bar dataKey="distanceKm" fill="#B8FF00" radius={[6, 6, 0, 0]} maxBarSize={42} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Next Scheduled Workout + Latest Performance */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Next Scheduled Workout</CardTitle>
                <CardDescription>
                  {plan ? plan.name : 'No training plan generated yet'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {stats.nextSession ? (
                  <div className="space-y-4">
                    <div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono-tabular">
                        {stats.nextSession.date} · {stats.nextSession.dayOfWeek} · {stats.nextSession.workoutType}
                      </p>
                      <h4 className="text-base font-semibold text-zinc-900 dark:text-white mt-1">
                        {stats.nextSession.title}
                      </h4>
                      <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1.5">
                        {stats.nextSession.description}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs font-mono-tabular text-zinc-600 dark:text-zinc-300 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                      <span>{stats.nextSession.targetDistanceKm} km</span>
                      <span aria-hidden="true">·</span>
                      <span>~{stats.nextSession.estimatedDurationMin} min</span>
                      <span aria-hidden="true">·</span>
                      <span>{stats.nextSession.targetPaceRange}</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => toggleSessionCompleted(stats.nextSession!.id)}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Mark Completed</span>
                      </Button>
                      <Link to="/training-plan">
                        <Button size="sm" variant="outline">
                          <span>Open Plan</span>
                        </Button>
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">
                      {plan
                        ? 'All upcoming scheduled running workouts are completed!'
                        : 'Complete your Personal Running Assessment to generate a structured multi-week plan.'}
                    </p>
                    <Link to={plan ? '/training-plan' : '/onboarding'}>
                      <Button size="sm" variant="primary">
                        <span>{plan ? 'Review Training Plan' : 'Start Assessment'}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Latest Activity</CardTitle>
                <CardDescription>Most recent logged running session</CardDescription>
              </CardHeader>
              <CardContent>
                {stats.latestRun ? (
                  <div className="space-y-3">
                    <div className="flex items-baseline justify-between">
                      <span className="text-sm font-semibold text-zinc-900 dark:text-white">
                        {stats.latestRun.workoutType}
                      </span>
                      <span className="text-xs font-mono-tabular text-zinc-500">
                        {stats.latestRun.date}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-3 pt-2 border-t border-zinc-200 dark:border-zinc-800 text-sm">
                      <div>
                        <p className="text-xs text-zinc-500">Distance</p>
                        <p className="font-mono-tabular font-semibold text-zinc-900 dark:text-white">
                          {stats.latestRun.distanceKm.toFixed(2)} km
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-zinc-500">Duration</p>
                        <p className="font-mono-tabular font-semibold text-zinc-900 dark:text-white">
                          {formatDuration(stats.latestRun.durationSeconds)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-zinc-500">Avg Pace</p>
                        <p className="font-mono-tabular font-semibold text-[#65a30d] dark:text-[#B8FF00]">
                          {formatPace(stats.latestRun.avgPaceSecondsPerKm)} /km
                        </p>
                      </div>
                    </div>
                    {stats.latestRun.notes && (
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 pt-1">
                        “{stats.latestRun.notes}”
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">
                      No runs logged yet. Record your latest jog or track workout to see splits and pace analysis.
                    </p>
                    <Link to="/activity">
                      <Button size="sm" variant="outline">
                        <span>Go to Running Log</span>
                      </Button>
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Motivational Quote */}
        <Card>
          <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-base font-medium text-zinc-900 dark:text-white">“{quote.text}”</p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">{quote.author}</p>
            </div>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setQuoteIdx((prev) => (prev + 1) % QUOTES.length)}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Next Quote</span>
            </Button>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
