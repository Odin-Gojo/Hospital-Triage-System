// frontend/src/app/routes.jsx
import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import RoleShell from '../components/layout/RoleShell';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';

// ─── Public pages (eager-loaded for fast first paint) ─────────────────────────
import Home from '../pages/public/Home';
import Login from '../pages/public/Login';
import Register from '../pages/public/Register';

// ─── Lazy-loaded route chunks ──────────────────────────────────────────────────
// Public
const FindDoctor    = lazy(() => import('../pages/public/FindDoctor'));
const LiveDisplay   = lazy(() => import('../pages/public/LiveDisplay'));
const About         = lazy(() => import('../pages/public/About'));
const Services      = lazy(() => import('../pages/public/Services'));
const Contact       = lazy(() => import('../pages/public/Contact'));

// Patient
const PatientDashboard      = lazy(() => import('../pages/patient/Dashboard'));
const BookToken             = lazy(() => import('../pages/patient/BookToken'));
const LiveQueue             = lazy(() => import('../pages/patient/LiveQueue'));
const QRToken               = lazy(() => import('../pages/patient/QRToken'));
const TokenConfirmation     = lazy(() => import('../pages/patient/TokenConfirmation'));
const PatientNotifications  = lazy(() => import('../pages/patient/Notifications'));
const PatientHistory        = lazy(() => import('../pages/patient/History'));
const PatientProfile        = lazy(() => import('../pages/patient/Profile'));

// Doctor
const DoctorDashboard   = lazy(() => import('../pages/doctor/Dashboard'));
const TodaysQueue       = lazy(() => import('../pages/doctor/TodaysQueue'));
const Consultation      = lazy(() => import('../pages/doctor/Consultation'));
const DoctorSchedule    = lazy(() => import('../pages/doctor/Schedule'));
const DoctorHistory     = lazy(() => import('../pages/doctor/History'));

// Receptionist
const ReceptionistDashboard   = lazy(() => import('../pages/receptionist/Dashboard'));
const WalkInToken             = lazy(() => import('../pages/receptionist/WalkInToken'));
const PatientRegistration     = lazy(() => import('../pages/receptionist/PatientRegistration'));
const CheckIn                 = lazy(() => import('../pages/receptionist/CheckIn'));
const QueueMonitor            = lazy(() => import('../pages/receptionist/QueueMonitor'));

// Admin
const AdminDashboard  = lazy(() => import('../pages/admin/Dashboard'));
const Analytics       = lazy(() => import('../pages/admin/Analytics'));
const Hospitals       = lazy(() => import('../pages/admin/Hospitals'));
const Departments     = lazy(() => import('../pages/admin/Departments'));
const Doctors         = lazy(() => import('../pages/admin/Doctors'));
const Patients        = lazy(() => import('../pages/admin/Patients'));
const Queues          = lazy(() => import('../pages/admin/Queues'));
const Settings        = lazy(() => import('../pages/admin/Settings'));

// ─── Fallback spinner ──────────────────────────────────────────────────────────
function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <LoadingSpinner size="lg" />
    </div>
  );
}

// ─── Route guards ──────────────────────────────────────────────────────────────
/**
 * RequireAuth — redirects to /login when unauthenticated.
 * RequireRole — redirects to the user's own dashboard when role doesn't match.
 */
function RequireAuth({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) return <PageLoader />;
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return children;
}

function RequireRole({ allowed, children }) {
  const { role, loading } = useAuth();
  const dashboardByRole = {
    patient:      '/patient/dashboard',
    doctor:       '/doctor/dashboard',
    receptionist: '/receptionist/dashboard',
    admin:        '/admin/dashboard',
  };

  if (loading) return <PageLoader />;
  if (!allowed.includes(role)) {
    const fallback = dashboardByRole[role] || '/login';
    return <Navigate to={fallback} replace />;
  }
  return children;
}

// ─── Layout wrappers ──────────────────────────────────────────────────────────
/** Public-facing pages: full navbar + footer, no sidebar */
function PublicShell({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1">
        {children}
      </main>
      <Footer />
    </div>
  );
}

/** Auth pages (login / register): minimal chrome */
function AuthShell({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-50 via-teal-50/30 to-slate-100">
      <div className="flex items-center justify-center min-h-screen px-4">
        <div className="w-full">
          {children}
        </div>
      </div>
    </div>
  );
}

