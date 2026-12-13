import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, Check } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Input, Label, Select, Textarea } from '../components/ui/input';
import { usePaceUpStore } from '../hooks/usePaceUpStore';
import { DayOfWeek, ExperienceLevel, PrimaryGoal } from '../types/running';
import { formatDuration, parseTimeStringToSeconds } from '../utils/pace';
import { cn } from '../lib/utils';

const DAYS: DayOfWeek[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const GOALS: PrimaryGoal[] = [
  'Build Running Habit',
  'Improve Stamina',
  'Faster 5K',
  'Complete 10K',
  'Half Marathon',
  'Full Marathon',
];
const LEVELS: ExperienceLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

const optionalPositiveNumber = z
  .union([z.number(), z.string(), z.undefined()])
  .transform((v) => {
    if (v === '' || v === undefined || v === null) return undefined;
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? n : undefined;
  });

const assessmentSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name (at least 2 characters).'),
  age: z.coerce.number().min(12, 'Age must be at least 12.').max(95, 'Age must be under 95.'),
  gender: z.string().optional(),
  weightKg: optionalPositiveNumber,
  heightCm: optionalPositiveNumber,
  experience: z.enum(['Beginner', 'Intermediate', 'Advanced']),
  weeklyFrequency: z.coerce.number().min(2, 'Select at least 2 days/week.').max(7),
  currentWeeklyKm: z.coerce.number().min(0, 'Weekly km cannot be negative.').max(250),
  pb5kInput: z.string().optional(),
  pb10kInput: z.string().optional(),
  primaryGoal: z.enum([
    'Build Running Habit',
    'Improve Stamina',
    'Faster 5K',
    'Complete 10K',
    'Half Marathon',
    'Full Marathon',
  ]),
  targetTimeframeWeeks: z.coerce.number().min(4).max(16),
  targetRaceDate: z.string().optional(),
  availableDays: z.array(z.enum(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])).min(2, 'Pick at least 2 available training days.'),
  trainingPreference: z.string().optional(),
});

type AssessmentFormValues = z.input<typeof assessmentSchema>;
type AssessmentParsedValues = z.output<typeof assessmentSchema>;

