import { useMemo, useState } from 'react';
import { Info } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Input, Label } from '../components/ui/input';
import {
  calculateAvgPaceSecondsPerKm,
  calculatePaceZones,
  calculateSpeedKmh,
  formatDuration,
  formatPace,
  parseDurationInput,
  predictRaceTimeSeconds,
} from '../utils/pace';

const PRESETS = [
  { label: '5K', km: 5 },
  { label: '10K', km: 10 },
  { label: 'Half (21.1K)', km: 21.0975 },
  { label: 'Marathon (42.2K)', km: 42.195 },
];

export default function PaceCalculatorPage() {
  const [distanceKm, setDistanceKm] = useState<number>(10);
  const [hours, setHours] = useState<number>(0);
  const [minutes, setMinutes] = useState<number>(52);
  const [seconds, setSeconds] = useState<number>(30);

  const totalSeconds = useMemo(
    () => parseDurationInput(hours, minutes, seconds),
    [hours, minutes, seconds]
  );

  const avgPaceSec = useMemo(
    () => calculateAvgPaceSecondsPerKm(distanceKm, totalSeconds),
    [distanceKm, totalSeconds]
  );

  const speedKmh = useMemo(
    () => calculateSpeedKmh(distanceKm, totalSeconds),
    [distanceKm, totalSeconds]
  );

  const predictions = useMemo(() => {
    if (distanceKm <= 0 || totalSeconds <= 0) return null;
    return {
      est5k: predictRaceTimeSeconds(distanceKm, totalSeconds, 5),
      est10k: predictRaceTimeSeconds(distanceKm, totalSeconds, 10),
      estHalf: predictRaceTimeSeconds(distanceKm, totalSeconds, 21.0975),
      estMarathon: predictRaceTimeSeconds(distanceKm, totalSeconds, 42.195),
    };
  }, [distanceKm, totalSeconds]);

  const zones = useMemo(
    () => calculatePaceZones(distanceKm, totalSeconds),
    [distanceKm, totalSeconds]
  );

  return (
    <AppShell
      title="Running Pace Calculator"
      subtitle="Calculate pace, speed, race predictions, and training pace zones"
    >
      <div className="space-y-6">
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Input Card */}
          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle>Run Distance &amp; Time</CardTitle>
              <CardDescription>Enter any reference distance and finish duration</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div>
                <Label>Quick Distance Presets</Label>
                <div className="flex flex-wrap gap-2">
                  {PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => setDistanceKm(p.km)}
                      className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium hover:border-[#84cc16] dark:hover:border-[#B8FF00] transition-colors"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <Label htmlFor="calc-dist">Distance (km)</Label>
                <Input
                  id="calc-dist"
                  type="number"
                  step="0.01"
                  min={0.1}
                  value={distanceKm || ''}
                  onChange={(e) => setDistanceKm(Math.max(0, Number(e.target.value)))}
                />
              </div>

              <div>
                <Label>Finish Duration (HH : MM : SS)</Label>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <span className="block text-[11px] text-zinc-500 mb-1">Hours</span>
                    <Input
                      type="number"
                      min={0}
                      max={24}
                      value={hours}
                      onChange={(e) => setHours(Math.max(0, Number(e.target.value)))}
                    />
                  </div>
                  <div>
                    <span className="block text-[11px] text-zinc-500 mb-1">Minutes</span>
                    <Input
                      type="number"
                      min={0}
                      max={59}
                      value={minutes}
                      onChange={(e) => setMinutes(Math.max(0, Math.min(59, Number(e.target.value))))}
                    />
                  </div>
                  <div>
                    <span className="block text-[11px] text-zinc-500 mb-1">Seconds</span>
                    <Input
                      type="number"
                      min={0}
                      max={59}
                      value={seconds}
                      onChange={(e) => setSeconds(Math.max(0, Math.min(59, Number(e.target.value))))}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Outputs */}
          <div className="lg:col-span-7 space-y-6">
            <div className="grid sm:grid-cols-2 gap-4">
              <Card>
                <CardContent className="p-6">
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">Average Pace</p>
                  <p className="font-mono-tabular text-4xl font-bold mt-2 text-[#65a30d] dark:text-[#B8FF00]">
                    {avgPaceSec > 0 ? formatPace(avgPaceSec) : '--:--'}
                    <span className="text-sm font-sans font-normal text-zinc-500 ml-1.5">/km</span>
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">Average Speed</p>
                  <p className="font-mono-tabular text-4xl font-bold mt-2 text-zinc-900 dark:text-white">
                    {speedKmh > 0 ? speedKmh.toFixed(2) : '0.00'}
                    <span className="text-sm font-sans font-normal text-zinc-500 ml-1.5">km/h</span>
                  </p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Equivalent Race Predictions</CardTitle>
                <CardDescription>Projected finish times using the Riegel endurance scaling curve</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: '5K Estimate', time: predictions?.est5k || 0 },
                  { label: '10K Estimate', time: predictions?.est10k || 0 },
                  { label: 'Half Marathon', time: predictions?.estHalf || 0 },
                  { label: 'Marathon', time: predictions?.estMarathon || 0 },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4"
                  >
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">{item.label}</p>
                    <p className="font-mono-tabular text-xl font-bold text-zinc-900 dark:text-white mt-1">
                      {item.time > 0 ? formatDuration(item.time) : '--:--'}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Training Pace Zones */}
        <Card>
          <CardHeader>
            <CardTitle>Recommended Training Pace Zones</CardTitle>
            <CardDescription>Calibrated from your input reference effort</CardDescription>
          </CardHeader>
          <CardContent className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {[
              { ...zones.recovery, accent: 'text-zinc-500 dark:text-zinc-400' },
              { ...zones.easy, accent: 'text-[#65a30d] dark:text-[#B8FF00]' },
              { ...zones.aerobic, accent: 'text-[#0ea5e9]' },
              { ...zones.tempo, accent: 'text-orange-500' },
              { ...zones.interval, accent: 'text-red-500' },
            ].map((z) => (
              <div
                key={z.label}
                className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <p className={`text-sm font-semibold ${z.accent}`}>{z.label}</p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{z.description}</p>
                </div>
                <p className="font-mono-tabular text-base font-bold text-zinc-900 dark:text-white whitespace-nowrap">
                  {formatPace(z.minSecPerKm)} – {formatPace(z.maxSecPerKm)} /km
                </p>
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13161A] p-4 flex items-start gap-3 text-xs text-zinc-600 dark:text-zinc-400">
          <Info className="h-4 w-4 text-[#0ea5e9] shrink-0 mt-0.5" />
          <p>
            Race estimates and training pace zones are practical mathematical guidelines based on endurance scaling models, not laboratory VO2max or blood lactate threshold measurements. Weather, terrain elevation, and daily recovery influence real-world pacing.
          </p>
        </div>
      </div>
    </AppShell>
  );
}
