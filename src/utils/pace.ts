import { PaceZones } from '../types/running';

export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return getLocalDateString(dt);
}

export function formatPace(secondsPerKm: number): string {
  if (!Number.isFinite(secondsPerKm) || secondsPerKm <= 0) return '--:--';
  const rounded = Math.round(secondsPerKm);
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDuration(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return '00:00';
  const rounded = Math.round(totalSeconds);
  const hrs = Math.floor(rounded / 3600);
  const mins = Math.floor((rounded % 3600) / 60);
  const secs = rounded % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function parseDurationInput(hours: number, minutes: number, seconds: number): number {
  const h = Math.max(0, Number(hours) || 0);
  const m = Math.max(0, Number(minutes) || 0);
  const s = Math.max(0, Number(seconds) || 0);
  return Math.round(h * 3600 + m * 60 + s);
}

export function parseTimeStringToSeconds(value: string): number | undefined {
  const clean = value.trim();
  if (!clean) return undefined;
  const parts = clean.split(':').map((p) => Number(p));
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return undefined;
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  return undefined;
}

export function calculateAvgPaceSecondsPerKm(distanceKm: number, durationSeconds: number): number {
  if (distanceKm <= 0 || durationSeconds <= 0) return 0;
  return Math.round(durationSeconds / distanceKm);
}

export function calculateSpeedKmh(distanceKm: number, durationSeconds: number): number {
  if (distanceKm <= 0 || durationSeconds <= 0) return 0;
  return Number(((distanceKm / durationSeconds) * 3600).toFixed(2));
}

/**
 * Peter Riegel race time prediction formula:
 * T2 = T1 * (D2 / D1) ^ 1.06
 */
export function predictRaceTimeSeconds(
  referenceDistanceKm: number,
  referenceDurationSeconds: number,
  targetDistanceKm: number
): number {
  if (referenceDistanceKm <= 0 || referenceDurationSeconds <= 0 || targetDistanceKm <= 0) {
    return 0;
  }
  return Math.round(referenceDurationSeconds * Math.pow(targetDistanceKm / referenceDistanceKm, 1.06));
}

/**
 * Derive realistic 5-zone training paces anchored to an athlete's threshold/5K effort.
 * If the user supplies a reference distance & time, we first normalize to an estimated 10K / Threshold pace.
 */
export function calculatePaceZones(distanceKm: number, durationSeconds: number): PaceZones {
  const rawPace = calculateAvgPaceSecondsPerKm(distanceKm, durationSeconds);
  // Estimate 10K race pace via Riegel as the anchor for Threshold / Tempo calculations
  const pred10k = predictRaceTimeSeconds(distanceKm, durationSeconds, 10);
  const tenKPace = pred10k > 0 ? pred10k / 10 : rawPace || 360;

  // Threshold (Tempo) is roughly 10K pace + 8-12 sec/km for recreational-to-advanced runners
  const tempoMin = Math.round(tenKPace + 6);
  const tempoMax = Math.round(tenKPace + 18);

  // Interval (VO2max / 3K-5K pace)
  const pred5k = predictRaceTimeSeconds(distanceKm, durationSeconds, 5);
  const fiveKPace = pred5k > 0 ? pred5k / 5 : tenKPace - 15;
  const intervalMin = Math.round(Math.max(150, fiveKPace - 10));
  const intervalMax = Math.round(fiveKPace + 2);

  // Aerobic / Marathon steady
  const aerobicMin = Math.round(tenKPace + 25);
  const aerobicMax = Math.round(tenKPace + 45);

  // Easy conversational pace
  const easyMin = Math.round(tenKPace + 50);
  const easyMax = Math.round(tenKPace + 75);

  // Recovery jog
  const recoveryMin = Math.round(tenKPace + 80);
  const recoveryMax = Math.round(tenKPace + 110);

  return {
    recovery: {
      minSecPerKm: recoveryMin,
      maxSecPerKm: recoveryMax,
      label: 'Recovery Pace',
      description: 'Very light, relaxed effort to promote blood flow and active recovery.',
    },
    easy: {
      minSecPerKm: easyMin,
      maxSecPerKm: easyMax,
      label: 'Easy Pace',
      description: 'Conversational aerobic base building; you can speak in full sentences.',
    },
    aerobic: {
      minSecPerKm: aerobicMin,
      maxSecPerKm: aerobicMax,
      label: 'Aerobic Pace',
      description: 'Steady endurance rhythm used for steady runs and marathon-specific blocks.',
    },
    tempo: {
      minSecPerKm: tempoMin,
      maxSecPerKm: tempoMax,
      label: 'Tempo Pace',
      description: 'Comfortably hard sustained effort near lactate threshold.',
    },
    interval: {
      minSecPerKm: intervalMin,
      maxSecPerKm: intervalMax,
      label: 'Interval Pace',
      description: 'High-aerobic VO2max repeats with structured jogging or standing recovery.',
    },
  };
}