export default function OnboardingPage() {
  const navigate = useNavigate();
  const { profile, saveProfileAndGeneratePlan } = usePaceUpStore();
  const [formNotice, setFormNotice] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<AssessmentFormValues, unknown, AssessmentParsedValues>({
    resolver: zodResolver(assessmentSchema),
    defaultValues: {
      name: profile?.name || '',
      age: profile?.age || 28,
      gender: profile?.gender || '',
      weightKg: profile?.weightKg ?? '',
      heightCm: profile?.heightCm ?? '',
      experience: profile?.experience || 'Intermediate',
      weeklyFrequency: profile?.weeklyFrequency || 4,
      currentWeeklyKm: profile?.currentWeeklyKm ?? 20,
      pb5kInput: profile?.pb5kSeconds ? formatDuration(profile.pb5kSeconds) : '',
      pb10kInput: profile?.pb10kSeconds ? formatDuration(profile.pb10kSeconds) : '',
      primaryGoal: profile?.primaryGoal || 'Complete 10K',
      targetTimeframeWeeks: profile?.targetTimeframeWeeks || 8,
      targetRaceDate: profile?.targetRaceDate || '',
      availableDays: profile?.availableDays || ['Tue', 'Thu', 'Sat', 'Sun'],
      trainingPreference: profile?.trainingPreference || '',
    },
  });

  const selectedDays = watch('availableDays');
  const selectedGoal = watch('primaryGoal');
  const selectedLevel = watch('experience');

  const toggleDay = (day: DayOfWeek) => {
    const current = selectedDays || [];
    const next = current.includes(day) ? current.filter((d) => d !== day) : [...current, day];
    setValue('availableDays', next, { shouldValidate: true });
  };

  const onSubmit = (data: AssessmentParsedValues) => {
    const pb5kSeconds = data.pb5kInput ? parseTimeStringToSeconds(data.pb5kInput) : undefined;
    const pb10kSeconds = data.pb10kInput ? parseTimeStringToSeconds(data.pb10kInput) : undefined;

    if (data.pb5kInput && data.pb5kInput.trim() && !pb5kSeconds) {
      setFormNotice('Format 5K PB as mm:ss (e.g. 25:30).');
      return;
    }
    if (data.pb10kInput && data.pb10kInput.trim() && !pb10kSeconds) {
      setFormNotice('Format 10K PB as mm:ss or hh:mm:ss (e.g. 52:15).');
      return;
    }

    setFormNotice(null);
    saveProfileAndGeneratePlan({
      name: data.name,
      age: data.age,
      gender: data.gender || undefined,
      weightKg: data.weightKg,
      heightCm: data.heightCm,
      experience: data.experience,
      weeklyFrequency: data.weeklyFrequency,
      currentWeeklyKm: data.currentWeeklyKm,
      pb5kSeconds,
      pb10kSeconds,
      primaryGoal: data.primaryGoal,
      targetTimeframeWeeks: data.targetTimeframeWeeks,
      targetRaceDate: data.targetRaceDate || undefined,
      availableDays: data.availableDays,
      trainingPreference: data.trainingPreference || undefined,
    });

    navigate('/training-plan');
  };

  return (
    <AppShell
      title="Personal Running Assessment"
      subtitle="Calibrate your profile to generate a progressive training plan"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 max-w-4xl">
        {formNotice && (
          <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
            {formNotice}
          </div>
        )}

        {/* Section 1: Athlete Basics */}
        <Card>
          <CardHeader>
            <CardTitle>01. Athlete Profile</CardTitle>
            <CardDescription>Used to personalize coaching greetings, pace calibration, and load targets.</CardDescription>
          </CardHeader>
          <CardContent className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="sm:col-span-2 lg:col-span-1">
              <Label htmlFor="name">Full Name *</Label>
              <Input id="name" placeholder="e.g. Alex Pratama" {...register('name')} />
              {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name.message}</p>}
            </div>

            <div>
              <Label htmlFor="age">Age *</Label>
              <Input id="age" type="number" min={12} max={95} {...register('age')} />
              {errors.age && <p className="text-xs text-red-500 mt-1">{errors.age.message}</p>}
            </div>

            <div>
              <Label htmlFor="gender">Gender (Optional)</Label>
              <Select id="gender" {...register('gender')}>
                <option value="">Prefer not to say</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Non-binary">Non-binary</option>
              </Select>
            </div>

            <div>
              <Label htmlFor="weightKg">Weight in kg (Optional)</Label>
              <Input id="weightKg" type="number" step="0.5" placeholder="68" {...register('weightKg')} />
            </div>

            <div>
              <Label htmlFor="heightCm">Height in cm (Optional)</Label>
              <Input id="heightCm" type="number" placeholder="174" {...register('heightCm')} />
            </div>
          </CardContent>
        </Card>

        {/* Section 2: Running Background */}
        <Card>
          <CardHeader>
            <CardTitle>02. Running Background &amp; Baseline</CardTitle>
            <CardDescription>Sets initial weekly mileage and safe aerobic progression pace bands.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div>
              <Label>Experience Level *</Label>
              <Controller
                control={control}
                name="experience"
                render={({ field }) => (
                  <div className="grid sm:grid-cols-3 gap-3">
                    {LEVELS.map((lvl) => {
                      const active = selectedLevel === lvl;
                      return (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => field.onChange(lvl)}
                          className={cn(
                            'text-left rounded-xl border p-4 transition-colors',
                            active
                              ? 'border-[#84cc16] dark:border-[#B8FF00] bg-[#B8FF00]/10'
                              : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-700'
                          )}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-sm text-zinc-900 dark:text-white">{lvl}</span>
                            {active && <Check className="h-4 w-4 text-[#65a30d] dark:text-[#B8FF00]" />}
                          </div>
                          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                            {lvl === 'Beginner'
                              ? 'New to regular running or rebuilding consistency'
                              : lvl === 'Intermediate'
                                ? 'Runs 3–5x/week and comfortable with 5K–10K'
                                : 'Experienced with structured tempo & speed work'}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}
              />
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <Label htmlFor="weeklyFrequency">Sessions per Week *</Label>
                <Select id="weeklyFrequency" {...register('weeklyFrequency')}>
                  {[2, 3, 4, 5, 6, 7].map((n) => (
                    <option key={n} value={n}>
                      {n} days / week
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <Label htmlFor="currentWeeklyKm">Current Avg Weekly Distance (km) *</Label>
                <Input id="currentWeeklyKm" type="number" min={0} max={250} step="1" {...register('currentWeeklyKm')} />
                {errors.currentWeeklyKm && (
                  <p className="text-xs text-red-500 mt-1">{errors.currentWeeklyKm.message}</p>
                )}
              </div>

              <div>
                <Label htmlFor="pb5kInput">5K Personal Best (Optional)</Label>
                <Input id="pb5kInput" placeholder="mm:ss (e.g. 25:30)" {...register('pb5kInput')} />
              </div>

              <div>
                <Label htmlFor="pb10kInput">10K Personal Best (Optional)</Label>
                <Input id="pb10kInput" placeholder="mm:ss (e.g. 53:00)" {...register('pb10kInput')} />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Section 3: Goal & Schedule */}
        <Card>
          <CardHeader>
            <CardTitle>03. Primary Target &amp; Weekly Availability</CardTitle>
            <CardDescription>Select your main objective and the days you can consistently train.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div>
              <Label>Primary Goal *</Label>
              <Controller
                control={control}
                name="primaryGoal"
                render={({ field }) => (
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {GOALS.map((goal) => {
                      const active = selectedGoal === goal;
                      return (
                        <button
                          key={goal}
                          type="button"
                          onClick={() => field.onChange(goal)}
                          className={cn(
                            'flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium transition-colors',
                            active
                              ? 'border-[#84cc16] dark:border-[#B8FF00] bg-[#B8FF00]/10 text-zinc-900 dark:text-white'
                              : 'border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-zinc-400'
                          )}
                        >
                          <span className="truncate">{goal}</span>
                          {active && <Check className="h-4 w-4 text-[#65a30d] dark:text-[#B8FF00] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="targetTimeframeWeeks">Plan Duration *</Label>
                <Select id="targetTimeframeWeeks" {...register('targetTimeframeWeeks')}>
                  <option value={4}>4 Weeks (Short Focus Block)</option>
                  <option value={8}>8 Weeks (Standard Progression)</option>
                  <option value={12}>12 Weeks (Full Race Prep)</option>
                  <option value={16}>16 Weeks (Marathon Build)</option>
                </Select>
              </div>

              <div>
                <Label htmlFor="targetRaceDate">Target Event Date (Optional)</Label>
                <Input id="targetRaceDate" type="date" {...register('targetRaceDate')} />
              </div>
            </div>

            <div>
              <Label>Available Training Days * (Choose at least 2)</Label>
              <div className="flex flex-wrap gap-2">
                {DAYS.map((day) => {
                  const active = (selectedDays || []).includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleDay(day)}
                      className={cn(
                        'h-10 min-w-[56px] px-4 rounded-lg border text-sm font-medium transition-colors',
                        active
                          ? 'border-[#84cc16] dark:border-[#B8FF00] bg-zinc-900 text-white dark:bg-[#B8FF00] dark:text-zinc-950 font-semibold'
                          : 'border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                      )}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
              {errors.availableDays && (
                <p className="text-xs text-red-500 mt-1.5">{errors.availableDays.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor="trainingPreference">Training Preferences &amp; Context (Optional)</Label>
              <Textarea
                id="trainingPreference"
                placeholder="e.g. Prefer morning road runs, long run on Sunday, treadmill on rainy weekdays..."
                {...register('trainingPreference')}
              />
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Your profile and generated training schedule are saved automatically.
          </p>
          <Button type="submit" size="lg" variant="primary" disabled={isSubmitting}>
            <span>{profile ? 'Update Profile & Regenerate Plan' : 'Generate My Training Plan'}</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </form>
    </AppShell>
  );
}
