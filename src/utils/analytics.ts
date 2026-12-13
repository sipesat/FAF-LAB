import {
  Achievement,
  RecoveryLog,
  RunActivity,
  RunnerProfile,
  TrainingPlan,
  TrainingSession,
} from '../types/running';
import { addDays, formatDuration, formatPace, getLocalDateString } from './pace';

export type TimeframeFilter = '7d' | '30d' | '3m' | '6m' | '1y';

export function getTimeframeDays(filter: TimeframeFilter): number {
  switch (filter) {
    case '7d':
      return 7;
    case '30d':
      return 30;
    case '3m':
      return 90;
    case '6m':
      return 180;
    case '1y':
      return 365;
  }
}

export function getStartOfWeekDateStr(date: Date = new Date()): string {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return getLocalDateString(d);
}

export function getStartOfMonthDateStr(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-01`;
}

export function computeDashboardStats(
  runs: RunActivity[],
  plan: TrainingPlan | null,
  profile: RunnerProfile | null,
  weeklyTargetOverrideKm?: number
) {
  const todayStr = getLocalDateString();
  const weekStart = getStartOfWeekDateStr();
  const monthStart = getStartOfMonthDateStr();

  const sortedRuns = [...runs].sort((a, b) => b.date.localeCompare(a.date));
  const weekRuns = runs.filter((r) => r.date >= weekStart && r.date <= todayStr);
  const monthRuns = runs.filter((r) => r.date >= monthStart && r.date <= todayStr);

  const weeklyDistanceKm = Number(weekRuns.reduce((sum, r) => sum + r.distanceKm, 0).toFixed(2));
  const monthlyDistanceKm = Number(monthRuns.reduce((sum, r) => sum + r.distanceKm, 0).toFixed(2));
  const totalDistanceKm = Number(runs.reduce((sum, r) => sum + r.distanceKm, 0).toFixed(2));
  const totalDurationSeconds = runs.reduce((sum, r) => sum + r.durationSeconds, 0);

  const avgPaceSecondsPerKm =
    totalDistanceKm > 0 ? Math.round(totalDurationSeconds / totalDistanceKm) : 0;

  const weeklyTargetKm =
    weeklyTargetOverrideKm && weeklyTargetOverrideKm > 0
      ? weeklyTargetOverrideKm
      : plan?.weeklyTargetKm || profile?.currentWeeklyKm || 20;

  const weeklyProgressPct = Math.min(100, Math.round((weeklyDistanceKm / Math.max(1, weeklyTargetKm)) * 100));

  // Consecutive running days streak (including today or yesterday as active anchor)
  const uniqueRunDates = Array.from(new Set(runs.map((r) => r.date))).sort((a, b) => b.localeCompare(a));
  let streakDays = 0;
  if (uniqueRunDates.length > 0) {
    const yesterdayStr = addDays(todayStr, -1);
    let cursor = uniqueRunDates[0] === todayStr || uniqueRunDates[0] === yesterdayStr ? uniqueRunDates[0] : '';
    const dateSet = new Set(uniqueRunDates);
    while (cursor && dateSet.has(cursor)) {
      streakDays++;
      cursor = addDays(cursor, -1);
    }
  }

  // Next scheduled non-rest workout from today onward
  const nextSession: TrainingSession | null =
    plan?.sessions
      .filter((s) => !s.completed && s.workoutType !== 'Rest Day' && s.date >= todayStr)
      .sort((a, b) => a.date.localeCompare(b.date))[0] || null;

  const latestRun = sortedRuns[0] || null;

  return {
    weeklyDistanceKm,
    monthlyDistanceKm,
    totalDistanceKm,
    totalDurationSeconds,
    avgPaceSecondsPerKm,
    totalRuns: runs.length,
    streakDays,
    weeklyTargetKm,
    weeklyProgressPct,
    nextSession,
    latestRun,
  };
}

export function buildWeeklyMileageChartData(runs: RunActivity[], weeksBack: number = 8) {
  const currentWeekMon = getStartOfWeekDateStr();
  const buckets: { label: string; weekStart: string; distanceKm: number; sessions: number }[] = [];

  for (let i = weeksBack - 1; i >= 0; i--) {
    const ws = addDays(currentWeekMon, -i * 7);
    const we = addDays(ws, 6);
    const matching = runs.filter((r) => r.date >= ws && r.date <= we);
    const dist = Number(matching.reduce((s, r) => s + r.distanceKm, 0).toFixed(1));
    const dt = new Date(ws + 'T00:00:00');
    const label = dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    buckets.push({ label, weekStart: ws, distanceKm: dist, sessions: matching.length });
  }
  return buckets;
}

export function buildMonthlyMileageChartData(runs: RunActivity[], monthsBack: number = 6) {
  const now = new Date();
  const buckets: { label: string; monthKey: string; distanceKm: number; sessions: number }[] = [];

  for (let i = monthsBack - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const matching = runs.filter((r) => r.date.startsWith(monthKey));
    const dist = Number(matching.reduce((s, r) => s + r.distanceKm, 0).toFixed(1));
    const label = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
    buckets.push({ label, monthKey, distanceKm: dist, sessions: matching.length });
  }
  return buckets;
}

export function filterRunsByTimeframe(runs: RunActivity[], filter: TimeframeFilter): RunActivity[] {
  const cutoff = addDays(getLocalDateString(), -getTimeframeDays(filter));
  return runs.filter((r) => r.date >= cutoff).sort((a, b) => a.date.localeCompare(b.date));
}

export function computePersonalBests(runs: RunActivity[]) {
  const fastestAtLeast = (minKm: number) => {
    const eligible = runs.filter((r) => r.distanceKm >= minKm && r.avgPaceSecondsPerKm > 0);
    if (eligible.length === 0) return null;
    const bestPaceRun = [...eligible].sort((a, b) => a.avgPaceSecondsPerKm - b.avgPaceSecondsPerKm)[0];
    return {
      estimatedTimeSec: Math.round(bestPaceRun.avgPaceSecondsPerKm * minKm),
      paceSecPerKm: bestPaceRun.avgPaceSecondsPerKm,
      date: bestPaceRun.date,
    };
  };

  const longestRun =
    runs.length > 0 ? [...runs].sort((a, b) => b.distanceKm - a.distanceKm)[0] : null;

  return {
    pb5k: fastestAtLeast(5),
    pb10k: fastestAtLeast(10),
    pbHalf: fastestAtLeast(21.1),
    longestRun,
  };
}

export function computeDistanceDistribution(runs: RunActivity[]) {
  const buckets = [
    { range: '< 5 km', count: 0 },
    { range: '5–10 km', count: 0 },
    { range: '10–15 km', count: 0 },
    { range: '15+ km', count: 0 },
  ];
  for (const r of runs) {
    if (r.distanceKm < 5) buckets[0].count++;
    else if (r.distanceKm < 10) buckets[1].count++;
    else if (r.distanceKm < 15) buckets[2].count++;
    else buckets[3].count++;
  }
  return buckets;
}

export function generateAutomaticInsights(
  runs: RunActivity[],
  recoveryLogs: RecoveryLog[],
  filter: TimeframeFilter
): string[] {
  const scoped = filterRunsByTimeframe(runs, filter);
  if (scoped.length === 0) {
    return ['Log your first run in this timeframe to unlock data-driven pace and consistency insights.'];
  }

  const insights: string[] = [];
  const totalKm = scoped.reduce((s, r) => s + r.distanceKm, 0);
  const avgDist = totalKm / scoped.length;
  const avgPace = Math.round(scoped.reduce((s, r) => s + r.durationSeconds, 0) / Math.max(0.1, totalKm));

  insights.push(
    `Across ${scoped.length} logged ${scoped.length === 1 ? 'session' : 'sessions'}, you averaged ${avgDist.toFixed(1)} km per run at ${formatPace(avgPace)} /km (${formatDuration(scoped.reduce((s, r) => s + r.durationSeconds, 0))} total running time).`
  );

  if (scoped.length >= 4) {
    const mid = Math.floor(scoped.length / 2);
    const firstHalf = scoped.slice(0, mid);
    const secondHalf = scoped.slice(mid);
    const pace1 =
      firstHalf.reduce((s, r) => s + r.durationSeconds, 0) /
      Math.max(0.1, firstHalf.reduce((s, r) => s + r.distanceKm, 0));
    const pace2 =
      secondHalf.reduce((s, r) => s + r.durationSeconds, 0) /
      Math.max(0.1, secondHalf.reduce((s, r) => s + r.distanceKm, 0));
    const delta = Math.round(pace1 - pace2);
    if (delta >= 4) {
      insights.push(`Pace trend improved by ${delta} sec/km in the second half of this window compared to the first half.`);
    } else if (delta <= -8) {
      insights.push(`Recent paces are ${Math.abs(delta)} sec/km slower — consider prioritizing aerobic easy miles or a recovery day.`);
    } else {
      insights.push(`Your pace consistency is tightly stabilized within ${Math.abs(delta)} sec/km across this period.`);
    }
  }

  const easyCount = scoped.filter((r) => r.intensity === 'Low' || r.workoutType === 'Easy Run' || r.workoutType === 'Recovery Run').length;
  const easyRatio = Math.round((easyCount / scoped.length) * 100);
  if (scoped.length >= 3 && easyRatio < 55) {
    insights.push(`Only ${easyRatio}% of your logged runs are low-intensity. Aim for ~75–80% easy/aerobic volume to reduce overtraining risk.`);
  } else if (scoped.length >= 3) {
    insights.push(`${easyRatio}% of your runs are controlled low/moderate aerobic efforts — strong polarized balance.`);
  }

  if (recoveryLogs.length > 0) {
    const avgSleep = recoveryLogs.slice(0, 7).reduce((s, l) => s + l.sleepHours, 0) / Math.min(7, recoveryLogs.length);
    if (avgSleep < 7) {
      insights.push(`Recent average sleep is ${avgSleep.toFixed(1)} hrs. Increasing sleep toward 7.5–8.5 hrs supports adaptation after key workouts.`);
    }
  }

  return insights;
}

export function evaluateAchievements(
  runs: RunActivity[],
  plan: TrainingPlan | null,
  streakDays: number
): { achievements: Achievement[]; totalXp: number; level: number; nextLevelXp: number } {
  const totalKm = runs.reduce((s, r) => s + r.distanceKm, 0);
  const completedPlanSessions = plan ? plan.sessions.filter((s) => s.completed && s.workoutType !== 'Rest Day').length : 0;
  const maxSingleRun = runs.reduce((m, r) => Math.max(m, r.distanceKm), 0);
  const fastestPace = runs.length > 0 ? Math.min(...runs.map((r) => r.avgPaceSecondsPerKm)) : 0;

  const monthPrefix = getLocalDateString().slice(0, 7);
  const monthKm = runs.filter((r) => r.date.startsWith(monthPrefix)).reduce((s, r) => s + r.distanceKm, 0);

  // Best consecutive weeks with >= 3 runs
  const weekCounts = new Map<string, number>();
  for (const r of runs) {
    const wk = getStartOfWeekDateStr(new Date(r.date + 'T00:00:00'));
    weekCounts.set(wk, (weekCounts.get(wk) || 0) + 1);
  }
  const consistentWeeks = Array.from(weekCounts.values()).filter((c) => c >= 3).length;

  const defs: Omit<Achievement, 'unlocked' | 'unlockedAt'>[] = [
    {
      id: 'first-stride',
      title: 'First Stride',
      description: 'Log your very first running session.',
      category: 'Milestone',
      xp: 100,
      targetValue: 1,
      currentValue: Math.min(1, runs.length),
      unit: 'run',
    },
    {
      id: 'first-5k',
      title: 'First 5K Finisher',
      description: 'Complete a single run of 5.0 km or more.',
      category: 'Milestone',
      xp: 200,
      targetValue: 5,
      currentValue: Number(Math.min(5, maxSingleRun).toFixed(1)),
      unit: 'km',
    },
    {
      id: 'first-10k',
      title: '10K Breakthrough',
      description: 'Complete a single run of 10.0 km or more.',
      category: 'Milestone',
      xp: 350,
      targetValue: 10,
      currentValue: Number(Math.min(10, maxSingleRun).toFixed(1)),
      unit: 'km',
    },
    {
      id: 'streak-3',
      title: 'Momentum Builder',
      description: 'Maintain a 3-day consecutive running streak.',
      category: 'Streak',
      xp: 150,
      targetValue: 3,
      currentValue: Math.min(3, streakDays),
      unit: 'days',
    },
    {
      id: 'streak-7',
      title: 'Seven-Day Rhythm',
      description: 'Run 7 consecutive days without breaking the chain.',
      category: 'Streak',
      xp: 400,
      targetValue: 7,
      currentValue: Math.min(7, streakDays),
      unit: 'days',
    },
    {
      id: 'distance-50',
      title: '50 KM Club',
      description: 'Accumulate 50 km in total logged distance.',
      category: 'Distance',
      xp: 250,
      targetValue: 50,
      currentValue: Number(Math.min(50, totalKm).toFixed(1)),
      unit: 'km',
    },
    {
      id: 'distance-150',
      title: '150 KM Endurance',
      description: 'Accumulate 150 km in total logged distance.',
      category: 'Distance',
      xp: 500,
      targetValue: 150,
      currentValue: Number(Math.min(150, totalKm).toFixed(1)),
      unit: 'km',
    },
    {
      id: 'weekly-consistency',
      title: 'Weekly Consistency',
      description: 'Log at least 3 runs in 2 separate calendar weeks.',
      category: 'Consistency',
      xp: 300,
      targetValue: 2,
      currentValue: Math.min(2, consistentWeeks),
      unit: 'weeks',
    },
    {
      id: 'plan-executor',
      title: 'Plan Executor',
      description: 'Complete 5 scheduled sessions from your training plan.',
      category: 'Consistency',
      xp: 250,
      targetValue: 5,
      currentValue: Math.min(5, completedPlanSessions),
      unit: 'sessions',
    },
    {
      id: 'monthly-50k',
      title: 'Monthly 50K Challenge',
      description: 'Cover 50 km within the current calendar month.',
      category: 'Challenge',
      xp: 450,
      targetValue: 50,
      currentValue: Number(Math.min(50, monthKm).toFixed(1)),
      unit: 'km',
    },
    {
      id: 'sub-5-pace',
      title: 'Sub-5:00 Pace Club',
      description: 'Average faster than 05:00 /km on a run of at least 3 km.',
      category: 'Milestone',
      xp: 400,
      targetValue: 1,
      currentValue: runs.some((r) => r.distanceKm >= 3 && r.avgPaceSecondsPerKm <= 300) ? 1 : fastestPace > 0 ? 0 : 0,
      unit: 'run',
    },
  ];

  const achievements: Achievement[] = defs.map((d) => ({
    ...d,
    unlocked: d.currentValue >= d.targetValue,
    unlockedAt: d.currentValue >= d.targetValue ? getLocalDateString() : undefined,
  }));

  const sessionXp = runs.length * 40 + Math.round(totalKm * 5) + completedPlanSessions * 30;
  const badgeXp = achievements.filter((a) => a.unlocked).reduce((s, a) => s + a.xp, 0);
  const totalXp = sessionXp + badgeXp;
  const level = Math.floor(totalXp / 500) + 1;
  const nextLevelXp = level * 500;

  return { achievements, totalXp, level, nextLevelXp };
}

export function buildRecoveryRecommendation(
  sleepHours: number,
  fatigueLevel: number,
  muscleSoreness: number,
  isRestDay: boolean
): string {
  if (fatigueLevel >= 4 || muscleSoreness >= 4 || sleepHours < 6) {
    return 'High fatigue or soreness signals detected. Prioritize a full rest day or a brief 15-minute walk with light mobility, hydrate well, and target 8+ hours of sleep tonight. Note: This readiness guidance is informational and not a medical diagnosis.';
  }
  if (fatigueLevel === 3 || muscleSoreness === 3 || sleepHours < 7) {
    return 'Moderate recovery load. Stick to an Easy Run or Recovery shakeout today, keep effort conversational, and avoid high-intensity intervals until legs feel springy. Informational guidance only — not a medical assessment.';
  }
  if (isRestDay) {
    return 'Scheduled rest logged with solid readiness. Gentle stretching, hydration, and balanced nutrition will lock in gains for your next quality workout.';
  }
  return 'Readiness looks solid based on your sleep and soreness check-in. You are cleared to follow your planned session with a proper 10-minute dynamic warm-up.';
}
