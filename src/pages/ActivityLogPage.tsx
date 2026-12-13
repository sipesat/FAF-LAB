import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Edit2, Plus, Search, Trash2 } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Dialog } from '../components/ui/dialog';
import { Input, Label, Select, Textarea } from '../components/ui/input';
import { usePaceUpStore } from '../hooks/usePaceUpStore';
import {
  IntensityLevel,
  RunActivity,
  RunFeeling,
  WeatherCondition,
  WorkoutType,
} from '../types/running';
import {
  calculateAvgPaceSecondsPerKm,
  formatDuration,
  formatPace,
  getLocalDateString,
  parseDurationInput,
} from '../utils/pace';
import { cn } from '../lib/utils';

const WORKOUT_TYPES: WorkoutType[] = [
  'Easy Run',
  'Long Run',
  'Tempo Run',
  'Interval Training',
  'Recovery Run',
  'Fartlek',
  'Race Simulation',
];

const INTENSITIES: IntensityLevel[] = ['Low', 'Moderate', 'Threshold', 'High'];
const WEATHERS: WeatherCondition[] = ['Clear', 'Cool', 'Warm', 'Humid', 'Rainy', 'Windy'];
const FEELINGS: RunFeeling[] = ['Strong', 'Energized', 'Steady', 'Tired', 'Heavy Legs'];

const runFormSchema = z.object({
  date: z.string().min(1, 'Select a date.'),
  distanceKm: z.coerce.number().min(0.2, 'Distance must be at least 0.2 km.').max(250),
  hours: z.coerce.number().min(0).max(24),
  minutes: z.coerce.number().min(0).max(59),
  seconds: z.coerce.number().min(0).max(59),
  workoutType: z.enum([
    'Easy Run',
    'Long Run',
    'Tempo Run',
    'Interval Training',
    'Recovery Run',
    'Rest Day',
    'Fartlek',
    'Race Simulation',
  ]),
  intensity: z.enum(['Low', 'Moderate', 'Threshold', 'High', 'Rest']),
  weather: z.string().optional(),
  feeling: z.enum(['Strong', 'Steady', 'Tired', 'Heavy Legs', 'Energized']),
  notes: z.string().optional(),
});

type RunFormInput = z.input<typeof runFormSchema>;
type RunFormOutput = z.output<typeof runFormSchema>;

