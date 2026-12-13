import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Plus } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { usePaceUpStore } from '../hooks/usePaceUpStore';
import {
  TimeframeFilter,
  buildMonthlyMileageChartData,
  buildWeeklyMileageChartData,
  computeDistanceDistribution,
  computePersonalBests,
  filterRunsByTimeframe,
  generateAutomaticInsights,
} from '../utils/analytics';
import { formatDuration, formatPace } from '../utils/pace';
import { cn } from '../lib/utils';

const TIMEFRAMES: { key: TimeframeFilter; label: string }[] = [
  { key: '7d', label: '7 Days' },
  { key: '30d', label: '30 Days' },
  { key: '3m', label: '3 Months' },
  { key: '6m', label: '6 Months' },
  { key: '1y', label: '1 Year' },
];

export default function AnalyticsPage() {
  const { runs, recoveryLogs } = usePaceUpStore();
  const [timeframe, setTimeframe] = useState<TimeframeFilter>('30d');

  const scopedRuns = useMemo(() => filterRunsByTimeframe(runs, timeframe), [runs, timeframe]);
  const weeklyData = useMemo(() => buildWeeklyMileageChartData(runs, 10), [runs]);
  const monthlyData = useMemo(() => buildMonthlyMileageChartData(runs, 6), [runs]);
  const distribution = useMemo(() => computeDistanceDistribution(scopedRuns), [scopedRuns]);
  const pbs = useMemo(() => computePersonalBests(runs), [runs]);
  const insights = useMemo(
    () => generateAutomaticInsights(runs, recoveryLogs, timeframe),
    [runs, recoveryLogs, timeframe]
  );

  const paceSeries = useMemo(
    () =>
      scopedRuns.map((r) => ({
        date: r.date.slice(5),
        paceSec: r.avgPaceSecondsPerKm,
        distance: r.distanceKm,
      })),
    [scopedRuns]
  );

  const scopedSummary = useMemo(() => {
    const totalKm = scopedRuns.reduce((s, r) => s + r.distanceKm, 0);
    const totalSec = scopedRuns.reduce((s, r) => s + r.durationSeconds, 0);
    const avgPace = totalKm > 0 ? Math.round(totalSec / totalKm) : 0;
    const activeDays = new Set(scopedRuns.map((r) => r.date)).size;
    return { totalKm, totalSec, avgPace, count: scopedRuns.length, activeDays };
  }, [scopedRuns]);

  return (
    <AppShell
      title="Performance Analytics"
      subtitle="Data-driven trends computed strictly from your logged runs"
      action={
        <div className="flex items-center gap-1 p-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 overflow-x-auto">
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf.key}
              type="button"
              onClick={() => setTimeframe(tf.key)}
              className={cn(
                'px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap transition-colors',
                timeframe === tf.key
                  ? 'bg-white dark:bg-[#1d2128] text-zinc-900 dark:text-white shadow-xs'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              )}
            >
              {tf.label}
            </button>
          ))}
        </div>
      }
    >
      {runs.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center space-y-4">
            <h2 className="font-display text-3xl font-bold text-zinc-900 dark:text-white">
              Analytics Unlock After Your First Run
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 max-w-md mx-auto">
              PACEUP never fabricates charts with dummy numbers. Log your running sessions to reveal real pace progression, weekly volume, distance distribution, and personal bests.
            </p>
            <Link to="/activity" className="inline-block">
              <Button size="lg" variant="primary">
                <Plus className="h-4 w-4" />
                <span>Log First Activity</span>
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <Card>
              <CardContent className="p-5">
                <p className="text-xs text-zinc-500">Scoped Distance</p>
                <p className="font-display text-3xl font-bold mt-1 tabular-nums text-zinc-900 dark:text-white">
                  {scopedSummary.totalKm.toFixed(1)} <span className="text-sm font-sans font-normal text-zinc-500">km</span>
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs text-zinc-500">Total Running Time</p>
                <p className="font-mono-tabular text-2xl font-bold mt-1.5 text-zinc-900 dark:text-white">
                  {formatDuration(scopedSummary.totalSec)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs text-zinc-500">Window Avg Pace</p>
                <p className="font-mono-tabular text-2xl font-bold mt-1.5 text-[#65a30d] dark:text-[#B8FF00]">
                  {scopedSummary.avgPace > 0 ? `${formatPace(scopedSummary.avgPace)} /km` : '--:--'}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs text-zinc-500">Frequency</p>
                <p className="font-display text-3xl font-bold mt-1 tabular-nums text-zinc-900 dark:text-white">
                  {scopedSummary.count} <span className="text-sm font-sans font-normal text-zinc-500">runs</span>
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs text-zinc-500">Active Days</p>
                <p className="font-display text-3xl font-bold mt-1 tabular-nums text-zinc-900 dark:text-white">
                  {scopedSummary.activeDays} <span className="text-sm font-sans font-normal text-zinc-500">days</span>
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Pace Progression + Weekly Mileage */}
          <div className="grid lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Pace Progression</CardTitle>
                <CardDescription>Lower seconds/km indicates faster pace across selected window</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={paceSeries} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" vertical={false} />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#71717a' }} axisLine={false} tickLine={false} />
                      <YAxis
                        domain={['auto', 'auto']}
                        tickFormatter={(v) => formatPace(Number(v))}
                        tick={{ fontSize: 11, fill: '#71717a' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#13161A',
                          border: '1px solid #27272a',
                          borderRadius: '10px',
                          fontSize: '12px',
                          color: '#fff',
                        }}
                        formatter={(value: unknown) => [`${formatPace(Number(value))} /km`, 'Avg Pace']}
                      />
                      <Line
                        type="monotone"
                        dataKey="paceSec"
                        stroke="#0ea5e9"
                        strokeWidth={2.5}
                        dot={{ r: 3.5, fill: '#0ea5e9' }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Weekly Mileage (10 Weeks)</CardTitle>
                <CardDescription>Weekly training load consistency</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={weeklyData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#71717a' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#71717a' }} axisLine={false} tickLine={false} unit=" km" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#13161A',
                          border: '1px solid #27272a',
                          borderRadius: '10px',
                          fontSize: '12px',
                          color: '#fff',
                        }}
                        formatter={(value: unknown) => [`${value} km`, 'Weekly Volume']}
                      />
                      <Bar dataKey="distanceKm" fill="#B8FF00" radius={[6, 6, 0, 0]} maxBarSize={36} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Monthly Volume + Distance Distribution */}
          <div className="grid lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Monthly Mileage (6 Months)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#71717a' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#71717a' }} axisLine={false} tickLine={false} unit=" km" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#13161A',
                          border: '1px solid #27272a',
                          borderRadius: '10px',
                          fontSize: '12px',
                          color: '#fff',
                        }}
                        formatter={(value: unknown) => [`${value} km`, 'Monthly Volume']}
                      />
                      <Bar dataKey="distanceKm" fill="#f97316" radius={[6, 6, 0, 0]} maxBarSize={40} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Distance Distribution</CardTitle>
                <CardDescription>Session count grouped by run length</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={distribution} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" vertical={false} />
                      <XAxis dataKey="range" tick={{ fontSize: 11, fill: '#71717a' }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#71717a' }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#13161A',
                          border: '1px solid #27272a',
                          borderRadius: '10px',
                          fontSize: '12px',
                          color: '#fff',
                        }}
                        formatter={(value: unknown) => [`${value} sessions`, 'Count']}
                      />
                      <Bar dataKey="count" fill="#0ea5e9" radius={[6, 6, 0, 0]} maxBarSize={44} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Personal Bests + Automated Insights */}
          <div className="grid lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle>Personal Bests</CardTitle>
                <CardDescription>Fastest recorded efforts from your activity history</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {[
                  { label: 'Best 5K Effort', val: pbs.pb5k ? `${formatDuration(pbs.pb5k.estimatedTimeSec)} (${formatPace(pbs.pb5k.paceSecPerKm)} /km)` : 'Run 5+ km to unlock' },
                  { label: 'Best 10K Effort', val: pbs.pb10k ? `${formatDuration(pbs.pb10k.estimatedTimeSec)} (${formatPace(pbs.pb10k.paceSecPerKm)} /km)` : 'Run 10+ km to unlock' },
                  { label: 'Best Half Marathon', val: pbs.pbHalf ? `${formatDuration(pbs.pbHalf.estimatedTimeSec)}` : 'Run 21.1+ km to unlock' },
                  { label: 'Longest Single Run', val: pbs.longestRun ? `${pbs.longestRun.distanceKm.toFixed(2)} km (${pbs.longestRun.date})` : '—' },
                ].map((pb) => (
                  <div
                    key={pb.label}
                    className="flex items-center justify-between py-2 border-b last:border-b-0 border-zinc-200 dark:border-zinc-800"
                  >
                    <span className="text-zinc-600 dark:text-zinc-400">{pb.label}</span>
                    <span className="font-mono-tabular font-semibold text-zinc-900 dark:text-white">{pb.val}</span>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle>Automated Performance Insights</CardTitle>
                <CardDescription>Generated dynamically from your active timeframe</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3 text-sm text-zinc-700 dark:text-zinc-300">
                  {insights.map((line, idx) => (
                    <li
                      key={idx}
                      className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0F1215] p-3.5 leading-relaxed"
                    >
                      {line}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </AppShell>
  );
}
