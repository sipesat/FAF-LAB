import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  AppSettings,
  CoachMessage,
  RecoveryLog,
  RunActivity,
  RunnerProfile,
  TrainingPlan,
} from '../types/running';
import { generatePersonalizedPlan } from '../utils/trainingGenerator';
import { computeDashboardStats, evaluateAchievements } from '../utils/analytics';
import { isSupabaseConfigured, syncSnapshotToSupabase } from '../lib/supabase';

const STORAGE_KEYS = {
  PROFILE: 'paceup_profile_v1',
  PLAN: 'paceup_plan_v1',
  RUNS: 'paceup_runs_v1',
  RECOVERY: 'paceup_recovery_v1',
  COACH: 'paceup_coach_v1',
  SETTINGS: 'paceup_settings_v1',
} as const;

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  distanceUnit: 'km',
  language: 'en',
  supabaseSyncEnabled: false,
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

interface PaceUpContextValue {
  profile: RunnerProfile | null;
  plan: TrainingPlan | null;
  runs: RunActivity[];
  recoveryLogs: RecoveryLog[];
  coachMessages: CoachMessage[];
  settings: AppSettings;
  saveProfileAndGeneratePlan: (profileData: Omit<RunnerProfile, 'createdAt' | 'updatedAt'>) => TrainingPlan;
  updateProfile: (partial: Partial<RunnerProfile>) => void;
  regeneratePlan: (overrideProfile?: RunnerProfile) => TrainingPlan | null;
  toggleSessionCompleted: (sessionId: string) => void;
  addRun: (run: Omit<RunActivity, 'id' | 'createdAt' | 'updatedAt'>) => RunActivity;
  updateRun: (id: string, patch: Partial<RunActivity>) => void;
  deleteRun: (id: string) => void;
  addRecoveryLog: (log: Omit<RecoveryLog, 'id' | 'createdAt'>) => RecoveryLog;
  deleteRecoveryLog: (id: string) => void;
  addCoachMessage: (msg: Omit<CoachMessage, 'id' | 'timestamp'>) => void;
  clearCoachHistory: () => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  resetAllData: () => void;
  exportAllDataJson: () => string;
  triggerSupabaseSync: () => Promise<{ ok: boolean; error?: string }>;
  stats: ReturnType<typeof computeDashboardStats>;
  gamification: ReturnType<typeof evaluateAchievements>;
}

const PaceUpContext = createContext<PaceUpContextValue | null>(null);

