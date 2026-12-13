import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Cloud, Download, Moon, Sun, Trash2 } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Dialog } from '../components/ui/dialog';
import { Input, Label } from '../components/ui/input';
import { usePaceUpStore } from '../hooks/usePaceUpStore';
import { isSupabaseConfigured } from '../lib/supabase';

export default function SettingsPage() {
  const {
    profile,
    settings,
    updateSettings,
    exportAllDataJson,
    resetAllData,
    triggerSupabaseSync,
  } = usePaceUpStore();

  const [weeklyOverride, setWeeklyOverride] = useState<string>(
    settings.weeklyTargetOverrideKm ? String(settings.weeklyTargetOverrideKm) : ''
  );
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [resetModalOpen, setResetModalOpen] = useState(false);

  const handleSaveTarget = () => {
    const parsed = Number(weeklyOverride);
    updateSettings({
      weeklyTargetOverrideKm: Number.isFinite(parsed) && parsed > 0 ? parsed : undefined,
    });
    setSyncMessage('Weekly target preference saved.');
  };

  const handleExport = () => {
    const json = exportAllDataJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `paceup-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSupabaseSync = async () => {
    setSyncMessage('Syncing snapshot...');
    const res = await triggerSupabaseSync();
    if (res.ok) {
      setSyncMessage('Synced to Supabase cloud database successfully.');
    } else {
      setSyncMessage(res.error || 'Unable to sync to Supabase.');
    }
  };

  return (
    <AppShell
      title="Settings"
      subtitle="Manage appearance, weekly goals, data backup, and optional cloud sync"
    >
      <div className="max-w-3xl space-y-6">
        {/* Athlete Summary & Weekly Target */}
        <Card>
          <CardHeader>
            <CardTitle>Athlete Profile &amp; Weekly Target</CardTitle>
            <CardDescription>
              {profile
                ? `Active profile: ${profile.name} (${profile.experience} · ${profile.primaryGoal})`
                : 'No athlete profile configured yet'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end gap-3">
              <div className="flex-1">
                <Label htmlFor="weekly-override">Custom Weekly Distance Target (km)</Label>
                <Input
                  id="weekly-override"
                  type="number"
                  min={1}
                  max={250}
                  placeholder={profile ? `Plan default (${profile.currentWeeklyKm} km)` : '20'}
                  value={weeklyOverride}
                  onChange={(e) => setWeeklyOverride(e.target.value)}
                />
              </div>
              <Button variant="primary" onClick={handleSaveTarget}>
                Save Target
              </Button>
              <Link to="/onboarding">
                <Button variant="outline">Edit Full Assessment</Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Appearance */}
        <Card>
          <CardHeader>
            <CardTitle>Appearance</CardTitle>
            <CardDescription>Switch between Obsidian Dark and Crisp Light mode</CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-4">
            <div className="text-sm text-zinc-600 dark:text-zinc-300">
              Current theme: <span className="font-semibold capitalize">{settings.theme}</span>
            </div>
            <Button
              variant="outline"
              onClick={() => updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })}
            >
              {settings.theme === 'dark' ? (
                <>
                  <Sun className="h-4 w-4" />
                  <span>Switch to Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4" />
                  <span>Switch to Dark</span>
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Persistence & Optional Supabase Sync */}
        <Card>
          <CardHeader>
            <CardTitle>Data Storage &amp; Optional Supabase Sync</CardTitle>
            <CardDescription>
              LocalStorage persistence is active automatically. Connect Supabase via environment variables for optional cloud snapshots.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-zinc-900 dark:text-white">
                  Supabase Integration Status:{' '}
                  <span className={isSupabaseConfigured ? 'text-[#65a30d] dark:text-[#B8FF00]' : 'text-zinc-500'}>
                    {isSupabaseConfigured ? 'Configured' : 'Using LocalStorage Mode'}
                  </span>
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                  {isSupabaseConfigured
                    ? 'Environment keys detected. Sync your athlete snapshot to table paceup_athlete_state.'
                    : 'Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment to enable cloud backup.'}
                </p>
              </div>
              <Button
                variant="outline"
                disabled={!isSupabaseConfigured}
                onClick={handleSupabaseSync}
              >
                <Cloud className="h-4 w-4" />
                <span>Sync Now</span>
              </Button>
            </div>

            {syncMessage && (
              <p className="text-xs text-[#65a30d] dark:text-[#B8FF00] font-medium">{syncMessage}</p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-zinc-200 dark:border-zinc-800">
              <Button variant="outline" onClick={handleExport}>
                <Download className="h-4 w-4" />
                <span>Export JSON Backup</span>
              </Button>

              <Button variant="destructive" onClick={() => setResetModalOpen(true)}>
                <Trash2 className="h-4 w-4" />
                <span>Reset All Local Data</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog
        open={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        title="Reset All PACEUP Data?"
        description="This permanently clears your profile, generated training plan, logged runs, recovery entries, and coach chat history from this browser."
      >
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setResetModalOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              resetAllData();
              setResetModalOpen(false);
            }}
          >
            Confirm Reset
          </Button>
        </div>
      </Dialog>
    </AppShell>
  );
}
