import { useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { captureUtmParams, trackEvent } from '@/lib/utm';
import ScrollProgressBar from '@/components/common/ScrollProgressBar';
import CookieBanner from '@/components/common/CookieBanner';
import BackToTopButton from '@/components/common/BackToTopButton';
import FloatingContactButton from '@/components/common/FloatingContactButton';

// Layouts
import DashboardLayout from '@/components/layout/DashboardLayout';

// Public Pages
import LandingPage from '@/pages/LandingPage';
import LoginPage from '@/pages/auth/LoginPage';
import RegisterPage from '@/pages/auth/RegisterPage';
import ForgotPasswordPage from '@/pages/auth/ForgotPasswordPage';
import ResetPasswordPage from '@/pages/auth/ResetPasswordPage';
import PrivacyPolicyPage from '@/pages/PrivacyPolicyPage';
import TermsPage from '@/pages/TermsPage';

// Shared Pages
import ChatPage from '@/pages/ChatPage';
import LeaderboardPage from '@/pages/LeaderboardPage';
import DisputePage from '@/pages/DisputePage';
import NotificationsPage from '@/pages/NotificationsPage';

// Worker Pages
import WorkerDashboard from '@/pages/worker/DashboardPage';
import WorkerProfilePage from '@/pages/worker/ProfilePage';
import WorkerSkillsPage from '@/pages/worker/SkillsPage';
import { AssessmentListPage, TakeAssessmentPage } from '@/pages/worker/AssessmentPages';
import { JobDiscoveryPage, JobDetailPage } from '@/pages/worker/JobPages';
import { WorkerApplicationsPage } from '@/pages/worker/ApplicationsPage';
import ActiveJobsPage from '@/pages/worker/ActiveJobsPage';
import CompletedJobsPage from '@/pages/worker/CompletedJobsPage';
import { ProofOfWorkPage } from '@/pages/worker/ProofOfWorkPage';
import PortfolioPage from '@/pages/worker/PortfolioPage';
import WorkerAnalyticsPage from '@/pages/worker/AnalyticsPage';
import BookmarksPage from '@/pages/worker/BookmarksPage';
import SkillGapPage from '@/pages/worker/SkillGapPage';
import CodeChallengePage from '@/pages/worker/CodeChallengePage';
import WalletEscrowPage from '@/pages/WalletEscrowPage';

// Employer Pages
import EmployerDashboard from '@/pages/employer/DashboardPage';
import EmployerProfilePage from '@/pages/employer/EmployerProfilePage';
import { PostJobPage, EmployerMyJobsPage } from '@/pages/employer/PostJobPage';
import { EmployerApplicationsPage, RecommendedWorkersPage } from '@/pages/employer/ApplicationsPage';
import EmployerActiveProjectsPage from '@/pages/employer/EmployerActiveProjectsPage';
import EmployerAnalyticsPage from '@/pages/employer/AnalyticsPage';

// Admin Pages
import AdminDashboard from '@/pages/admin/DashboardPage';
import { AdminUserManagementPage, AdminSkillManagementPage } from '@/pages/admin/UserManagementPage';
import AdminJobsManagementPage from '@/pages/admin/JobsManagementPage';
import AdminAssessmentsPage from '@/pages/admin/AssessmentsPage';
import AdminReportsPage from '@/pages/admin/ReportsPage';
import AdminDisputesPage from '@/pages/admin/DisputesPage';

// Protected Route Guard
function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="h-8 w-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}

export default function App() {
  const location = useLocation();

  useEffect(() => {
    captureUtmParams();
  }, []);

  useEffect(() => {
    trackEvent('page_view', { search: location.search });
  }, [location.pathname, location.search]);

  return (
    <>
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>
      <ScrollProgressBar />
      <Routes>
      {/* Public Routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
      <Route path="/terms" element={<TermsPage />} />

      {/* Worker Routes */}
      <Route
        path="/worker"
        element={
          <ProtectedRoute allowedRoles={['worker']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<WorkerDashboard />} />
        <Route path="profile" element={<WorkerProfilePage />} />
        <Route path="skills" element={<WorkerSkillsPage />} />
        <Route path="assessments" element={<AssessmentListPage />} />
        <Route path="assessments/:id" element={<TakeAssessmentPage />} />
        <Route path="jobs" element={<JobDiscoveryPage />} />
        <Route path="jobs/:id" element={<JobDetailPage />} />
        <Route path="applications" element={<WorkerApplicationsPage />} />
        <Route path="active-jobs" element={<ActiveJobsPage />} />
        <Route path="completed-jobs" element={<CompletedJobsPage />} />
        <Route path="proof-of-work" element={<ProofOfWorkPage />} />
        <Route path="portfolio" element={<PortfolioPage />} />
        <Route path="analytics" element={<WorkerAnalyticsPage />} />
        <Route path="bookmarks" element={<BookmarksPage />} />
        <Route path="skill-gap" element={<SkillGapPage />} />
        <Route path="code-challenges" element={<CodeChallengePage />} />
        <Route path="wallet" element={<WalletEscrowPage />} />
        <Route path="chat" element={<ChatPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="leaderboard" element={<LeaderboardPage />} />
        <Route path="disputes" element={<DisputePage />} />
      </Route>

      {/* Employer Routes */}
      <Route
        path="/employer"
        element={
          <ProtectedRoute allowedRoles={['employer']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<EmployerDashboard />} />
        <Route path="profile" element={<EmployerProfilePage />} />
        <Route path="post-job" element={<PostJobPage />} />
        <Route path="my-jobs" element={<EmployerMyJobsPage />} />
        <Route path="applications" element={<EmployerApplicationsPage />} />
        <Route path="active-projects" element={<EmployerActiveProjectsPage />} />
        <Route path="recommended-workers" element={<RecommendedWorkersPage />} />
        <Route path="wallet" element={<WalletEscrowPage />} />
        <Route path="analytics" element={<EmployerAnalyticsPage />} />
        <Route path="chat" element={<ChatPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="leaderboard" element={<LeaderboardPage />} />
        <Route path="disputes" element={<DisputePage />} />
      </Route>

      {/* Admin Routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="users" element={<AdminUserManagementPage />} />
        <Route path="jobs" element={<AdminJobsManagementPage />} />
        <Route path="skills" element={<AdminSkillManagementPage />} />
        <Route path="assessments" element={<AdminAssessmentsPage />} />
        <Route path="reports" element={<AdminReportsPage />} />
        <Route path="disputes" element={<AdminDisputesPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="leaderboard" element={<LeaderboardPage />} />
      </Route>

      {/* Top-level notifications route */}
      <Route
        path="/notifications"
        element={
          <ProtectedRoute allowedRoles={['worker', 'employer', 'admin']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<NotificationsPage />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
      <CookieBanner />
      <BackToTopButton />
      <FloatingContactButton />
    </>
  );
}
