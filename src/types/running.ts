export type ExperienceLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type PrimaryGoal =
  | 'Build Running Habit'
  | 'Improve Stamina'
  | 'Faster 5K'
  | 'Complete 10K'
  | 'Half Marathon'
  | 'Full Marathon';

export type WorkoutType =
  | 'Easy Run'
  | 'Long Run'
  | 'Tempo Run'
  | 'Interval Training'
  | 'Recovery Run'
  | 'Rest Day'
  | 'Fartlek'
  | 'Race Simulation';

export type IntensityLevel = 'Low' | 'Moderate' | 'Threshold' | 'High' | 'Rest';

export type WeatherCondition = 'Clear' | 'Cool' | 'Warm' | 'Humid' | 'Rainy' | 'Windy';

export type RunFeeling = 'Strong' | 'Steady' | 'Tired' | 'Heavy Legs' | 'Energized';

export type DayOfWeek = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

export interface RunnerProfile {
  name: string;
  age: number;
  gender?: string;
  weightKg?: number;
  heightCm?: number;
  experience: ExperienceLevel;
  weeklyFrequency: number; // 2..7 days
  currentWeeklyKm: number;
  pb5kSeconds?: number;
  pb10kSeconds?: number;
  primaryGoal: PrimaryGoal;
  targetTimeframeWeeks: number; // e.g., 4, 8, 12, 16
  targetRaceDate?: string; // ISO YYYY-MM-DD
  availableDays: DayOfWeek[];
  trainingPreference?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TrainingSession {
  id: string;
  weekNumber: number;
  dayOfWeek: DayOfWeek;
  date: string; // YYYY-MM-DD
  title: string;
  workoutType: WorkoutType;
  targetDistanceKm: number;
  estimatedDurationMin: number;
  targetPaceRange: string; // e.g. "05:35–05:55 /km" or "Rest"
  intensity: IntensityLevel;
  description: string;
  purpose: string;
  warmup: string;
  cooldown: string;
  completed: boolean;
  completedAt?: string;
  linkedRunId?: string;
}

export interface TrainingPlan {
  id: string;
  name: string;
  goal: PrimaryGoal;
  level: ExperienceLevel;
  totalWeeks: number;
  weeklyTargetKm: number;
  startDate: string;
  targetDate?: string;
  createdAt: string;
  sessions: TrainingSession[];
}

export interface RunActivity {
  id: string;
  date: string; // YYYY-MM-DD
  distanceKm: number;
  durationSeconds: number;
  avgPaceSecondsPerKm: number;
  workoutType: WorkoutType;
  intensity: IntensityLevel;
  weather?: WeatherCondition;
  feeling: RunFeeling;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface RecoveryLog {
  id: string;
  date: string; // YYYY-MM-DD
  sleepHours: number;
  fatigueLevel: number; // 1 (fresh) - 5 (exhausted)
  muscleSoreness: number; // 1 (none) - 5 (severe)
  mood: 'Great' | 'Good' | 'Neutral' | 'Low' | 'Stressed';
  isRestDay: boolean;
  notes: string;
  recommendation: string;
  createdAt: string;
}

export interface CoachMessage {
  id: string;
  role: 'user' | 'coach';
  content: string;
  timestamp: string;
  source?: 'gemini' | 'rule-based';
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  category: 'Streak' | 'Distance' | 'Consistency' | 'Milestone' | 'Challenge';
  xp: number;
  targetValue: number;
  currentValue: number;
  unit: string;
  unlocked: boolean;
  unlockedAt?: string;
}

export interface PaceZones {
  recovery: { minSecPerKm: number; maxSecPerKm: number; label: string; description: string };
  easy: { minSecPerKm: number; maxSecPerKm: number; label: string; description: string };
  aerobic: { minSecPerKm: number; maxSecPerKm: number; label: string; description: string };
  tempo: { minSecPerKm: number; maxSecPerKm: number; label: string; description: string };
  interval: { minSecPerKm: number; maxSecPerKm: number; label: string; description: string };
}

export interface AppSettings {
  theme: 'dark' | 'light';
  distanceUnit: 'km';
  language: 'en' | 'id';
  weeklyTargetOverrideKm?: number;
  supabaseSyncEnabled: boolean;
}
