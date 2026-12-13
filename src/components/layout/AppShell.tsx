import React, { useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import {
  Activity,
  Award,
  BarChart3,
  Bot,
  CalendarDays,
  ClipboardList,
  Gauge,
  HeartPulse,
  LayoutDashboard,
  Menu,
  Moon,
  Plus,
  Settings,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import { usePaceUpStore } from '../../hooks/usePaceUpStore';
import { APP_ASSETS } from '../../lib/assets';
import { cn } from '../../lib/utils';
import { Button } from '../ui/button';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/coach', label: 'AI Coach', icon: Bot },
  { to: '/training-plan', label: 'Training Plan', icon: ClipboardList },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/activity', label: 'Running Log', icon: Activity },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/pace-calculator', label: 'Pace Calc', icon: Gauge },
  { to: '/recovery', label: 'Recovery', icon: HeartPulse },
  { to: '/achievements', label: 'Achievements', icon: Award },
  { to: '/onboarding', label: 'Assessment', icon: SlidersHorizontal },
  { to: '/settings', label: 'Settings', icon: Settings },
] as const;

const MOBILE_PRIMARY_TABS = [
  { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/training-plan', label: 'Plan', icon: ClipboardList },
  { to: '/activity', label: 'Log', icon: Activity },
  { to: '/coach', label: 'Coach', icon: Bot },
] as const;

export function AppShell({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { profile, settings, updateSettings, gamification } = usePaceUpStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  const toggleTheme = () => {
    updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' });
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-[#0B0D0F] text-zinc-900 dark:text-zinc-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-[#0F1215]">
        <div className="h-16 px-6 flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800/80">
          <Link
            to="/"
            className="font-display text-2xl font-bold tracking-tight text-zinc-900 dark:text-white whitespace-nowrap shrink-0"
          >
            PACE<span className="text-[#65a30d] dark:text-[#B8FF00]">UP</span>
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Primary sidebar">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap',
                    isActive
                      ? 'bg-zinc-900 text-white dark:bg-[#B8FF00] dark:text-zinc-950 font-semibold'
                      : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/70 hover:text-zinc-900 dark:hover:text-white'
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-zinc-200 dark:border-zinc-800/80">
          <Link
            to="/settings"
            className="flex items-center gap-3 rounded-xl p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800/60 transition-colors"
          >
            <img
              src={APP_ASSETS.runnerAvatarDefault}
              alt={profile?.name || 'Runner profile'}
              referrerPolicy="no-referrer"
              className="h-9 w-9 rounded-full object-cover bg-zinc-200 dark:bg-zinc-800 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-zinc-900 dark:text-white truncate">
                {profile?.name || 'Guest Runner'}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate tabular-nums">
                Level {gamification.level} · {gamification.totalXp} XP
              </p>
            </div>
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0 pb-20 lg:pb-0">
        <header className="sticky top-0 z-30 h-14 bg-white/90 dark:bg-[#0B0D0F]/90 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/"
              className="lg:hidden font-display text-xl font-bold tracking-tight text-zinc-900 dark:text-white whitespace-nowrap shrink-0"
            >
              PACE<span className="text-[#65a30d] dark:text-[#B8FF00]">UP</span>
            </Link>
            <span className="lg:hidden text-zinc-300 dark:text-zinc-700" aria-hidden="true">/</span>
            <h1 className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-white truncate">
              {title}
            </h1>
            {subtitle && (
              <span className="hidden md:inline text-xs text-zinc-500 dark:text-zinc-400 truncate">
                · {subtitle}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {action}
            {location.pathname !== '/activity' && (
              <Link to="/activity">
                <Button size="sm" variant="primary" className="hidden sm:inline-flex">
                  <Plus className="h-3.5 w-3.5" />
                  <span>Log Run</span>
                </Button>
              </Link>
            )}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              {settings.theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-white/95 dark:bg-[#0F1215]/95 backdrop-blur-md border-t border-zinc-200 dark:border-zinc-800 grid grid-cols-5 items-center px-1"
      >
        {MOBILE_PRIMARY_TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center gap-1 min-h-[44px] rounded-lg text-[11px] font-medium transition-colors',
                  isActive
                    ? 'text-[#65a30d] dark:text-[#B8FF00]'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                )
              }
            >
              <Icon className="h-4 w-4" />
              <span className="whitespace-nowrap">{tab.label}</span>
            </NavLink>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center justify-center gap-1 min-h-[44px] rounded-lg text-[11px] font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
        >
          <Menu className="h-4 w-4" />
          <span className="whitespace-nowrap">More</span>
        </button>
      </nav>

      {/* Mobile Full Route Drawer */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex flex-col justify-end"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="bg-white dark:bg-[#13161A] border-t border-zinc-200 dark:border-zinc-800 rounded-t-2xl p-5 max-h-[82vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-zinc-200 dark:border-zinc-800">
              <span className="font-semibold text-base text-zinc-900 dark:text-white">All Sections</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="h-10 w-10 inline-flex items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-4">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2.5 px-3.5 py-3 rounded-xl text-sm font-medium border transition-colors min-h-[44px]',
                        isActive
                          ? 'border-[#B8FF00] bg-[#B8FF00]/10 text-zinc-900 dark:text-[#B8FF00]'
                          : 'border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300'
                      )
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