export function PaceUpProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<RunnerProfile | null>(() =>
    safeRead<RunnerProfile | null>(STORAGE_KEYS.PROFILE, null)
  );
  const [plan, setPlan] = useState<TrainingPlan | null>(() =>
    safeRead<TrainingPlan | null>(STORAGE_KEYS.PLAN, null)
  );
  const [runs, setRuns] = useState<RunActivity[]>(() =>
    safeRead<RunActivity[]>(STORAGE_KEYS.RUNS, [])
  );
  const [recoveryLogs, setRecoveryLogs] = useState<RecoveryLog[]>(() =>
    safeRead<RecoveryLog[]>(STORAGE_KEYS.RECOVERY, [])
  );
  const [coachMessages, setCoachMessages] = useState<CoachMessage[]>(() =>
    safeRead<CoachMessage[]>(STORAGE_KEYS.COACH, [])
  );
  const [settings, setSettings] = useState<AppSettings>(() =>
    safeRead<AppSettings>(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS)
  );

  // Sync theme class to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  useEffect(() => {
    safeWrite(STORAGE_KEYS.PROFILE, profile);
  }, [profile]);

  useEffect(() => {
    safeWrite(STORAGE_KEYS.PLAN, plan);
  }, [plan]);

  useEffect(() => {
    safeWrite(STORAGE_KEYS.RUNS, runs);
  }, [runs]);

  useEffect(() => {
    safeWrite(STORAGE_KEYS.RECOVERY, recoveryLogs);
  }, [recoveryLogs]);

  useEffect(() => {
    safeWrite(STORAGE_KEYS.COACH, coachMessages);
  }, [coachMessages]);

  useEffect(() => {
    safeWrite(STORAGE_KEYS.SETTINGS, settings);
  }, [settings]);

  const saveProfileAndGeneratePlan = (
    profileData: Omit<RunnerProfile, 'createdAt' | 'updatedAt'>
  ): TrainingPlan => {
    const now = new Date().toISOString();
    const nextProfile: RunnerProfile = {
      ...profileData,
      createdAt: profile?.createdAt || now,
      updatedAt: now,
    };
    const nextPlan = generatePersonalizedPlan(nextProfile);
    setProfile(nextProfile);
    setPlan(nextPlan);
    return nextPlan;
  };

  const updateProfile = (partial: Partial<RunnerProfile>) => {
    setProfile((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        ...partial,
        updatedAt: new Date().toISOString(),
      };
    });
  };

  const regeneratePlan = (overrideProfile?: RunnerProfile): TrainingPlan | null => {
    const target = overrideProfile || profile;
    if (!target) return null;
    const nextPlan = generatePersonalizedPlan(target);
    setPlan(nextPlan);
    return nextPlan;
  };

  const toggleSessionCompleted = (sessionId: string) => {
    setPlan((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        sessions: prev.sessions.map((s) =>
          s.id === sessionId
            ? {
                ...s,
                completed: !s.completed,
                completedAt: !s.completed ? new Date().toISOString() : undefined,
              }
            : s
        ),
      };
    });
  };

  const addRun = (run: Omit<RunActivity, 'id' | 'createdAt' | 'updatedAt'>): RunActivity => {
    const now = new Date().toISOString();
    const newRun: RunActivity = {
      ...run,
      id: `run-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: now,
      updatedAt: now,
    };
    setRuns((prev) => [newRun, ...prev].sort((a, b) => b.date.localeCompare(a.date)));

    // Auto-mark matching date workout in plan if uncompleted and matching type/day
    setPlan((prev) => {
      if (!prev) return prev;
      const idx = prev.sessions.findIndex(
        (s) => s.date === run.date && !s.completed && s.workoutType !== 'Rest Day'
      );
      if (idx === -1) return prev;
      const updated = [...prev.sessions];
      updated[idx] = {
        ...updated[idx],
        completed: true,
        completedAt: now,
        linkedRunId: newRun.id,
      };
      return { ...prev, sessions: updated };
    });

    return newRun;
  };

  const updateRun = (id: string, patch: Partial<RunActivity>) => {
    setRuns((prev) =>
      prev
        .map((r) => (r.id === id ? { ...r, ...patch, updatedAt: new Date().toISOString() } : r))
        .sort((a, b) => b.date.localeCompare(a.date))
    );
  };

  const deleteRun = (id: string) => {
    setRuns((prev) => prev.filter((r) => r.id !== id));
  };

  const addRecoveryLog = (log: Omit<RecoveryLog, 'id' | 'createdAt'>): RecoveryLog => {
    const entry: RecoveryLog = {
      ...log,
      id: `rec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    setRecoveryLogs((prev) => [entry, ...prev].sort((a, b) => b.date.localeCompare(a.date)));
    return entry;
  };

  const deleteRecoveryLog = (id: string) => {
    setRecoveryLogs((prev) => prev.filter((l) => l.id !== id));
  };

  const addCoachMessage = (msg: Omit<CoachMessage, 'id' | 'timestamp'>) => {
    const entry: CoachMessage = {
      ...msg,
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
    };
    setCoachMessages((prev) => [...prev, entry]);
  };

  const clearCoachHistory = () => {
    setCoachMessages([]);
  };

  const updateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const resetAllData = () => {
    setProfile(null);
    setPlan(null);
    setRuns([]);
    setRecoveryLogs([]);
    setCoachMessages([]);
    Object.values(STORAGE_KEYS).forEach((k) => {
      if (k !== STORAGE_KEYS.SETTINGS) localStorage.removeItem(k);
    });
  };

  const exportAllDataJson = () => {
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        profile,
        plan,
        runs,
        recoveryLogs,
        settings,
      },
      null,
      2
    );
  };

  const triggerSupabaseSync = async () => {
    if (!isSupabaseConfigured) {
      return { ok: false, error: 'Supabase environment variables are not set.' };
    }
    const key = profile?.name ? `athlete_${profile.name.toLowerCase().replace(/\s+/g, '_')}` : 'athlete_default';
    return syncSnapshotToSupabase(key, {
      profile,
      plan,
      runs,
      recoveryLogs,
      settings,
    });
  };

  const stats = useMemo(
    () => computeDashboardStats(runs, plan, profile, settings.weeklyTargetOverrideKm),
    [runs, plan, profile, settings.weeklyTargetOverrideKm]
  );

  const gamification = useMemo(
    () => evaluateAchievements(runs, plan, stats.streakDays),
    [runs, plan, stats.streakDays]
  );

  const value: PaceUpContextValue = {
    profile,
    plan,
    runs,
    recoveryLogs,
    coachMessages,
    settings,
    saveProfileAndGeneratePlan,
    updateProfile,
    regeneratePlan,
    toggleSessionCompleted,
    addRun,
    updateRun,
    deleteRun,
    addRecoveryLog,
    deleteRecoveryLog,
    addCoachMessage,
    clearCoachHistory,
    updateSettings,
    resetAllData,
    exportAllDataJson,
    triggerSupabaseSync,
    stats,
    gamification,
  };

  return <PaceUpContext.Provider value={value}>{children}</PaceUpContext.Provider>;
}

export function usePaceUpStore() {
  const ctx = useContext(PaceUpContext);
  if (!ctx) {
    throw new Error('usePaceUpStore must be used inside PaceUpProvider');
  }
  return ctx;
}
