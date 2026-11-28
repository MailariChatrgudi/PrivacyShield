// App.jsx – root component: sets up React Router
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import AppShell from './components/layout/AppShell.jsx';

// Public pages
import Home from './pages/public/Home.jsx';
import Problem from './pages/public/Problem.jsx';
import Solution from './pages/public/Solution.jsx';
import HowItWorks from './pages/public/HowItWorks.jsx';
import Privacy from './pages/public/Privacy.jsx';
import About from './pages/public/About.jsx';

// App pages (auth-required – guards added in Phase 2)
import Login from './pages/app/Login.jsx';
import Register from './pages/app/Register.jsx';
import Consent from './pages/app/Consent.jsx';
import Dashboard from './pages/app/Dashboard.jsx';
import Identifiers from './pages/app/Identifiers.jsx';
import Requests from './pages/app/Requests.jsx';
import History from './pages/app/History.jsx';

// Admin pages
import AdminSources from './pages/admin/Sources.jsx';
import AdminRequests from './pages/admin/Requests.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public site */}
        <Route element={<AppShell />}>
          <Route path="/" element={<Home />} />
          <Route path="/problem" element={<Problem />} />
          <Route path="/solution" element={<Solution />} />
          <Route path="/how-it-works" element={<HowItWorks />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/about" element={<About />} />
          <Route path="/start" element={<Navigate to="/app/register" replace />} />
        </Route>

        {/* App (authenticated) */}
        <Route path="/app/login" element={<Login />} />
        <Route path="/app/register" element={<Register />} />
        <Route path="/app/consent" element={<Consent />} />
        <Route path="/app" element={<Dashboard />} />
        <Route path="/app/identifiers" element={<Identifiers />} />
        <Route path="/app/requests" element={<Requests />} />
        <Route path="/app/history" element={<History />} />

        {/* Admin */}
        <Route path="/admin/sources" element={<AdminSources />} />
        <Route path="/admin/requests" element={<AdminRequests />} />

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
