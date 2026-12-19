import { Suspense, lazy, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { captureUtmParams, trackEvent } from '@/lib/utm';
import ScrollProgressBar from '@/components/common/ScrollProgressBar';
import CookieBanner from '@/components/common/CookieBanner';
import BackToTopButton from '@/components/common/BackToTopButton';
import FloatingContactButton from '@/components/common/FloatingContactButton';

// Layouts & Primary Landing
import DashboardLayout from '@/components/layout/DashboardLayout';
import LandingPage from '@/pages/LandingPage';

const lazyNamed = (loader, exportName) =>
  lazy(() => loader().then((module) => ({ default: module[exportName] })));

// Public Pages
const LoginPage = lazy(() => import('@/pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('@/pages/auth/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('@/pages/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('@/pages/auth/ResetPasswordPage'));
const PrivacyPolicyPage = lazy(() => import('@/pages/PrivacyPolicyPage'));
const TermsPage = lazy(() => import('@/pages/TermsPage'));
const PublicWorkerProfilePage = lazy(() => import('@/pages/PublicWorkerProfilePage'));
const PublicEmployerProfilePage = lazy(() => import('@/pages/PublicEmployerProfilePage'));
const VerifyCertificatePage = lazy(() => import('@/pages/VerifyCertificatePage'));
const PublicBrowseJobsPage = lazy(() => import('@/pages/PublicBrowseJobsPage'));
const PublicTalentPage = lazy(() => import('@/pages/PublicTalentPage'));
const OAuthCallbackPage = lazy(() => import('@/pages/auth/OAuthCallbackPage'));

// Shared Pages
const ChatPage = lazy(() => import('@/pages/ChatPage'));
const LeaderboardPage = lazy(() => import('@/pages/LeaderboardPage'));
const DisputePage = lazy(() => import('@/pages/DisputePage'));
const NotificationsPage = lazy(() => import('@/pages/NotificationsPage'));
const WalletEscrowPage = lazy(() => import('@/pages/WalletEscrowPage'));
const SettingsPage = lazy(() => import('@/pages/SettingsPage'));
const InterviewsPage = lazy(() => import('@/pages/InterviewsPage'));

// Worker Pages
const WorkerDashboard = lazy(() => import('@/pages/worker/DashboardPage'));
const WorkerProfilePage = lazy(() => import('@/pages/worker/ProfilePage'));
const WorkerSkillsPage = lazy(() => import('@/pages/worker/SkillsPage'));
const AssessmentListPage = lazyNamed(() => import('@/pages/worker/AssessmentPages'), 'AssessmentListPage');
const TakeAssessmentPage = lazyNamed(() => import('@/pages/worker/AssessmentPages'), 'TakeAssessmentPage');
const JobDiscoveryPage = lazyNamed(() => import('@/pages/worker/JobPages'), 'JobDiscoveryPage');
const JobDetailPage = lazyNamed(() => import('@/pages/worker/JobPages'), 'JobDetailPage');
const WorkerApplicationsPage = lazyNamed(() => import('@/pages/worker/ApplicationsPage'), 'WorkerApplicationsPage');
const ActiveJobsPage = lazy(() => import('@/pages/worker/ActiveJobsPage'));
const CompletedJobsPage = lazy(() => import('@/pages/worker/CompletedJobsPage'));
const ProofOfWorkPage = lazyNamed(() => import('@/pages/worker/ProofOfWorkPage'), 'ProofOfWorkPage');
const PortfolioPage = lazy(() => import('@/pages/worker/PortfolioPage'));
const WorkerAnalyticsPage = lazy(() => import('@/pages/worker/AnalyticsPage'));
const BookmarksPage = lazy(() => import('@/pages/worker/BookmarksPage'));
const SkillGapPage = lazy(() => import('@/pages/worker/SkillGapPage'));
const CodeChallengePage = lazy(() => import('@/pages/worker/CodeChallengePage'));

// Employer Pages
const EmployerDashboard = lazy(() => import('@/pages/employer/DashboardPage'));
const EmployerProfilePage = lazy(() => import('@/pages/employer/EmployerProfilePage'));
const PostJobPage = lazyNamed(() => import('@/pages/employer/PostJobPage'), 'PostJobPage');
const EmployerMyJobsPage = lazyNamed(() => import('@/pages/employer/PostJobPage'), 'EmployerMyJobsPage');
const EmployerApplicationsPage = lazyNamed(() => import('@/pages/employer/ApplicationsPage'), 'EmployerApplicationsPage');
const RecommendedWorkersPage = lazyNamed(() => import('@/pages/employer/ApplicationsPage'), 'RecommendedWorkersPage');
const EmployerActiveProjectsPage = lazy(() => import('@/pages/employer/EmployerActiveProjectsPage'));
const EmployerAnalyticsPage = lazy(() => import('@/pages/employer/AnalyticsPage'));

// Admin Pages
const AdminDashboard = lazy(() => import('@/pages/admin/DashboardPage'));
const AdminUserManagementPage = lazyNamed(() => import('@/pages/admin/UserManagementPage'), 'AdminUserManagementPage');
const AdminSkillManagementPage = lazyNamed(() => import('@/pages/admin/UserManagementPage'), 'AdminSkillManagementPage');
const AdminJobsManagementPage = lazy(() => import('@/pages/admin/JobsManagementPage'));
const AdminAssessmentsPage = lazy(() => import('@/pages/admin/AssessmentsPage'));
const AdminReportsPage = lazy(() => import('@/pages/admin/ReportsPage'));
const AdminDisputesPage = lazy(() => import('@/pages/admin/DisputesPage'));
const AdminAuditLogPage = lazy(() => import('@/pages/admin/AuditLogPage'));

function RouteLoader() {
  return (
    <div className="flex items-center justify-center min-h-[50vh]">
      <div className="h-8 w-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
    </div>
  );
}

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
      <Suspense fallback={<RouteLoader />}>
        <Routes>
      {/* Public Routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/auth/callback" element={<OAuthCallbackPage />} />
      <Route path="/workers/:id" element={<PublicWorkerProfilePage />} />
      <Route path="/employers/:id" element={<PublicEmployerProfilePage />} />
      <Route path="/verify/:certificateId" element={<VerifyCertificatePage />} />
      <Route path="/jobs" element={<PublicBrowseJobsPage />} />
      <Route path="/talent" element={<PublicTalentPage />} />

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
        <Route path="audit-logs" element={<AdminAuditLogPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="leaderboard" element={<LeaderboardPage />} />
      </Route>

      {/* Top-level notifications & settings routes */}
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
      <Route
        path="/settings"
        element={
          <ProtectedRoute allowedRoles={['worker', 'employer', 'admin']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<SettingsPage />} />
      </Route>
      <Route
        path="/interviews"
        element={
          <ProtectedRoute allowedRoles={['worker', 'employer']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<InterviewsPage />} />
      </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </Suspense>
      <CookieBanner />
      <BackToTopButton />
      <FloatingContactButton />
    </>
  );
}
