import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { createBrowserRouter, Navigate, Outlet, RouterProvider } from 'react-router-dom';
import { CrashForDemo, ErrorScreen, RouteError } from './components/ErrorScreen';
import { HelpContent } from './components/HelpSheet';
import { LearnerLayout } from './components/Layout';
import { PageTitle, Spinner, ToastHost } from './components/ui';
import { hydrateLearner } from './lib/learner';
import { startSync } from './lib/sync';
import { FONT_SIZES, useApp } from './store/app';
import { isStaffRole, useAuth } from './store/auth';
import Ask from './pages/learner/Ask';
import { Age, Under18 } from './pages/learner/Age';
import { Login, Register } from './pages/learner/Auth';
import CentreDetail from './pages/learner/CentreDetail';
import Centres from './pages/learner/Centres';
import Consent from './pages/learner/Consent';
import Home from './pages/learner/Home';
import Intake from './pages/learner/Intake';
import Learn from './pages/learner/Learn';
import Pathway from './pages/learner/Pathway';
import Plan from './pages/learner/Plan';
import Privacy from './pages/learner/Privacy';
import Progress from './pages/learner/Progress';
import Referral from './pages/learner/Referral';
import Speak from './pages/learner/Speak';
import Start from './pages/learner/Start';
import Summary from './pages/learner/Summary';
import Welcome from './pages/learner/Welcome';

// staff & admin panels are split out so learners on mobile data never download them
const StaffLayout = lazy(() => import('./pages/staff/StaffLayout'));
const StaffLogin = lazy(() => import('./pages/staff/StaffLogin'));
const FacHome = lazy(() => import('./pages/staff/FacHome'));
const FacLearner = lazy(() => import('./pages/staff/FacLearner'));
const FacNewLearner = lazy(() => import('./pages/staff/FacNewLearner'));
const FacSuggest = lazy(() => import('./pages/staff/FacSuggest'));
const AdminDashboard = lazy(() => import('./pages/admin/Dashboard'));
const AdminCentres = lazy(() => import('./pages/admin/Centres'));
const AdminCentreEdit = lazy(() => import('./pages/admin/CentreEdit'));
const AdminQuality = lazy(() => import('./pages/admin/Quality'));
const AdminUsers = lazy(() => import('./pages/admin/Users'));
const AdminFaq = lazy(() => import('./pages/admin/Faq'));
const AdminRules = lazy(() => import('./pages/admin/Rules'));
const AdminAudit = lazy(() => import('./pages/admin/Audit'));
const AdminUnanswered = lazy(() => import('./pages/admin/Unanswered'));
const AdminReports = lazy(() => import('./pages/admin/Reports'));

function Guard({ admin, children }: { admin?: boolean; children: ReactNode }) {
  const { ready, role } = useAuth();
  if (!ready) return <Spinner />;
  if (!isStaffRole(role)) return <Navigate to="/staff/login" replace />;
  if (admin && role !== 'admin') return <Navigate to="/f" replace />;
  return <>{children}</>;
}

const S = (el: ReactNode) => <Suspense fallback={<Spinner />}>{el}</Suspense>;

const router = createBrowserRouter([
  {
    element: <LearnerLayout />,
    errorElement: <RouteError />,
    children: [
      { path: '/', element: <Welcome /> },
      { path: '/consent', element: <Consent /> },
      { path: '/age', element: <Age /> },
      { path: '/under18', element: <Under18 /> },
      { path: '/start', element: <Start /> },
      { path: '/speak', element: <Speak /> },
      { path: '/intake/:key', element: <Intake /> },
      { path: '/summary', element: <Summary /> },
      { path: '/pathway', element: <Pathway /> },
      { path: '/ask', element: <Ask /> },
      { path: '/plan', element: <Plan /> },
      { path: '/centres', element: <Centres /> },
      { path: '/centres/:id', element: <CentreDetail /> },
      { path: '/referral/:id', element: <Referral /> },
      { path: '/progress', element: <Progress /> },
      { path: '/learn', element: <Learn /> },
      { path: '/home', element: <Home /> },
      { path: '/privacy', element: <Privacy /> },
      { path: '/login', element: <Login /> },
      { path: '/register', element: <Register /> },
      { path: '/error-demo', element: <CrashForDemo /> },
      { path: '/help', element: <div className="space-y-3"><PageTitle>🤝 مدد لیں</PageTitle><HelpContent /></div> },
    ],
  },
  { path: '/staff/login', element: S(<StaffLogin />), errorElement: <RouteError /> },
  {
    element: S(<Guard><StaffLayout><Outlet /></StaffLayout></Guard>),
    errorElement: <RouteError />,
    children: [
      { path: '/f', element: S(<FacHome />) },
      { path: '/f/new', element: S(<FacNewLearner />) },
      { path: '/f/learner/:id', element: S(<FacLearner />) },
      { path: '/f/suggest', element: S(<FacSuggest />) },
    ],
  },
  {
    element: S(<Guard admin><StaffLayout><Outlet /></StaffLayout></Guard>),
    errorElement: <RouteError />,
    children: [
      { path: '/admin', element: S(<AdminDashboard />) },
      { path: '/admin/centres', element: S(<AdminCentres />) },
      { path: '/admin/centres/:id', element: S(<AdminCentreEdit />) },
      { path: '/admin/quality', element: S(<AdminQuality />) },
      { path: '/admin/users', element: S(<AdminUsers />) },
      { path: '/admin/faq', element: S(<AdminFaq />) },
      { path: '/admin/rules', element: S(<AdminRules />) },
      { path: '/admin/audit', element: S(<AdminAudit />) },
      { path: '/admin/unanswered', element: S(<AdminUnanswered />) },
      { path: '/admin/reports', element: S(<AdminReports />) },
    ],
  },
  { path: '*', element: <ErrorScreen kind="notfound" />, errorElement: <RouteError /> },
]);

export default function App() {
  const fontStep = useApp((s) => s.fontStep);
  const { ready, role, userId } = useAuth();

  useEffect(() => {
    document.documentElement.style.setProperty('--tb-font', `${FONT_SIZES[fontStep] ?? 18}px`);
  }, [fontStep]);

  useEffect(() => {
    void useAuth.getState().init();
    startSync();
  }, []);

  // a learner who is already signed in on this device: make sure her data is loaded
  useEffect(() => {
    if (!ready || role !== 'learner' || !userId) return;
    const st = useApp.getState();
    if (st.mode !== 'learner' || st.learnerId !== userId) void hydrateLearner(userId, 'learner');
  }, [ready, role, userId]);

  return (
    <>
      <RouterProvider router={router} />
      <ToastHost />
    </>
  );
}
