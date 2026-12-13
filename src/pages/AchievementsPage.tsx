import { Award, CheckCircle2, Flame, Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Progress } from '../components/ui/progress';
import { usePaceUpStore } from '../hooks/usePaceUpStore';
import { cn } from '../lib/utils';

export default function AchievementsPage() {
  const { gamification, stats } = usePaceUpStore();
  const unlockedCount = gamification.achievements.filter((a) => a.unlocked).length;
  const levelProgressPct = Math.round(((gamification.totalXp % 500) / 500) * 100);

  return (
    <AppShell
      title="Achievement Center"
      subtitle="Unlock milestones, consistency badges, and XP through logged runs"
    >
      <div className="space-y-6">
        {/* Level & XP Overview */}
        <Card>
          <CardContent className="p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 rounded-2xl bg-zinc-900 dark:bg-[#B8FF00] text-white dark:text-zinc-950 flex items-center justify-center shrink-0">
                <Award className="h-7 w-7" />
              </div>
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {unlockedCount} / {gamification.achievements.length} Badges Unlocked · {stats.streakDays}d Streak
                </p>
                <h2 className="font-display text-3xl font-bold text-zinc-950 dark:text-white mt-0.5">
                  Level {gamification.level} Runner
                </h2>
              </div>
            </div>

            <div className="w-full md:w-80 space-y-2">
              <div className="flex justify-between text-xs font-mono-tabular">
                <span className="text-zinc-500 dark:text-zinc-400">Experience Points</span>
                <span className="font-semibold text-zinc-900 dark:text-white">
                  {gamification.totalXp} / {gamification.nextLevelXp} XP
                </span>
              </div>
              <Progress value={levelProgressPct} />
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Earn +40 XP per run, +5 XP/km, and bonus XP for unlocking badges.
              </p>
            </div>
          </CardContent>
        </Card>

        {stats.totalRuns === 0 && (
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13161A] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Flame className="h-5 w-5 text-orange-500 shrink-0" />
              <p className="text-sm text-zinc-700 dark:text-zinc-300">
                Log your first running session to earn your First Stride badge and start building XP.
              </p>
            </div>
            <Link to="/activity">
              <Button size="sm" variant="primary">
                Log First Run
              </Button>
            </Link>
          </div>
        )}

        {/* Achievement Cards Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {gamification.achievements.map((ach) => {
            const pct = Math.min(100, Math.round((ach.currentValue / ach.targetValue) * 100));
            return (
              <Card
                key={ach.id}
                className={cn(
                  'flex flex-col justify-between transition-colors',
                  ach.unlocked
                    ? 'border-[#84cc16] dark:border-[#B8FF00]/60'
                    : 'opacity-85'
                )}
              >
                <CardHeader>
                  <div className="flex items-center justify-between gap-2 text-xs font-mono-tabular">
                    <span className="text-zinc-500 dark:text-zinc-400">
                      {ach.category} · +{ach.xp} XP
                    </span>
                    {ach.unlocked ? (
                      <span className="inline-flex items-center gap-1 text-[#65a30d] dark:text-[#B8FF00] font-semibold">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Unlocked
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-zinc-400">
                        <Lock className="h-3.5 w-3.5" />
                        Locked
                      </span>
                    )}
                  </div>
                  <CardTitle className="mt-1">{ach.title}</CardTitle>
                  <CardDescription>{ach.description}</CardDescription>
                </CardHeader>

                <CardContent className="space-y-2">
                  <div className="flex justify-between text-xs font-mono-tabular text-zinc-500 dark:text-zinc-400">
                    <span>Progress</span>
                    <span>
                      {ach.currentValue} / {ach.targetValue} {ach.unit}
                    </span>
                  </div>
                  <Progress value={pct} />
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
