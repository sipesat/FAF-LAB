import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { usePaceUpStore } from '../hooks/usePaceUpStore';
import { formatPace, getLocalDateString } from '../utils/pace';
import { cn } from '../lib/utils';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function CalendarPage() {
  const { plan, runs, toggleSessionCompleted } = usePaceUpStore();
  const [cursorDate, setCursorDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(() => getLocalDateString());
  const [viewMode, setViewMode] = useState<'month' | 'week'>('month');

  const todayStr = getLocalDateString();

  const monthGridDays = useMemo(() => {
    const year = cursorDate.getFullYear();
    const month = cursorDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: { dateStr: string; dayNum: number; inMonth: boolean }[] = [];

    for (let i = startOffset - 1; i >= 0; i--) {
      const d = new Date(year, month, -i);
      cells.push({ dateStr: getLocalDateString(d), dayNum: d.getDate(), inMonth: false });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(year, month, day);
      cells.push({ dateStr: getLocalDateString(d), dayNum: day, inMonth: true });
    }
    while (cells.length % 7 !== 0) {
      const nextIdx = cells.length - (startOffset + daysInMonth) + 1;
      const d = new Date(year, month + 1, nextIdx);
      cells.push({ dateStr: getLocalDateString(d), dayNum: d.getDate(), inMonth: false });
    }
    return cells;
  }, [cursorDate]);

  const weekDaysList = useMemo(() => {
    const sel = new Date(selectedDate + 'T00:00:00');
    const offset = (sel.getDay() + 6) % 7;
    const monday = new Date(sel);
    monday.setDate(sel.getDate() - offset);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return { dateStr: getLocalDateString(d), dayNum: d.getDate(), label: WEEKDAYS[i] };
    });
  }, [selectedDate]);

  const sessionsByDate = useMemo(() => {
    const map = new Map<string, NonNullable<typeof plan>['sessions']>();
    if (!plan) return map;
    for (const s of plan.sessions) {
      const existing = map.get(s.date) || [];
      existing.push(s);
      map.set(s.date, existing);
    }
    return map;
  }, [plan]);

  const runsByDate = useMemo(() => {
    const map = new Map<string, typeof runs>();
    for (const r of runs) {
      const existing = map.get(r.date) || [];
      existing.push(r);
      map.set(r.date, existing);
    }
    return map;
  }, [runs]);

  const selectedSessions = sessionsByDate.get(selectedDate) || [];
  const selectedRuns = runsByDate.get(selectedDate) || [];

  const shiftMonth = (delta: number) => {
    setCursorDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  };

  return (
    <AppShell
      title="Training Calendar"
      subtitle="Monthly and weekly schedule of planned workouts and completed runs"
    >
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-8">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => shiftMonth(-1)}
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-white min-w-[160px] text-center">
                {cursorDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </h2>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => shiftMonth(1)}
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setViewMode('month')}
                className={cn(
                  'px-3 py-1.5 text-xs font-medium rounded-md transition-colors',
                  viewMode === 'month'
                    ? 'bg-white dark:bg-[#1d2128] text-zinc-900 dark:text-white shadow-xs'
                    : 'text-zinc-500 dark:text-zinc-400'
                )}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setViewMode('week')}
                className={cn(
                  'px-3 py-1.5 text-xs font-medium rounded-md transition-colors',
                  viewMode === 'week'
                    ? 'bg-white dark:bg-[#1d2128] text-zinc-900 dark:text-white shadow-xs'
                    : 'text-zinc-500 dark:text-zinc-400'
                )}
              >
                Weekly
              </button>
            </div>
          </CardHeader>

          <CardContent>
            {viewMode === 'month' ? (
              <div>
                <div className="grid grid-cols-7 gap-1 mb-2 text-center text-xs font-medium text-zinc-500">
                  {WEEKDAYS.map((d) => (
                    <div key={d} className="py-1.5">
                      {d}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1.5">
                  {monthGridDays.map((cell) => {
                    const dayPlans = sessionsByDate.get(cell.dateStr) || [];
                    const dayRuns = runsByDate.get(cell.dateStr) || [];
                    const isSelected = cell.dateStr === selectedDate;
                    const isToday = cell.dateStr === todayStr;
                    const activePlan = dayPlans.find((p) => p.workoutType !== 'Rest Day');

                    return (
                      <button
                        key={cell.dateStr}
                        type="button"
                        onClick={() => setSelectedDate(cell.dateStr)}
                        className={cn(
                          'min-h-[76px] rounded-xl border p-2 text-left flex flex-col justify-between transition-colors',
                          !cell.inMonth && 'opacity-40',
                          isSelected
                            ? 'border-[#84cc16] dark:border-[#B8FF00] bg-[#B8FF00]/10'
                            : 'border-zinc-200 dark:border-zinc-800/80 hover:border-zinc-400 dark:hover:border-zinc-700'
                        )}
                      >
                        <span
                          className={cn(
                            'text-xs font-mono-tabular font-semibold',
                            isToday ? 'text-[#65a30d] dark:text-[#B8FF00]' : 'text-zinc-700 dark:text-zinc-300'
                          )}
                        >
                          {cell.dayNum}
                        </span>
                        <div className="space-y-0.5 text-[10px] leading-tight">
                          {activePlan && (
                            <p
                              className={cn(
                                'truncate font-medium',
                                activePlan.completed
                                  ? 'text-[#65a30d] dark:text-[#B8FF00]'
                                  : 'text-zinc-600 dark:text-zinc-400'
                              )}
                            >
                              {activePlan.targetDistanceKm}km {activePlan.workoutType.replace(' Run', '')}
                            </p>
                          )}
                          {dayRuns.length > 0 && (
                            <p className="truncate font-mono-tabular font-semibold text-[#0ea5e9]">
                              ✓ {dayRuns.reduce((s, r) => s + r.distanceKm, 0).toFixed(1)}km
                            </p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                {weekDaysList.map((wd) => {
                  const dayPlans = sessionsByDate.get(wd.dateStr) || [];
                  const dayRuns = runsByDate.get(wd.dateStr) || [];
                  const isSelected = wd.dateStr === selectedDate;
                  return (
                    <button
                      key={wd.dateStr}
                      type="button"
                      onClick={() => setSelectedDate(wd.dateStr)}
                      className={cn(
                        'w-full rounded-xl border px-4 py-3 flex items-center justify-between gap-4 text-left transition-colors',
                        isSelected
                          ? 'border-[#84cc16] dark:border-[#B8FF00] bg-[#B8FF00]/10'
                          : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900'
                      )}
                    >
                      <div className="flex items-center gap-4">
                        <span className="font-mono-tabular text-xs font-semibold text-zinc-500 w-24">
                          {wd.label} · {wd.dateStr}
                        </span>
                        <span className="text-sm font-medium text-zinc-900 dark:text-white">
                          {dayPlans[0]?.title || 'No scheduled plan'}
                        </span>
                      </div>
                      <div className="text-xs font-mono-tabular text-zinc-500 dark:text-zinc-400">
                        {dayRuns.length > 0
                          ? `Logged ${dayRuns.reduce((s, r) => s + r.distanceKm, 0).toFixed(1)} km`
                          : dayPlans[0]?.targetDistanceKm
                            ? `${dayPlans[0].targetDistanceKm} km`
                            : 'Rest'}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Day Inspector */}
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle className="font-mono-tabular">{selectedDate}</CardTitle>
            <CardDescription>Planned session &amp; logged runs for this date</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div>
              <h4 className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-2">
                Planned Workout
              </h4>
              {selectedSessions.length === 0 ? (
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  No plan session scheduled for this date.
                </p>
              ) : (
                <div className="space-y-3">
                  {selectedSessions.map((s) => (
                    <div
                      key={s.id}
                      className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm text-zinc-900 dark:text-white">{s.title}</span>
                        <span className="text-xs font-mono-tabular text-zinc-500">{s.targetDistanceKm} km</span>
                      </div>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400">{s.description}</p>
                      <Button
                        size="sm"
                        variant={s.completed ? 'primary' : 'outline'}
                        onClick={() => toggleSessionCompleted(s.id)}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{s.completed ? 'Completed' : 'Mark Completed'}</span>
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                  Logged Runs
                </h4>
                <Link to="/activity">
                  <Button size="sm" variant="ghost">
                    <Plus className="h-3.5 w-3.5" />
                    <span>Log Run</span>
                  </Button>
                </Link>
              </div>
              {selectedRuns.length === 0 ? (
                <p className="text-sm text-zinc-500 dark:text-zinc-400">No runs recorded on this date.</p>
              ) : (
                <div className="space-y-2">
                  {selectedRuns.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3 flex items-center justify-between text-xs"
                    >
                      <div>
                        <p className="font-semibold text-zinc-900 dark:text-white">{r.workoutType}</p>
                        <p className="text-zinc-500 mt-0.5">{r.feeling}</p>
                      </div>
                      <div className="text-right font-mono-tabular">
                        <p className="font-semibold text-zinc-900 dark:text-white">{r.distanceKm.toFixed(2)} km</p>
                        <p className="text-[#0ea5e9]">{formatPace(r.avgPaceSecondsPerKm)} /km</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
