import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth, homeFor } from './lib/auth.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import StudentHome from './pages/StudentHome.jsx';
import CheckIn from './pages/CheckIn.jsx';
import Nudge from './pages/Nudge.jsx';
import Consent from './pages/Consent.jsx';
import HelpNow from './pages/HelpNow.jsx';
import MentorCases from './pages/MentorCases.jsx';
import CaseDetail from './pages/CaseDetail.jsx';
import Admin from './pages/Admin.jsx';

function RequireRole({ role, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/" replace />;
  if (user.role !== role) return <Navigate to={homeFor(user)} replace />;
  return children;
}

export default function App() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/" element={user ? <Navigate to={homeFor(user)} replace /> : <Login />} />
      <Route element={<Layout />}>
        <Route path="/student" element={<RequireRole role="student"><StudentHome /></RequireRole>} />
        <Route path="/student/check-in" element={<RequireRole role="student"><CheckIn /></RequireRole>} />
        <Route path="/student/nudge" element={<RequireRole role="student"><Nudge /></RequireRole>} />
        <Route path="/student/consent" element={<RequireRole role="student"><Consent /></RequireRole>} />
        <Route path="/student/help-now" element={<RequireRole role="student"><HelpNow /></RequireRole>} />
        <Route path="/mentor" element={<RequireRole role="mentor"><MentorCases /></RequireRole>} />
        <Route path="/mentor/cases/:id" element={<RequireRole role="mentor"><CaseDetail /></RequireRole>} />
        <Route path="/admin" element={<RequireRole role="admin"><Admin /></RequireRole>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
