import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { PaceUpProvider } from './hooks/usePaceUpStore';
import LandingPage from './pages/LandingPage';
import OnboardingPage from './pages/OnboardingPage';
import DashboardPage from './pages/DashboardPage';
import CoachPage from './pages/CoachPage';
import TrainingPlanPage from './pages/TrainingPlanPage';
import CalendarPage from './pages/CalendarPage';
import PaceCalculatorPage from './pages/PaceCalculatorPage';
import ActivityLogPage from './pages/ActivityLogPage';
import AnalyticsPage from './pages/AnalyticsPage';
import RecoveryPage from './pages/RecoveryPage';
import AchievementsPage from './pages/AchievementsPage';
import SettingsPage from './pages/SettingsPage';

export default function App() {
  return (
    <PaceUpProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/coach" element={<CoachPage />} />
          <Route path="/training-plan" element={<TrainingPlanPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/pace-calculator" element={<PaceCalculatorPage />} />
          <Route path="/activity" element={<ActivityLogPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/recovery" element={<RecoveryPage />} />
          <Route path="/achievements" element={<AchievementsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </PaceUpProvider>
  );
}
