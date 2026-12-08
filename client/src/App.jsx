// App.jsx – root component: AuthProvider + React Router with protected/admin guards.
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import ProtectedRoute from './routes/ProtectedRoute.jsx';
import AdminRoute from './routes/AdminRoute.jsx';
import PublicLayout from './pages/public/PublicLayout.jsx';

// Public pages
import Home from './pages/public/Home.jsx';
import Problem from './pages/public/Problem.jsx';
import Solution from './pages/public/Solution.jsx';
import HowItWorks from './pages/public/HowItWorks.jsx';
import Privacy from './pages/public/Privacy.jsx';
import About from './pages/public/About.jsx';

// App pages
import Login from './pages/app/Login.jsx';
import Register from './pages/app/Register.jsx';
import Consent from './pages/app/Consent.jsx';
import Dashboard from './pages/app/Dashboard.jsx';
import Identifiers from './pages/app/Identifiers.jsx';
import Scan from './pages/app/Scan.jsx';
import Requests from './pages/app/Requests.jsx';
import History from './pages/app/History.jsx';

// Admin pages
import AdminSources from './pages/admin/Sources.jsx';
import AdminRequests from './pages/admin/Requests.jsx';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public site */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/problem" element={<Problem />} />
            <Route path="/solution" element={<Solution />} />
            <Route path="/how-it-works" element={<HowItWorks />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/about" element={<About />} />
            <Route path="/start" element={<Navigate to="/app/register" replace />} />
          </Route>

          {/* Auth pages (public) */}
          <Route path="/app/login" element={<Login />} />
          <Route path="/app/register" element={<Register />} />

          {/* Consent (requires login, does not require prior consent) */}
          <Route
            path="/app/consent"
            element={
              <ProtectedRoute>
                <Consent />
              </ProtectedRoute>
            }
          />

          {/* App workspace (requires login + consent) */}
          <Route
            path="/app"
            element={
              <ProtectedRoute requireConsent>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/identifiers"
            element={
              <ProtectedRoute requireConsent>
                <Identifiers />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/scans/:id"
            element={
              <ProtectedRoute requireConsent>
                <Scan />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/requests"
            element={
              <ProtectedRoute requireConsent>
                <Requests />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/history"
            element={
              <ProtectedRoute requireConsent>
                <History />
              </ProtectedRoute>
            }
          />

          {/* Admin pages */}
          <Route
            path="/admin/sources"
            element={
              <AdminRoute>
                <AdminSources />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/requests"
            element={
              <AdminRoute>
                <AdminRequests />
              </AdminRoute>
            }
          />

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
