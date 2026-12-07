// frontend/src/pages/public/Home.jsx
import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  ShieldCheck,
  Stethoscope,
  Users,
  Search,
  ArrowRight,
  Sparkles,
  Tv,
  CalendarCheck
} from 'lucide-react';
import Button from '../../components/common/Button';

export default function Home() {
  const { currentUser, switchRole, isMockMode } = useAuth();
  const navigate = useNavigate();

  const handleLaunchRole = async (roleKey, path) => {
    if (isMockMode && switchRole) {
      await switchRole(roleKey);
      navigate(path);
      return;
    }

    if (currentUser?.role === roleKey) {
      navigate(path);
    } else {
      navigate('/login');
    }
  };

  return (
    <div className="space-y-20 py-8 text-left">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-teal-950 text-white p-8 sm:p-14 shadow-2xl border border-slate-700">
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-96 h-96 rounded-full bg-teal-500/10 blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-500/10 border border-teal-500/30 text-teal-300 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Digital Token & Zero-Wait Hospital Flow System</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-black font-display tracking-tight text-white leading-tight">
            Stop Guessing in Waiting Rooms. Track Your Turn Live.
          </h1>

          <p className="text-base sm:text-lg text-slate-300 max-w-2xl font-normal leading-relaxed">
            Get your digital token online or at the reception desk, view accurate estimated wait ranges, and receive instant alerts when your doctor calls you into OPD.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link to="/find-doctor">
              <Button size="lg" variant="primary" icon={Search} className="bg-teal-500 hover:bg-teal-600 text-slate-950 font-bold">
                Book a Doctor Token
              </Button>
            </Link>
            <Link to="/live-display">
              <Button size="lg" variant="secondary" icon={Tv} className="bg-white/10 hover:bg-white/20 text-white border-white/20">
                Open Public Live Display
              </Button>
            </Link>
          </div>

          <div className="pt-6 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono">
            <div>
              <span className="text-slate-400 block uppercase">Average Wait</span>
              <span className="text-teal-300 text-lg font-bold">12–18 Mins</span>
            </div>
            <div>
              <span className="text-slate-400 block uppercase">No-Show Drop</span>
              <span className="text-teal-300 text-lg font-bold">-45%</span>
            </div>
            <div>
              <span className="text-slate-400 block uppercase">OPD Throughput</span>
              <span className="text-teal-300 text-lg font-bold">+38% Faster</span>
            </div>
            <div>
              <span className="text-slate-400 block uppercase">Active Doctors</span>
              <span className="text-teal-300 text-lg font-bold">5 Available</span>
            </div>
          </div>
        </div>
      </section>

      {/* Role Portal Launcher */}
      <section className="space-y-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-teal-600 font-mono">
            ROLE PORTALS
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 mt-1">
            Access Your Hospital Workspace
          </h2>
          <p className="text-sm text-slate-500">
            Select a workspace below to sign in and manage your clinical or patient flow.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div
            onClick={() => handleLaunchRole('patient', '/patient/dashboard')}
            className="group cursor-pointer p-6 rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-xl hover:border-teal-400 transition-all duration-200"
          >
            <div className="w-12 h-12 rounded-2xl bg-teal-50 border border-teal-100 flex items-center justify-center text-teal-600 mb-4 group-hover:scale-110 transition-transform">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold font-display text-slate-900 mb-1">
              Patient Portal
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Book tokens, view QR ticket, check real-time queue position, and receive "turn approaching" alerts.
            </p>
            <span className="inline-flex items-center text-xs font-bold text-teal-600 group-hover:translate-x-1 transition-transform">
              Open Patient View <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </span>
          </div>

          <div
            onClick={() => handleLaunchRole('doctor', '/doctor/dashboard')}
            className="group cursor-pointer p-6 rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-xl hover:border-violet-400 transition-all duration-200"
          >
            <div className="w-12 h-12 rounded-2xl bg-violet-50 border border-violet-100 flex items-center justify-center text-violet-600 mb-4 group-hover:scale-110 transition-transform">
              <Stethoscope className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold font-display text-slate-900 mb-1">
              Doctor Station
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Call Next, Skip, Recall, or Complete patient consultations in 1 click with atomic state safety.
            </p>
            <span className="inline-flex items-center text-xs font-bold text-violet-600 group-hover:translate-x-1 transition-transform">
              Open Doctor View <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </span>
          </div>

          <div
            onClick={() => handleLaunchRole('receptionist', '/receptionist/dashboard')}
            className="group cursor-pointer p-6 rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-xl hover:border-blue-400 transition-all duration-200"
          >
            <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 mb-4 group-hover:scale-110 transition-transform">
              <CalendarCheck className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold font-display text-slate-900 mb-1">
              Reception Desk
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Rapid walk-in registration (under 30s), QR scanner check-in, and emergency priority tagging.
            </p>
            <span className="inline-flex items-center text-xs font-bold text-blue-600 group-hover:translate-x-1 transition-transform">
              Open Reception Desk <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </span>
          </div>

          <div
            onClick={() => handleLaunchRole('admin', '/admin/dashboard')}
            className="group cursor-pointer p-6 rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-xl hover:border-slate-800 transition-all duration-200"
          >
            <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-800 mb-4 group-hover:scale-110 transition-transform">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold font-display text-slate-900 mb-1">
              Admin & Analytics
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Real-time wait time curves, peak hour loads, doctor throughput, and hospital master data CRUD.
            </p>
            <span className="inline-flex items-center text-xs font-bold text-slate-900 group-hover:translate-x-1 transition-transform">
              Open Admin Console <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </span>
          </div>
        </div>
      </section>

      {/* How It Works Flow */}
      <section className="bg-slate-100/70 rounded-3xl p-8 sm:p-12 border border-slate-200">
        <div className="text-center max-w-xl mx-auto mb-10">
          <span className="text-xs font-bold uppercase tracking-wider text-teal-600 font-mono">
            THE ARCHITECTURE AT WORK
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 mt-1">
            How The Live Queue Operates
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 text-left shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 font-bold font-mono flex items-center justify-center mb-3">
              01
            </div>
            <h4 className="text-base font-bold font-display text-slate-900 mb-1.5">
              Token Generation (Online or Walk-in)
            </h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              Patient books online or front desk generates a walk-in token. Unique sequential token assigned per doctor per day with zero duplicate clashes.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 text-left shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 font-bold font-mono flex items-center justify-center mb-3">
              02
            </div>
            <h4 className="text-base font-bold font-display text-slate-900 mb-1.5">
              Live Queue Tracking & Arrival Check-in
            </h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              Arrival is checked in via QR scan at reception. Queue engine calculates realistic wait time ranges based on real doctor consultation pace.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 text-left shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 font-bold font-mono flex items-center justify-center mb-3">
              03
            </div>
            <h4 className="text-base font-bold font-display text-slate-900 mb-1.5">
              Real-Time Push & Consultation Call
            </h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              Doctor clicks "Call Next". Live updates immediately broadcast to patient's device, waiting room displays, and queue logs simultaneously.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
