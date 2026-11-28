// frontend/src/pages/patient/Profile.jsx
import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { User, Mail, Phone, Calendar, ShieldCheck, Heart } from 'lucide-react';

export default function Profile() {
  const { currentUser } = useAuth();

  return (
    <div className="max-w-2xl mx-auto py-6 text-left space-y-6">
      <div className="pb-4 border-b border-slate-200">
        <span className="text-xs font-bold uppercase tracking-wider text-teal-600 font-mono">
          PATIENT ACCOUNT
        </span>
        <h1 className="text-2xl font-bold font-display text-slate-900 mt-0.5">
          Patient Profile
        </h1>
        <p className="text-xs text-slate-500">
          Your personal health identification and notification preferences.
        </p>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex items-center gap-4 pb-6 border-b border-slate-100">
          <div className="w-16 h-16 rounded-2xl bg-teal-600 text-white flex items-center justify-center font-bold text-2xl font-display shadow-md shadow-teal-600/20">
            {currentUser?.name ? currentUser.name[0] : 'P'}
          </div>
          <div>
            <h3 className="text-lg font-bold font-display text-slate-900">
              {currentUser?.name || 'Registered Patient'}
            </h3>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 bg-teal-50 px-2.5 py-0.5 rounded-full border border-teal-200 mt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-teal-600" /> Verified Patient ID: {currentUser?.id}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-slate-400 uppercase font-mono block mb-1">Email Address</span>
            <span className="font-semibold text-slate-900 flex items-center gap-1.5">
              <Mail className="w-4 h-4 text-slate-400" /> {currentUser?.email || 'N/A'}
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-slate-400 uppercase font-mono block mb-1">Phone Number</span>
            <span className="font-semibold text-slate-900 flex items-center gap-1.5">
              <Phone className="w-4 h-4 text-slate-400" /> {currentUser?.phone || 'N/A'}
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-slate-400 uppercase font-mono block mb-1">Assigned Role</span>
            <span className="font-semibold text-teal-700 uppercase font-mono">{currentUser?.role || 'patient'}</span>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-slate-400 uppercase font-mono block mb-1">Registration Date</span>
            <span className="font-semibold text-slate-800">September 2026</span>
          </div>
        </div>
      </div>
    </div>
  );
}
