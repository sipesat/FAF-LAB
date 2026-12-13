import {
  DayOfWeek,
  ExperienceLevel,
  IntensityLevel,
  PrimaryGoal,
  RunnerProfile,
  TrainingPlan,
  TrainingSession,
  WorkoutType,
} from '../types/running';
import { addDays, calculatePaceZones, formatPace, getLocalDateString } from './pace';

const DAYS_ORDER: DayOfWeek[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function getStartOfCurrentWeekMonday(): string {
  const now = new Date();
  const day = now.getDay(); // 0 Sun, 1 Mon ...
  const diffToMon = day === 0 ? -6 : 1 - day;
  const mon = new Date(now);
  mon.setDate(now.getDate() + diffToMon);
  return getLocalDateString(mon);
}

function estimateBaselineAnchor(profile: RunnerProfile): { distKm: number; durSec: number } {
  if (profile.pb5kSeconds && profile.pb5kSeconds > 600) {
    return { distKm: 5, durSec: profile.pb5kSeconds };
  }
  if (profile.pb10kSeconds && profile.pb10kSeconds > 1200) {
    return { distKm: 10, durSec: profile.pb10kSeconds };
  }
  const base5kByLevel: Record<ExperienceLevel, number> = {
    Beginner: 33 * 60,
    Intermediate: 26 * 60,
    Advanced: 21 * 60,
  };
  return { distKm: 5, durSec: base5kByLevel[profile.experience] };
}

function getTargetPeakWeeklyKm(goal: PrimaryGoal, level: ExperienceLevel, currentKm: number): number {
  const goalMinimums: Record<PrimaryGoal, Record<ExperienceLevel, number>> = {
    'Build Running Habit': { Beginner: 18, Intermediate: 28, Advanced: 38 },
    'Improve Stamina': { Beginner: 22, Intermediate: 34, Advanced: 48 },
    'Faster 5K': { Beginner: 24, Intermediate: 38, Advanced: 52 },
    'Complete 10K': { Beginner: 26, Intermediate: 40, Advanced: 55 },
    'Half Marathon': { Beginner: 34, Intermediate: 50, Advanced: 68 },
    'Full Marathon': { Beginner: 48, Intermediate: 68, Advanced: 90 },
  };
  const floor = goalMinimums[goal][level];
  // Never scale aggressively beyond realistic progressive capacity
  const safeCeiling = Math.max(floor, Math.round(currentKm * 1.65));
  return Math.min(safeCeiling, level === 'Beginner' ? Math.max(floor, currentKm + 18) : safeCeiling);
}

interface WorkoutBlueprint {
  type: WorkoutType;
  title: string;
  share: number;
  intensity: IntensityLevel;
  purpose: string;
  description: (km: number, pace: string) => string;
  warmup: string;
  cooldown: string;
}

const WORKOUT_LIBRARY: Record<WorkoutType, WorkoutBlueprint> = {
  'Easy Run': {
    type: 'Easy Run',
    title: 'Aerobic Base Easy Run',
    share: 0.2,
    intensity: 'Low',
    purpose: 'Develop capillary density and mitochondrial efficiency without accumulating excessive fatigue.',
    description: (km, pace) =>
      `Run ${km.toFixed(1)} km at a relaxed conversational effort (${pace}). Keep cadence smooth and breathing controlled.`,
    warmup: '5 min brisk walking + ankle circles, leg swings, and gentle hip openers.',
    cooldown: '5 min easy walking + light calf, quad, and hamstring stretches.',
  },
  'Long Run': {
    type: 'Long Run',
    title: 'Weekend Endurance Long Run',
    share: 0.34,
    intensity: 'Moderate',
    purpose: 'Build musculoskeletal durability, fat oxidation, and mental stamina for sustained time on feet.',
    description: (km, pace) =>
      `Complete ${km.toFixed(1)} km steady endurance run (${pace}). Start 10–15 sec/km slower for the first 2 km before settling into rhythm.`,
    warmup: '5–8 min dynamic mobility drills (walking lunges, calf raises, easy skips).',
    cooldown: '8 min slow walk + hydration, electrolytes, and gentle full-leg mobility.',
  },
  'Tempo Run': {
    type: 'Tempo Run',
    title: 'Lactate Threshold Tempo',
    share: 0.18,
    intensity: 'Threshold',
    purpose: 'Raise lactate clearance threshold so you can hold faster paces comfortably for longer.',
    description: (km, pace) =>
      `${km.toFixed(1)} km total volume including a sustained threshold block at ${pace}. Effort should feel "comfortably hard" (RPE 7/10).`,
    warmup: '1.5 km very easy jog + 4 × 15s relaxed strides with full walk-back recovery.',
    cooldown: '1.5 km relaxed cooldown jog + hip flexor and Achilles mobility.',
  },
  'Interval Training': {
    type: 'Interval Training',
    title: 'VO2max Track / Road Repeats',
    share: 0.16,
    intensity: 'High',
    purpose: 'Improve maximal oxygen uptake (VO2max), neuromuscular power, and running economy.',
    description: (km, pace) =>
      `${km.toFixed(1)} km total session. Perform 5–6 × 800m repeats (or 4 min efforts) at ${pace} with 90s easy jog recovery between reps.`,
    warmup: '2 km easy jog + dynamic A-skips, high knees, and 4 × 60m progressive accelerations.',
    cooldown: '1.5 km easy jog + deep breathing and foam rolling.',
  },
  Fartlek: {
    type: 'Fartlek',
    title: 'Unstructured Speed Play Fartlek',
    share: 0.17,
    intensity: 'Moderate',
    purpose: 'Practice gear changes and teach the body to recover while still moving at aerobic pace.',
    description: (km, pace) =>
      `${km.toFixed(1)} km total with alternating 2 min surges near ${pace} and 2 min relaxed float recoveries.`,
    warmup: '10 min easy progressive jog from recovery pace into easy rhythm.',
    cooldown: '5–8 min easy jog + gentle calf and glute stretching.',
  },
  'Recovery Run': {
    type: 'Recovery Run',
    title: 'Active Shakeout Recovery',
    share: 0.13,
    intensity: 'Low',
    purpose: 'Promote circulation and clear residual soreness following harder quality or long sessions.',
    description: (km, pace) =>
      `Very gentle ${km.toFixed(1)} km shakeout at ${pace}. Keep heart rate low and finish feeling fresher than when you started.`,
    warmup: '3–5 min brisk walk and light ankle/hip mobilization.',
    cooldown: '5 min walk + light foam rolling or mobility flow.',
  },
  'Race Simulation': {
    type: 'Race Simulation',
    title: 'Goal Pace Dress Rehearsal',
    share: 0.24,
    intensity: 'Threshold',
    purpose: 'Rehearse race-day pacing discipline, fueling strategy, and gear comfort under controlled stress.',
    description: (km, pace) =>
      `${km.toFixed(1)} km structured run finishing the final 40% locked onto target race rhythm (${pace}). Practice race-day hydration.`,
    warmup: '1.5 km easy jog + dynamic mobility + 3 short strides.',
    cooldown: '1.5 km relaxed walk/jog + immediate carb & electrolyte replenishment.',
  },
  'Rest Day': {
    type: 'Rest Day',
    title: 'Full Rest & Tissue Repair',
    share: 0,
    intensity: 'Rest',
    purpose: 'Allow muscular micro-tears, glycogen stores, and nervous system readiness to rebound stronger.',
    description: () =>
      'No structured running today. Prioritize 7.5–9 hours of sleep, hydration, and optional gentle walking or mobility.',
    warmup: 'Optional 10 min morning joint mobility.',
    cooldown: 'Evening stretch or light breathwork before sleep.',
  },
};

export function generatePersonalizedPlan(profile: RunnerProfile): TrainingPlan {
  const startDate = getStartOfCurrentWeekMonday();
  const totalWeeks = Math.max(4, Math.min(16, profile.targetTimeframeWeeks || 8));
  const anchor = estimateBaselineAnchor(profile);
  const zones = calculatePaceZones(anchor.distKm, anchor.durSec);

  const available = profile.availableDays.length >= 2
    ? DAYS_ORDER.filter((d) => profile.availableDays.includes(d))
    : (['Tue', 'Thu', 'Sat', 'Sun'] as DayOfWeek[]).slice(0, Math.max(3, profile.weeklyFrequency));

  // Ensure running days match requested weekly frequency up to available slots
  const runDaysCount = Math.min(available.length, Math.max(2, profile.weeklyFrequency));
  const selectedRunDays = available.slice(0, runDaysCount);

  const startingWeeklyKm = Math.max(
    profile.experience === 'Beginner' ? 10 : profile.experience === 'Intermediate' ? 20 : 30,
    profile.currentWeeklyKm || (profile.experience === 'Beginner' ? 12 : 24)
  );
  const peakWeeklyKm = getTargetPeakWeeklyKm(profile.primaryGoal, profile.experience, startingWeeklyKm);

  const formatRange = (z: { minSecPerKm: number; maxSecPerKm: number }) =>
    `${formatPace(z.minSecPerKm)}–${formatPace(z.maxSecPerKm)} /km`;

  const paceForType = (type: WorkoutType): string => {
    switch (type) {
      case 'Recovery Run':
        return formatRange(zones.recovery);
      case 'Easy Run':
        return formatRange(zones.easy);
      case 'Long Run':
        return formatRange(zones.aerobic);
      case 'Tempo Run':
      case 'Race Simulation':
        return formatRange(zones.tempo);
      case 'Interval Training':
        return formatRange(zones.interval);
      case 'Fartlek':
        return `${formatPace(zones.tempo.minSecPerKm)}–${formatPace(zones.easy.maxSecPerKm)} /km`;
      default:
        return 'Rest';
    }
  };

  // Assign workout types across the chosen running days each week
  const buildWeekTypes = (weekIdx: number, isRecoveryWeek: boolean, isTaperWeek: boolean): WorkoutType[] => {
    const count = selectedRunDays.length;
    if (count === 2) {
      return isRecoveryWeek ? ['Easy Run', 'Long Run'] : ['Fartlek', 'Long Run'];
    }
    if (count === 3) {
      if (isTaperWeek) return ['Easy Run', 'Tempo Run', 'Easy Run'];
      if (isRecoveryWeek) return ['Easy Run', 'Recovery Run', 'Long Run'];
      return weekIdx % 2 === 0
        ? ['Easy Run', 'Tempo Run', 'Long Run']
        : ['Easy Run', 'Interval Training', 'Long Run'];
    }
    if (count === 4) {
      if (isTaperWeek) return ['Easy Run', 'Tempo Run', 'Recovery Run', 'Easy Run'];
      if (isRecoveryWeek) return ['Easy Run', 'Fartlek', 'Recovery Run', 'Long Run'];
      return weekIdx === totalWeeks - 2
        ? ['Easy Run', 'Interval Training', 'Recovery Run', 'Race Simulation']
        : weekIdx % 2 === 0
          ? ['Easy Run', 'Tempo Run', 'Recovery Run', 'Long Run']
          : ['Easy Run', 'Interval Training', 'Fartlek', 'Long Run'];
    }
    if (count === 5) {
      if (isTaperWeek) return ['Easy Run', 'Tempo Run', 'Recovery Run', 'Easy Run', 'Recovery Run'];
      if (isRecoveryWeek) return ['Easy Run', 'Fartlek', 'Recovery Run', 'Easy Run', 'Long Run'];
      return ['Easy Run', 'Interval Training', 'Recovery Run', 'Tempo Run', 'Long Run'];
    }
    // 6-7 days
    const base6: WorkoutType[] = isRecoveryWeek
      ? ['Easy Run', 'Fartlek', 'Recovery Run', 'Easy Run', 'Recovery Run', 'Long Run']
      : ['Easy Run', 'Interval Training', 'Recovery Run', 'Tempo Run', 'Easy Run', 'Long Run'];
    if (count === 7) base6.push('Recovery Run');
    return base6;
  };

  const sessions: TrainingSession[] = [];
  let prevWeekVolume = startingWeeklyKm;

  for (let w = 0; w < totalWeeks; w++) {
    const weekNumber = w + 1;
    const isTaperWeek = totalWeeks >= 6 && w === totalWeeks - 1;
    const isRecoveryWeek = !isTaperWeek && weekNumber % 4 === 0;

    // Progressive linear ramp capped at ~10% per build week, 22% deload on recovery weeks, 35% taper
    let targetWeekKm: number;
    if (w === 0) {
      targetWeekKm = startingWeeklyKm;
    } else if (isTaperWeek) {
      targetWeekKm = Math.round(peakWeeklyKm * 0.65);
    } else if (isRecoveryWeek) {
      targetWeekKm = Math.round(prevWeekVolume * 0.78);
    } else {
      const progressRatio = w / Math.max(1, totalWeeks - 2);
      const rawLinear = startingWeeklyKm + (peakWeeklyKm - startingWeeklyKm) * progressRatio;
      const maxSafeIncrease = prevWeekVolume * 1.1;
      targetWeekKm = Math.round(Math.min(rawLinear, maxSafeIncrease));
      prevWeekVolume = targetWeekKm;
    }

    const weekWorkouts = buildWeekTypes(w, isRecoveryWeek, isTaperWeek);
    const totalShare = weekWorkouts.reduce((acc, t) => acc + WORKOUT_LIBRARY[t].share, 0) || 1;

    let workoutCursor = 0;
    for (let d = 0; d < DAYS_ORDER.length; d++) {
      const day = DAYS_ORDER[d];
      const sessionDate = addDays(startDate, w * 7 + d);
      const isRunDay = selectedRunDays.includes(day) && workoutCursor < weekWorkouts.length;
      const workoutType: WorkoutType = isRunDay ? weekWorkouts[workoutCursor++] : 'Rest Day';
      const blueprint = WORKOUT_LIBRARY[workoutType];

      const distKm =
        workoutType === 'Rest Day'
          ? 0
          : Math.max(2.5, Number(((targetWeekKm * blueprint.share) / totalShare).toFixed(1)));

      const paceStr = paceForType(workoutType);
      const avgSecPerKm =
        workoutType === 'Rest Day'
          ? 0
          : workoutType === 'Interval Training'
            ? zones.interval.maxSecPerKm + 25
            : workoutType === 'Tempo Run'
              ? zones.tempo.maxSecPerKm + 15
              : workoutType === 'Long Run'
                ? zones.aerobic.maxSecPerKm
                : zones.easy.minSecPerKm + 10;

      const estimatedDurationMin =
        workoutType === 'Rest Day' ? 0 : Math.max(18, Math.round((distKm * avgSecPerKm) / 60));

      const phaseTag = isTaperWeek
        ? 'Taper'
        : isRecoveryWeek
          ? 'Recovery'
          : weekNumber <= Math.ceil(totalWeeks * 0.4)
            ? 'Base'
            : 'Build';

      sessions.push({
        id: `w${weekNumber}-${day.toLowerCase()}`,
        weekNumber,
        dayOfWeek: day,
        date: sessionDate,
        title: workoutType === 'Rest Day' ? blueprint.title : `${blueprint.title} (${phaseTag})`,
        workoutType,
        targetDistanceKm: distKm,
        estimatedDurationMin,
        targetPaceRange: paceStr,
        intensity: blueprint.intensity,
        description: blueprint.description(distKm, paceStr),
        purpose: blueprint.purpose,
        warmup: blueprint.warmup,
        cooldown: blueprint.cooldown,
        completed: false,
      });
    }
  }

  return {
    id: `plan-${Date.now()}`,
    name: `${profile.primaryGoal} — ${totalWeeks}-Week Block`,
    goal: profile.primaryGoal,
    level: profile.experience,
    totalWeeks,
    weeklyTargetKm: startingWeeklyKm,
    startDate,
    targetDate: profile.targetRaceDate,
    createdAt: new Date().toISOString(),
    sessions,
  };
}