export default function ActivityLogPage() {
  const { runs, addRun, updateRun, deleteRun } = usePaceUpStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRun, setEditingRun] = useState<RunActivity | null>(null);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [durationError, setDurationError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<RunFormInput, unknown, RunFormOutput>({
    resolver: zodResolver(runFormSchema),
    defaultValues: {
      date: getLocalDateString(),
      distanceKm: 5,
      hours: 0,
      minutes: 28,
      seconds: 0,
      workoutType: 'Easy Run',
      intensity: 'Low',
      weather: 'Clear',
      feeling: 'Steady',
      notes: '',
    },
  });

  const watchedDistance = Number(watch('distanceKm')) || 0;
  const watchedHours = Number(watch('hours')) || 0;
  const watchedMinutes = Number(watch('minutes')) || 0;
  const watchedSeconds = Number(watch('seconds')) || 0;
  const liveTotalSeconds = parseDurationInput(watchedHours, watchedMinutes, watchedSeconds);
  const livePaceSec = calculateAvgPaceSecondsPerKm(watchedDistance, liveTotalSeconds);

  const openCreateModal = () => {
    setEditingRun(null);
    setDurationError(null);
    reset({
      date: getLocalDateString(),
      distanceKm: 5,
      hours: 0,
      minutes: 28,
      seconds: 0,
      workoutType: 'Easy Run',
      intensity: 'Low',
      weather: 'Clear',
      feeling: 'Steady',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (run: RunActivity) => {
    const hrs = Math.floor(run.durationSeconds / 3600);
    const mins = Math.floor((run.durationSeconds % 3600) / 60);
    const secs = run.durationSeconds % 60;
    setEditingRun(run);
    setDurationError(null);
    reset({
      date: run.date,
      distanceKm: run.distanceKm,
      hours: hrs,
      minutes: mins,
      seconds: secs,
      workoutType: run.workoutType,
      intensity: run.intensity,
      weather: run.weather || '',
      feeling: run.feeling,
      notes: run.notes,
    });
    setModalOpen(true);
  };

  const onSubmit = (data: RunFormOutput) => {
    const durationSeconds = parseDurationInput(data.hours, data.minutes, data.seconds);
    if (durationSeconds < 30) {
      setDurationError('Total duration must be at least 30 seconds.');
      return;
    }
    const avgPaceSecondsPerKm = calculateAvgPaceSecondsPerKm(data.distanceKm, durationSeconds);
    const payload = {
      date: data.date,
      distanceKm: Number(data.distanceKm.toFixed(2)),
      durationSeconds,
      avgPaceSecondsPerKm,
      workoutType: data.workoutType,
      intensity: data.intensity,
      weather: (data.weather || undefined) as WeatherCondition | undefined,
      feeling: data.feeling,
      notes: (data.notes || '').trim(),
    };

    if (editingRun) {
      updateRun(editingRun.id, payload);
    } else {
      addRun(payload);
    }
    setModalOpen(false);
  };

  const filteredRuns = useMemo(() => {
    return runs.filter((r) => {
      if (typeFilter !== 'All' && r.workoutType !== typeFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          r.workoutType.toLowerCase().includes(q) ||
          r.notes.toLowerCase().includes(q) ||
          r.date.includes(q) ||
          r.feeling.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [runs, typeFilter, searchQuery]);

  return (
    <AppShell
      title="Running Log"
      subtitle="Manual activity tracker with automatic pace computation"
      action={
        <Button size="sm" variant="primary" onClick={openCreateModal}>
          <Plus className="h-3.5 w-3.5" />
          <span>Log Run</span>
        </Button>
      }
    >
      <div className="space-y-6">
        {/* Filter & View Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search notes, type, or date..."
                className="pl-9"
              />
            </div>

            <Select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-44"
            >
              <option value="All">All Workout Types</option>
              {WORKOUT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 self-start">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={cn(
                'px-3 py-1.5 text-xs font-medium rounded-md transition-colors',
                viewMode === 'table'
                  ? 'bg-white dark:bg-[#1d2128] text-zinc-900 dark:text-white shadow-xs'
                  : 'text-zinc-500 dark:text-zinc-400'
              )}
            >
              Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={cn(
                'px-3 py-1.5 text-xs font-medium rounded-md transition-colors',
                viewMode === 'cards'
                  ? 'bg-white dark:bg-[#1d2128] text-zinc-900 dark:text-white shadow-xs'
                  : 'text-zinc-500 dark:text-zinc-400'
              )}
            >
              Cards
            </button>
          </div>
        </div>

        {/* Empty State or Data */}
        {runs.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center space-y-4">
              <h2 className="font-display text-3xl font-bold text-zinc-900 dark:text-white">
                No Running Activities Logged Yet
              </h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 max-w-md mx-auto">
                Log your first run to automatically calculate pace, update weekly mileage charts, unlock milestone achievements, and feed real telemetry to your coach.
              </p>
              <Button size="lg" variant="primary" onClick={openCreateModal}>
                <Plus className="h-4 w-4" />
                <span>Log Your First Run</span>
              </Button>
            </CardContent>
          </Card>
        ) : filteredRuns.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center text-sm text-zinc-500">
              No runs match your current search or filter.
            </CardContent>
          </Card>
        ) : viewMode === 'table' ? (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0F1215] text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Workout</th>
                    <th className="px-4 py-3 text-right">Distance</th>
                    <th className="px-4 py-3 text-right">Duration</th>
                    <th className="px-4 py-3 text-right">Avg Pace</th>
                    <th className="px-4 py-3">Intensity</th>
                    <th className="px-4 py-3">Feeling</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {filteredRuns.map((run) => (
                    <tr key={run.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-colors">
                      <td className="px-4 py-3 font-mono-tabular text-xs text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
                        {run.date}
                      </td>
                      <td className="px-4 py-3 font-medium text-zinc-900 dark:text-white">
                        <div>{run.workoutType}</div>
                        {run.notes && (
                          <p className="text-xs text-zinc-500 truncate max-w-[220px]">{run.notes}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-mono-tabular font-semibold text-zinc-900 dark:text-white">
                        {run.distanceKm.toFixed(2)} km
                      </td>
                      <td className="px-4 py-3 text-right font-mono-tabular text-zinc-600 dark:text-zinc-300">
                        {formatDuration(run.durationSeconds)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono-tabular font-semibold text-[#65a30d] dark:text-[#B8FF00]">
                        {formatPace(run.avgPaceSecondsPerKm)} /km
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-600 dark:text-zinc-400">{run.intensity}</td>
                      <td className="px-4 py-3 text-xs text-zinc-600 dark:text-zinc-400">
                        {run.feeling}
                        {run.weather ? ` · ${run.weather}` : ''}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(run)}
                            aria-label={`Edit run on ${run.date}`}
                            className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-white"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteRun(run.id)}
                            aria-label={`Delete run on ${run.date}`}
                            className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-zinc-500 hover:bg-red-500/10 hover:text-red-500"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredRuns.map((run) => (
              <Card key={run.id} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-center justify-between text-xs font-mono-tabular text-zinc-500">
                    <span>{run.date}</span>
                    <span>{run.intensity}</span>
                  </div>
                  <CardTitle className="mt-1">{run.workoutType}</CardTitle>
                  <CardDescription>
                    {run.feeling}
                    {run.weather ? ` · ${run.weather}` : ''}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-3 gap-2 py-2.5 border-y border-zinc-200 dark:border-zinc-800 text-xs">
                    <div>
                      <p className="text-zinc-500">Distance</p>
                      <p className="font-mono-tabular font-semibold text-zinc-900 dark:text-white mt-0.5">
                        {run.distanceKm.toFixed(2)} km
                      </p>
                    </div>
                    <div>
                      <p className="text-zinc-500">Duration</p>
                      <p className="font-mono-tabular font-semibold text-zinc-900 dark:text-white mt-0.5">
                        {formatDuration(run.durationSeconds)}
                      </p>
                    </div>
                    <div>
                      <p className="text-zinc-500">Avg Pace</p>
                      <p className="font-mono-tabular font-semibold text-[#65a30d] dark:text-[#B8FF00] mt-0.5">
                        {formatPace(run.avgPaceSecondsPerKm)}
                      </p>
                    </div>
                  </div>
                  {run.notes && (
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">{run.notes}</p>
                  )}
                  <div className="flex items-center justify-end gap-2">
                    <Button size="sm" variant="outline" onClick={() => openEditModal(run)}>
                      <Edit2 className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => deleteRun(run.id)}>
                      <Trash2 className="h-3.5 w-3.5 text-red-500" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Add/Edit Run Modal */}
      <Dialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingRun ? 'Edit Logged Run' : 'Log Running Session'}
        description="Average pace updates automatically from distance and duration"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="run-date">Date *</Label>
              <Input id="run-date" type="date" {...register('date')} />
              {errors.date && <p className="text-xs text-red-500 mt-1">{errors.date.message}</p>}
            </div>

            <div>
              <Label htmlFor="run-dist">Distance (km) *</Label>
              <Input id="run-dist" type="number" step="0.01" min={0.2} {...register('distanceKm')} />
              {errors.distanceKm && <p className="text-xs text-red-500 mt-1">{errors.distanceKm.message}</p>}
            </div>
          </div>

          <div>
            <Label>Duration (Hours : Minutes : Seconds) *</Label>
            <div className="grid grid-cols-3 gap-2">
              <Input type="number" min={0} max={24} placeholder="HH" {...register('hours')} />
              <Input type="number" min={0} max={59} placeholder="MM" {...register('minutes')} />
              <Input type="number" min={0} max={59} placeholder="SS" {...register('seconds')} />
            </div>
            {durationError && <p className="text-xs text-red-500 mt-1">{durationError}</p>}
            <p className="text-xs font-mono-tabular text-zinc-500 mt-1.5">
              Computed Average Pace:{' '}
              <span className="font-semibold text-[#65a30d] dark:text-[#B8FF00]">
                {livePaceSec > 0 ? `${formatPace(livePaceSec)} /km` : '--:-- /km'}
              </span>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="run-type">Workout Type *</Label>
              <Select id="run-type" {...register('workoutType')}>
                {WORKOUT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <Label htmlFor="run-intensity">Intensity *</Label>
              <Select id="run-intensity" {...register('intensity')}>
                {INTENSITIES.map((i) => (
                  <option key={i} value={i}>
                    {i}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="run-weather">Weather (Optional)</Label>
              <Select id="run-weather" {...register('weather')}>
                <option value="">Not specified</option>
                {WEATHERS.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <Label htmlFor="run-feeling">Post-Run Feeling *</Label>
              <Select id="run-feeling" {...register('feeling')}>
                {FEELINGS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="run-notes">Personal Notes</Label>
            <Textarea
              id="run-notes"
              placeholder="How did splits, breathing, or shoes feel?"
              {...register('notes')}
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-zinc-200 dark:border-zinc-800">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editingRun ? 'Save Changes' : 'Save Run'}
            </Button>
          </div>
        </form>
      </Dialog>
    </AppShell>
  );
}
