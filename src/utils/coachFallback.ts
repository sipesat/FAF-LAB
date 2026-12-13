import { RecoveryLog, RunActivity, RunnerProfile, TrainingPlan } from '../types/running';
import { computeDashboardStats } from './analytics';
import { calculatePaceZones, formatPace } from './pace';

const INJURY_OR_SYMPTOM_KEYWORDS = [
  'pain',
  'nyeri',
  'sakit',
  'cedera',
  'injury',
  'chest',
  'dada',
  'dizzy',
  'pusing',
  'faint',
  'pingsan',
  'swelling',
  'bengkak',
  'sharp',
  'menusuk',
  'shin splint',
  'achilles',
  'knee',
  'lutut',
  'ankle',
  'sesak',
  'shortness of breath',
];

export function hasConcerningMedicalSymptom(message: string): boolean {
  const lower = message.toLowerCase();
  return INJURY_OR_SYMPTOM_KEYWORDS.some((kw) => lower.includes(kw));
}

export function generateRuleBasedCoachReply(params: {
  message: string;
  profile: RunnerProfile | null;
  runs: RunActivity[];
  plan: TrainingPlan | null;
  recoveryLogs: RecoveryLog[];
}): string {
  const { message, profile, runs, plan, recoveryLogs } = params;
  const lower = message.toLowerCase();

  if (hasConcerningMedicalSymptom(message)) {
    return [
      'Important Safety Notice: I am a digital running coach and cannot diagnose injuries, pain, or medical conditions.',
      '',
      'Because you mentioned physical pain or concerning symptoms:',
      '1. Pause your running session or upcoming hard workouts immediately.',
      '2. Do not try to "run through" sharp, persistent, or worsening discomfort, chest tightness, or dizziness.',
      '3. Consult a qualified physician, sports medicine doctor, or physical therapist for a proper clinical evaluation before resuming training.',
      '',
      'Once cleared by a medical professional, we can rebuild your mileage gradually starting with short, low-impact easy efforts.',
    ].join('\n');
  }

  const stats = computeDashboardStats(runs, plan, profile);
  const latestRecovery = recoveryLogs[0];
  const zones = calculatePaceZones(
    profile?.pb5kSeconds ? 5 : stats.latestRun?.distanceKm || 5,
    profile?.pb5kSeconds || stats.latestRun?.durationSeconds || 1800
  );

  // Daily workout recommendation
  if (lower.includes('today') || lower.includes('hari ini') || lower.includes('workout') || lower.includes('latihan')) {
    if (latestRecovery && (latestRecovery.fatigueLevel >= 4 || latestRecovery.muscleSoreness >= 4)) {
      return [
        `Based on your latest recovery log (fatigue ${latestRecovery.fatigueLevel}/5, soreness ${latestRecovery.muscleSoreness}/5, ${latestRecovery.sleepHours}h sleep), today should be a Rest Day or a very gentle 20-minute Recovery Run at ${formatPace(zones.recovery.minSecPerKm)}–${formatPace(zones.recovery.maxSecPerKm)} /km.`,
        '',
        'Purpose: Protect adaptation and prevent cumulative overload before your next key session.',
      ].join('\n');
    }
    if (stats.nextSession) {
      const s = stats.nextSession;
      return [
        `Next Recommended Session: ${s.title} (${s.date})`,
        `• Workout Type: ${s.workoutType} (${s.intensity} intensity)`,
        `• Target Distance: ${s.targetDistanceKm} km (~${s.estimatedDurationMin} min)`,
        `• Target Pace: ${s.targetPaceRange}`,
        `• Why it matters: ${s.purpose}`,
        `• Warm-up: ${s.warmup}`,
        `• Cool-down: ${s.cooldown}`,
      ].join('\n');
    }
    return [
      `Recommended Session: 30-minute Easy Aerobic Run (${formatPace(zones.easy.minSecPerKm)}–${formatPace(zones.easy.maxSecPerKm)} /km).`,
      'Keep breathing comfortable enough to speak full sentences, warm up for 5 minutes with dynamic leg swings, and finish with light calf mobility.',
    ].join('\n');
  }

  // Pace explanation
  if (lower.includes('pace') || lower.includes('zona') || lower.includes('zone') || lower.includes('kecepatan')) {
    return [
      'Your Recommended Training Pace Zones:',
      `• Recovery Pace: ${formatPace(zones.recovery.minSecPerKm)}–${formatPace(zones.recovery.maxSecPerKm)} /km — flush soreness, lowest cardiac stress`,
      `• Easy Pace: ${formatPace(zones.easy.minSecPerKm)}–${formatPace(zones.easy.maxSecPerKm)} /km — 75–80% of your weekly volume should live here`,
      `• Aerobic Pace: ${formatPace(zones.aerobic.minSecPerKm)}–${formatPace(zones.aerobic.maxSecPerKm)} /km — steady long-run rhythm`,
      `• Tempo Pace: ${formatPace(zones.tempo.minSecPerKm)}–${formatPace(zones.tempo.maxSecPerKm)} /km — "comfortably hard" lactate threshold work`,
      `• Interval Pace: ${formatPace(zones.interval.minSecPerKm)}–${formatPace(zones.interval.maxSecPerKm)} /km — VO2max repeats`,
      '',
      'Note: Pace zones are training estimates derived from your baseline, not laboratory VO2/lactate measurements.',
    ].join('\n');
  }

  // Recovery & rest
  if (lower.includes('recovery') || lower.includes('rest') || lower.includes('tidur') || lower.includes('lelah') || lower.includes('sore')) {
    return [
      'Recovery Strategy:',
      '1. Sleep 7.5–9 hours after hard Tempo or Long Run days — tissue repair peaks during deep sleep.',
      '2. Follow hard days with either a Rest Day or a Recovery Run slower than ' + formatPace(zones.recovery.minSecPerKm) + ' /km.',
      '3. Rehydrate with electrolytes and include 20–30g protein within 45 minutes post-run.',
      latestRecovery
        ? `Your last check-in logged ${latestRecovery.sleepHours}h sleep and ${latestRecovery.fatigueLevel}/5 fatigue.`
        : 'Log a quick check-in on the Recovery page so I can adjust daily intensity automatically.',
    ].join('\n');
  }

  // Performance evaluation
  if (lower.includes('evaluat') || lower.includes('evaluasi') || lower.includes('progress') || lower.includes('performa')) {
    if (runs.length === 0) {
      return 'You have not logged any completed runs yet. Once you record 2–3 runs in the Running Log, I can evaluate your pace trend, weekly mileage consistency, and intensity balance.';
    }
    return [
      `Performance Summary (${profile?.name || 'Runner'}):`,
      `• Weekly Volume: ${stats.weeklyDistanceKm} km / ${stats.weeklyTargetKm} km target (${stats.weeklyProgressPct}%)`,
      `• Monthly Volume: ${stats.monthlyDistanceKm} km across ${stats.totalRuns} total logged runs`,
      `• Overall Average Pace: ${formatPace(stats.avgPaceSecondsPerKm)} /km`,
      `• Current Streak: ${stats.streakDays} day(s)`,
      '',
      stats.weeklyProgressPct >= 80
        ? 'Strong consistency this week! Keep your next easy run relaxed so you absorb the training load cleanly.'
        : 'Focus on short, consistent aerobic runs this week rather than cramming distance into a single day.',
    ].join('\n');
  }

  // Motivation / default coaching response
  return [
    `Hey ${profile?.name || 'Runner'} — consistency beats intensity every single month.`,
    runs.length > 0
      ? `You've logged ${stats.totalDistanceKm} km across ${stats.totalRuns} sessions with an average pace of ${formatPace(stats.avgPaceSecondsPerKm)} /km.`
      : 'Start by completing your Personal Running Assessment or logging your first easy 3–5 km run.',
    stats.nextSession
      ? `Up next on your calendar: ${stats.nextSession.title} (${stats.nextSession.targetDistanceKm} km at ${stats.nextSession.targetPaceRange}).`
      : 'Ask me about today’s workout, your pace zones, performance evaluation, or recovery timing.',
  ].join('\n\n');
}
