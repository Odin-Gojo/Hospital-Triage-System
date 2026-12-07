// frontend/src/pages/public/Login.jsx
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import ErrorBanner from '../../components/common/ErrorBanner';
import { Lock, Mail, Activity, Sparkles, User, Stethoscope, ClipboardList, Shield } from 'lucide-react';

export default function Login() {
  const { login, switchRole, isMockMode, sessionExpiredMessage, clearSessionExpiredMessage } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (sessionExpiredMessage) {
      setError(sessionExpiredMessage);
      clearSessionExpiredMessage();
    }
  }, [sessionExpiredMessage, clearSessionExpiredMessage]);

  const routeUser = (role) => {
    if (role === 'doctor') navigate('/doctor/dashboard');
    else if (role === 'receptionist') navigate('/receptionist/dashboard');
    else if (role === 'admin') navigate('/admin/dashboard');
    else navigate('/patient/dashboard');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      setLoading(true);
      const user = await login({ email, password });
      routeUser(user.role);
    } catch (err) {
      setError(err.message || 'Login failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoRole = async (roleKey, targetPath) => {
    if (!switchRole) return;
    await switchRole(roleKey);
    navigate(targetPath);
  };

  return (
    <div className="max-w-md mx-auto my-12 text-left">
      <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm">
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-2xl bg-teal-600 text-white flex items-center justify-center mx-auto mb-3 shadow-md shadow-teal-600/20">
            <Activity className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold font-display text-slate-900">
            Welcome to SmartHospital
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Sign in to manage your appointments, live queues, or clinical workflows.
          </p>
        </div>

        {error && <ErrorBanner error={error} className="mb-5" />}

        {isMockMode && switchRole && (
          <div className="mb-6 p-4 rounded-2xl bg-slate-50 border border-slate-100">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-800 font-mono mb-2.5">
              <Sparkles className="w-3.5 h-3.5 text-teal-600" />
              <span>Fast Demo Logins (Mock Mode)</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleQuickDemoRole('patient', '/patient/dashboard')}
                className="p-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white hover:bg-teal-50 hover:border-teal-300 text-slate-800 transition-colors flex items-center gap-2"
              >
                <User className="w-3.5 h-3.5 text-teal-600" />
                <span>Patient (John)</span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemoRole('doctor', '/doctor/dashboard')}
                className="p-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white hover:bg-violet-50 hover:border-violet-300 text-slate-800 transition-colors flex items-center gap-2"
              >
                <Stethoscope className="w-3.5 h-3.5 text-violet-600" />
                <span>Doctor (Dr. Chen)</span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemoRole('receptionist', '/receptionist/dashboard')}
                className="p-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white hover:bg-blue-50 hover:border-blue-300 text-slate-800 transition-colors flex items-center gap-2"
              >
                <ClipboardList className="w-3.5 h-3.5 text-blue-600" />
                <span>Receptionist</span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemoRole('admin', '/admin/dashboard')}
                className="p-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white hover:bg-slate-100 hover:border-slate-400 text-slate-800 transition-colors flex items-center gap-2"
              >
                <Shield className="w-3.5 h-3.5 text-slate-800" />
                <span>Admin Console</span>
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Email Address"
            type="email"
            icon={Mail}
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <Input
            label="Password"
            type="password"
            icon={Lock}
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <Button type="submit" variant="primary" className="w-full" isLoading={loading}>
            Sign In to Portal
          </Button>
        </form>

        <p className="text-center text-xs text-slate-500 mt-6">
          Don't have a patient account?{' '}
          <Link to="/register" className="text-teal-600 font-bold hover:underline">
            Register as Patient
          </Link>
        </p>
      </div>
    </div>
  );
}