// ─── Root component ────────────────────────────────────────────────────────────
export default function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>

        {/* ── Public marketing / info pages ───────────────────────────── */}
        <Route
          path="/"
          element={
            <PublicShell>
              <Home />
            </PublicShell>
          }
        />
        <Route
          path="/find-doctor"
          element={
            <PublicShell>
              <FindDoctor />
            </PublicShell>
          }
        />
        <Route
          path="/live-display/:doctorId"
          element={
            <PublicShell>
              <LiveDisplay />
            </PublicShell>
          }
        />
        {/* Fallback route for live-display without a doctorId */}
        <Route
          path="/live-display"
          element={<Navigate to="/live-display/doc-1" replace />}
        />
        <Route
          path="/about"
          element={
            <PublicShell>
              <About />
            </PublicShell>
          }
        />
        <Route
          path="/services"
          element={
            <PublicShell>
              <Services />
            </PublicShell>
          }
        />
        <Route
          path="/contact"
          element={
            <PublicShell>
              <Contact />
            </PublicShell>
          }
        />

        {/* ── Auth pages ────────────────────────────────────────────────── */}
        <Route
          path="/login"
          element={
            <AuthShell>
              <Login />
            </AuthShell>
          }
        />
        <Route
          path="/register"
          element={
            <AuthShell>
              <Register />
            </AuthShell>
          }
        />

        {/* ── Patient routes ────────────────────────────────────────────── */}
        <Route
          path="/patient/*"
          element={
            <RequireAuth>
              <RequireRole allowed={['patient']}>
                <RoleShell>
                  <Routes>
                    <Route index element={<Navigate to="dashboard" replace />} />
                    <Route path="dashboard" element={<PatientDashboard />} />
                    <Route path="queue/:appointmentId" element={<LiveQueue />} />
                    <Route path="qr/:appointmentId" element={<QRToken />} />
                    <Route path="confirmation/:appointmentId" element={<TokenConfirmation />} />
                    <Route path="notifications" element={<PatientNotifications />} />
                    <Route path="history" element={<PatientHistory />} />
                    <Route path="profile" element={<PatientProfile />} />
                    {/* Catch-all inside patient */}
                    <Route path="*" element={<Navigate to="dashboard" replace />} />
                  </Routes>
                </RoleShell>
              </RequireRole>
            </RequireAuth>
          }
        />

        {/* BookToken is accessible by authenticated patients from public find-doctor page */}
        <Route
          path="/book/:doctorId"
          element={
            <RequireAuth>
              <RequireRole allowed={['patient']}>
                <PublicShell>
                  <BookToken />
                </PublicShell>
              </RequireRole>
            </RequireAuth>
          }
        />

        {/* ── Doctor routes ──────────────────────────────────────────────── */}
        <Route
          path="/doctor/*"
          element={
            <RequireAuth>
              <RequireRole allowed={['doctor']}>
                <RoleShell>
                  <Routes>
                    <Route index element={<Navigate to="dashboard" replace />} />
                    <Route path="dashboard" element={<DoctorDashboard />} />
                    <Route path="queue" element={<TodaysQueue />} />
                    <Route path="consultation/:appointmentId" element={<Consultation />} />
                    <Route path="schedule" element={<DoctorSchedule />} />
                    <Route path="history" element={<DoctorHistory />} />
                    <Route path="*" element={<Navigate to="dashboard" replace />} />
                  </Routes>
                </RoleShell>
              </RequireRole>
            </RequireAuth>
          }
        />

        {/* ── Receptionist routes ────────────────────────────────────────── */}
        <Route
          path="/receptionist/*"
          element={
            <RequireAuth>
              <RequireRole allowed={['receptionist']}>
                <RoleShell>
                  <Routes>
                    <Route index element={<Navigate to="dashboard" replace />} />
                    <Route path="dashboard" element={<ReceptionistDashboard />} />
                    <Route path="walk-in" element={<WalkInToken />} />
                    <Route path="register" element={<PatientRegistration />} />
                    <Route path="check-in" element={<CheckIn />} />
                    <Route path="monitor" element={<QueueMonitor />} />
                    <Route path="*" element={<Navigate to="dashboard" replace />} />
                  </Routes>
                </RoleShell>
              </RequireRole>
            </RequireAuth>
          }
        />

        {/* ── Admin routes ───────────────────────────────────────────────── */}
        <Route
          path="/admin/*"
          element={
            <RequireAuth>
              <RequireRole allowed={['admin']}>
                <RoleShell>
                  <Routes>
                    <Route index element={<Navigate to="dashboard" replace />} />
                    <Route path="dashboard" element={<AdminDashboard />} />
                    <Route path="analytics" element={<Analytics />} />
                    <Route path="hospitals" element={<Hospitals />} />
                    <Route path="departments" element={<Departments />} />
                    <Route path="doctors" element={<Doctors />} />
                    <Route path="patients" element={<Patients />} />
                    <Route path="queues" element={<Queues />} />
                    <Route path="settings" element={<Settings />} />
                    <Route path="*" element={<Navigate to="dashboard" replace />} />
                  </Routes>
                </RoleShell>
              </RequireRole>
            </RequireAuth>
          }
        />

        {/* ── Global 404 / catch-all ─────────────────────────────────────── */}
        <Route
          path="*"
          element={
            <PublicShell>
              <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
                <p className="text-7xl font-bold font-display text-slate-200 mb-4">404</p>
                <h1 className="text-2xl font-bold text-slate-800 mb-2">Page not found</h1>
                <p className="text-slate-500 text-sm mb-6">
                  The page you're looking for doesn't exist or has been moved.
                </p>
                <a
                  href="/"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 transition-colors"
                >
                  Go Home
                </a>
              </div>
            </PublicShell>
          }
        />

      </Routes>
    </Suspense>
  );
}
