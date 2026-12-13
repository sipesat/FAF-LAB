import { Link } from 'react-router-dom';
import { ArrowRight, Check, Moon, Sun } from 'lucide-react';
import { usePaceUpStore } from '../hooks/usePaceUpStore';
import { APP_ASSETS } from '../lib/assets';
import { Button } from '../components/ui/button';

export default function LandingPage() {
  const { profile, settings, updateSettings } = usePaceUpStore();

  const toggleTheme = () => {
    updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' });
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#0B0D0F] text-zinc-900 dark:text-zinc-100">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-zinc-200 dark:border-zinc-800/80 bg-white/90 dark:bg-[#0B0D0F]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="font-display text-2xl font-bold tracking-tight text-zinc-900 dark:text-white whitespace-nowrap shrink-0"
          >
            PACE<span className="text-[#65a30d] dark:text-[#B8FF00]">UP</span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-600 dark:text-zinc-300">
            <a href="#features" className="hover:text-zinc-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-zinc-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <Link to="/pace-calculator" className="hover:text-zinc-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Pace Calculator
            </Link>
            <Link to="/dashboard" className="hover:text-zinc-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Dashboard
            </Link>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <Link to={profile ? '/dashboard' : '/onboarding'}>
              <Button size="sm" variant="primary">
                <span>{profile ? 'Open Dashboard' : 'Start Your Running Journey'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 lg:pt-16 lg:pb-24">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between gap-8 py-2">
            <div className="space-y-6">
              <p className="text-xs font-medium tracking-wider text-zinc-500 dark:text-zinc-400">
                Personal Running Coach · Adaptive Training · Pace Intelligence
              </p>
              <h1
                className="font-display font-bold tracking-tight text-zinc-950 dark:text-white leading-[0.98] text-balance"
                style={{ fontSize: 'clamp(2.5rem, 5vw, 4.5rem)' }}
              >
                Your Journey. Your Pace. Your Progress.
              </h1>
              <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-300 leading-relaxed max-w-xl">
                PACEUP builds structured, progressive running plans around your schedule, computes exact training pace zones, logs every kilometer, and pairs real performance analytics with an interactive digital running coach.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link to="/onboarding">
                  <Button size="lg" variant="primary">
                    <span>Start Your Running Journey</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/dashboard">
                  <Button size="lg" variant="outline">
                    <span>Go to Dashboard</span>
                  </Button>
                </Link>
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label="Switch color theme"
                  className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  {settings.theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-6 pt-8 border-t border-zinc-200 dark:border-zinc-800">
              <div>
                <p className="font-display text-3xl font-bold text-zinc-900 dark:text-white tabular-nums">8</p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">Workout disciplines</p>
              </div>
              <div>
                <p className="font-display text-3xl font-bold text-zinc-900 dark:text-white tabular-nums">5</p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">Calibrated pace zones</p>
              </div>
              <div>
                <p className="font-display text-3xl font-bold text-zinc-900 dark:text-white tabular-nums">4–16</p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">Week periodized blocks</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[340px] lg:min-h-[480px] rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-900">
              <img
                src={APP_ASSETS.heroRunnerTrack}
                alt="Marathon runner sprinting along a waterfront path at sunrise"
                referrerPolicy="no-referrer"
                className="w-full h-full lg:h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              <div className="absolute bottom-6 left-6 right-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-white">
                <div>
                  <p className="text-xs text-zinc-300">Structured Block Preview</p>
                  <p className="text-lg font-semibold mt-0.5">Threshold Tempo · 8.5 km</p>
                </div>
                <p className="font-mono-tabular text-sm text-[#B8FF00] font-medium">
                  04:45–04:58 /km · RPE 7/10
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Dashboard Preview Band */}
      <section className="border-y border-zinc-200 dark:border-zinc-800/80 bg-zinc-50 dark:bg-[#0F1215] py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-medium text-[#65a30d] dark:text-[#B8FF00]">
              Built for Real Training Cycles
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-zinc-950 dark:text-white mt-2 text-balance">
              Everything required to plan, execute, and analyze every training block
            </h2>
          </div>

          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13161A] p-6 sm:p-8">
            <div className="grid md:grid-cols-4 gap-6 pb-8 border-b border-zinc-200 dark:border-zinc-800">
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Training Blocks</p>
                <p className="font-display text-2xl font-bold mt-1 text-zinc-900 dark:text-white">Base · Build · Taper</p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">10% weekly progression guardrails</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Pace Intelligence</p>
                <p className="font-mono-tabular text-2xl font-bold mt-1 text-zinc-900 dark:text-white">Riegel + Zones</p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">5K, 10K, Half &amp; Marathon splits</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Coach Feedback</p>
                <p className="font-display text-2xl font-bold mt-1 text-zinc-900 dark:text-white">Adaptive &amp; Safe</p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">Reads your real logs &amp; recovery</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Persistence</p>
                <p className="font-display text-2xl font-bold mt-1 text-zinc-900 dark:text-white">Instant Local + Cloud</p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">LocalStorage ready, optional Supabase</p>
              </div>
            </div>

            <div className="grid lg:grid-cols-12 gap-8 pt-8 items-center">
              <div className="lg:col-span-7 space-y-4">
                <h3 className="text-xl font-semibold text-zinc-900 dark:text-white">
                  Sample Weekly Structure Generated From Your Assessment
                </h3>
                <div className="divide-y divide-zinc-200 dark:divide-zinc-800 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
                  {[
                    { day: 'Tue', name: 'Aerobic Base Easy Run', dist: '6.0 km', pace: '05:45–06:05 /km', zone: 'Easy' },
                    { day: 'Thu', name: 'Lactate Threshold Tempo', dist: '7.5 km', pace: '04:50–05:02 /km', zone: 'Threshold' },
                    { day: 'Sat', name: 'Active Shakeout Recovery', dist: '4.0 km', pace: '06:15–06:40 /km', zone: 'Recovery' },
                    { day: 'Sun', name: 'Weekend Endurance Long Run', dist: '12.0 km', pace: '05:25–05:45 /km', zone: 'Aerobic' },
                  ].map((row) => (
                    <div
                      key={row.day}
                      className="flex flex-wrap items-center justify-between gap-4 px-4 py-3 text-sm bg-white dark:bg-[#0F1215]"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <span className="font-mono-tabular text-xs font-semibold text-zinc-500 w-8">{row.day}</span>
                        <span className="font-medium text-zinc-900 dark:text-white truncate">{row.name}</span>
                      </div>
                      <div className="flex items-center gap-4 text-xs font-mono-tabular text-zinc-600 dark:text-zinc-300">
                        <span>{row.dist}</span>
                        <span aria-hidden="true">·</span>
                        <span>{row.pace}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#0ea5e9] font-sans font-medium">{row.zone}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-800 aspect-[4/3] bg-zinc-900">
                  <img
                    src={APP_ASSETS.featureCoachWorkout}
                    alt="Distance runner checking pace on GPS watch during dawn training"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Features Asymmetric Grid */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
        <div className="max-w-2xl mb-12">
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-zinc-950 dark:text-white text-balance">
            Core Capabilities Built for Everyday &amp; Competitive Runners
          </h2>
          <p className="text-zinc-600 dark:text-zinc-400 mt-3">
            Every tool inside PACEUP reads from your actual logged runs, recovery check-ins, and target race timeline.
          </p>
        </div>

        <div className="grid md:grid-cols-12 gap-6">
          <div className="md:col-span-7 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13161A] p-7 flex flex-col justify-between gap-6">
            <div>
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">01. Personalized Training Generator</p>
              <h3 className="text-xl font-semibold text-zinc-900 dark:text-white mt-2">
                Progressive Periodization With Recovery Weeks
              </h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-2 leading-relaxed">
                Generates 4 to 16-week schedules across Easy Runs, Long Runs, Tempo, Intervals, Fartlek, Recovery, Race Simulations, and Rest Days — complete with warm-up, cool-down, and target pace bands.
              </p>
            </div>
            <div className="flex items-center justify-between pt-4 border-t border-zinc-200 dark:border-zinc-800 text-sm">
              <span className="text-zinc-500 dark:text-zinc-400">Adapts to 2–7 running days/week</span>
              <Link to="/training-plan" className="font-medium text-zinc-900 dark:text-[#B8FF00] hover:underline whitespace-nowrap">
                View Planner →
              </Link>
            </div>
          </div>

          <div className="md:col-span-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13161A] p-7 flex flex-col justify-between gap-6">
            <div>
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">02. AI Running Coach</p>
              <h3 className="text-xl font-semibold text-zinc-900 dark:text-white mt-2">
                Daily Guidance &amp; Injury-Safe Guardrails
              </h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-2 leading-relaxed">
                Ask for daily workout briefs, pace zone explanations, or fatigue adjustments. Automatically flags pain symptoms and advises medical evaluation instead of pushing through injury.
              </p>
            </div>
            <div className="flex items-center justify-between pt-4 border-t border-zinc-200 dark:border-zinc-800 text-sm">
              <span className="text-zinc-500 dark:text-zinc-400">Server-side AI + Rule-Based Engine</span>
              <Link to="/coach" className="font-medium text-zinc-900 dark:text-[#B8FF00] hover:underline whitespace-nowrap">
                Ask Coach →
              </Link>
            </div>
          </div>

          <div className="md:col-span-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden bg-zinc-900 aspect-[4/3] md:aspect-auto">
            <img
              src={APP_ASSETS.featureRecoveryStretch}
              alt="Runner stretching on concrete stadium steps after morning session"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="md:col-span-7 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13161A] p-7 flex flex-col justify-between gap-6">
            <div>
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">03. Analytics, Recovery &amp; Pace Tools</p>
              <h3 className="text-xl font-semibold text-zinc-900 dark:text-white mt-2">
                Track Every Mile, Sleep Check-In, and Race Prediction
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-zinc-600 dark:text-zinc-300">
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 text-[#65a30d] dark:text-[#B8FF00] shrink-0" />
                  <span>Automatic pace computation, edit/delete history, and distance filters (7d to 1y)</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 text-[#65a30d] dark:text-[#B8FF00] shrink-0" />
                  <span>Riegel race-time projections for 5K, 10K, Half Marathon, and Marathon</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 text-[#65a30d] dark:text-[#B8FF00] shrink-0" />
                  <span>Sleep, soreness, and fatigue readiness tracking with non-medical recovery cues</span>
                </li>
              </ul>
            </div>
            <div className="flex flex-wrap gap-4 pt-4 border-t border-zinc-200 dark:border-zinc-800 text-sm">
              <Link to="/analytics" className="font-medium text-zinc-900 dark:text-[#B8FF00] hover:underline">
                Explore Analytics →
              </Link>
              <Link to="/pace-calculator" className="font-medium text-zinc-700 dark:text-zinc-300 hover:underline">
                Open Pace Calculator →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-t border-zinc-200 dark:border-zinc-800/80 bg-zinc-50 dark:bg-[#0F1215] py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-zinc-950 dark:text-white text-balance">
              From First Assessment to Race Morning in Three Steps
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                step: '01. Complete Running Assessment',
                detail:
                  'Share your running background, weekly availability, current mileage, optional 5K/10K personal bests, and your primary goal.',
              },
              {
                step: '02. Train With Your Custom Plan',
                detail:
                  'Follow calendar-mapped workouts with exact pace ranges, structured warm-ups, recovery weeks, and one-click session completion.',
              },
              {
                step: '03. Log Runs & Adapt With Coach',
                detail:
                  'Record completed runs and sleep/soreness logs. Watch weekly volume charts, personal bests, XP achievements, and coach advice update immediately.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13161A] p-6"
              >
                <h3 className="text-base font-semibold text-zinc-900 dark:text-white">{item.step}</h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-2.5 leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-950 text-white p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <h3 className="font-display text-3xl font-bold tracking-tight">Ready to build consistent miles?</h3>
              <p className="text-zinc-400 text-sm mt-1.5 max-w-xl">
                Takes two minutes to configure your athlete profile and generate your complete training block.
              </p>
            </div>
            <Link to="/onboarding">
              <Button size="lg" variant="primary">
                <span>Start Your Running Journey</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-zinc-200 dark:border-zinc-800/80 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500 dark:text-zinc-400">
          <p className="font-medium text-zinc-900 dark:text-white">PACEUP — Personal Running Coach</p>
          <div className="flex flex-wrap items-center gap-6">
            <Link to="/dashboard" className="hover:text-zinc-900 dark:hover:text-white">Dashboard</Link>
            <Link to="/training-plan" className="hover:text-zinc-900 dark:hover:text-white">Training Plan</Link>
            <Link to="/pace-calculator" className="hover:text-zinc-900 dark:hover:text-white">Pace Calculator</Link>
            <Link to="/coach" className="hover:text-zinc-900 dark:hover:text-white">AI Coach</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
