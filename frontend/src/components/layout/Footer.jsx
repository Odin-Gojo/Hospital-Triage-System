// frontend/src/components/layout/Footer.jsx
import React from 'react';
import { Activity, ShieldCheck, Heart } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-white border-t border-slate-200 mt-auto py-10 text-left">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-teal-600 flex items-center justify-center text-white">
                <Activity className="w-5 h-5" />
              </div>
              <span className="font-display font-bold text-base text-slate-900">
                Smart<span className="text-teal-600">Hospital</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Real-time patient flow and queue management system designed for transparent waiting rooms and frictionless OPD operations.
            </p>
          </div>

          <div>
            <h5 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-3 font-mono">
              Portals
            </h5>
            <ul className="space-y-2 text-xs text-slate-600">
              <li><Link to="/patient/dashboard" className="hover:text-teal-600">Patient Queue Dashboard</Link></li>
              <li><Link to="/doctor/dashboard" className="hover:text-teal-600">Doctor Consultation Station</Link></li>
              <li><Link to="/receptionist/dashboard" className="hover:text-teal-600">Front Desk & Walk-in Desk</Link></li>
              <li><Link to="/admin/dashboard" className="hover:text-teal-600">Executive Flow Analytics</Link></li>
            </ul>
          </div>

          <div>
            <h5 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-3 font-mono">
              Live Displays
            </h5>
            <ul className="space-y-2 text-xs text-slate-600">
              <li><Link to="/live-display/doc-1" className="hover:text-teal-600">Cardiology Waiting Board</Link></li>
              <li><Link to="/live-display/doc-2" className="hover:text-teal-600">Pediatrics Waiting Board</Link></li>
              <li><Link to="/live-display/doc-3" className="hover:text-teal-600">General OPD Board</Link></li>
              <li><Link to="/find-doctor" className="hover:text-teal-600">Find Available Doctors</Link></li>
            </ul>
          </div>

          <div className="space-y-2">
            <h5 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-3 font-mono">
              Academic Prototype
            </h5>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                <ShieldCheck className="w-4 h-4 text-teal-600" />
                <span>MCA Project Build</span>
              </div>
              <p className="text-[11px] text-slate-500">
                Full-Stack Architecture • Zero-PII QR Verification • Real-time Event Queue
              </p>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-2">
          <p>© 2026 Smart Hospital Queue Management System. All rights reserved.</p>
          <p className="flex items-center gap-1">
            Engineered with <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" /> for healthcare operational excellence
          </p>
        </div>
      </div>
    </footer>
  );
}
