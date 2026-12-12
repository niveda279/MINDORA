import { lazy, Suspense } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth, HOME_FOR } from './lib/auth.jsx';
import { AppShell } from './components/AppShell.jsx';
import { Spinner } from './components/ui.jsx';
import Home from './home/Home.jsx';
import { Login, Register } from './pages/shared/Auth.jsx';
import NotFound from './pages/shared/NotFound.jsx';

const StudentOverview = lazy(() => import('./pages/student/Overview.jsx'));
const StudentCheckIn = lazy(() => import('./pages/student/CheckIn.jsx'));
const StudentInsights = lazy(() => import('./pages/student/Insights.jsx'));
const StudentSupport = lazy(() => import('./pages/student/Support.jsx'));
const StudentTrends = lazy(() => import('./pages/student/Trends.jsx'));
const StudentJournal = lazy(() => import('./pages/student/Journal.jsx'));
const StudentPrivacy = lazy(() => import('./pages/student/Privacy.jsx'));
const StaffCases = lazy(() => import('./pages/shared/StaffCases.jsx'));
const CaseWorkspace = lazy(() => import('./pages/shared/CaseWorkspace.jsx'));
const Mentees = lazy(() => import('./pages/mentor/Mentees.jsx'));
const Appointments = lazy(() => import('./pages/counsellor/Appointments.jsx'));
const Availability = lazy(() => import('./pages/counsellor/Availability.jsx'));
const AdminInsights = lazy(() => import('./pages/admin/Insights.jsx'));
const AdminStaff = lazy(() => import('./pages/admin/Staff.jsx'));
const AdminSettings = lazy(() => import('./pages/admin/Settings.jsx'));
const AdminAudit = lazy(() => import('./pages/admin/Audit.jsx'));

function RequireRole({ role }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  if (user.role !== role) return <Navigate to={HOME_FOR[user.role]} replace />;
  return (
    <Suspense fallback={<Spinner />}>
      <Outlet />
    </Suspense>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<RequireRole role="student" />}>
        <Route element={<AppShell />}>
          <Route path="/student" element={<StudentOverview />} />
          <Route path="/student/check-in" element={<StudentCheckIn />} />
          <Route path="/student/insights" element={<StudentInsights />} />
          <Route path="/student/support" element={<StudentSupport />} />
          <Route path="/student/trends" element={<StudentTrends />} />
          <Route path="/student/journal" element={<StudentJournal />} />
          <Route path="/student/privacy" element={<StudentPrivacy />} />
        </Route>
      </Route>

      <Route element={<RequireRole role="mentor" />}>
        <Route element={<AppShell />}>
          <Route path="/mentor" element={<StaffCases />} />
          <Route path="/mentor/cases/:id" element={<CaseWorkspace />} />
          <Route path="/mentor/mentees" element={<Mentees />} />
        </Route>
      </Route>

      <Route element={<RequireRole role="counsellor" />}>
        <Route element={<AppShell />}>
          <Route path="/counsellor" element={<StaffCases />} />
          <Route path="/counsellor/cases/:id" element={<CaseWorkspace />} />
          <Route path="/counsellor/appointments" element={<Appointments />} />
          <Route path="/counsellor/availability" element={<Availability />} />
        </Route>
      </Route>

      <Route element={<RequireRole role="admin" />}>
        <Route element={<AppShell />}>
          <Route path="/admin" element={<AdminInsights />} />
          <Route path="/admin/staff" element={<AdminStaff />} />
          <Route path="/admin/settings" element={<AdminSettings />} />
          <Route path="/admin/audit" element={<AdminAudit />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
