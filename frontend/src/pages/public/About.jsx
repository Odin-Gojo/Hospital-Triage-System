// frontend/src/pages/public/About.jsx
import React from 'react';
import { Activity, ShieldCheck, Zap, Server, Database, Smartphone } from 'lucide-react';

export default function About() {
  return (
    <div className="max-w-4xl mx-auto py-8 text-left space-y-10">
      <div className="space-y-3">
        <span className="text-xs font-bold uppercase tracking-wider text-teal-600 font-mono">
          ABOUT THE SYSTEM
        </span>
        <h1 className="text-3xl sm:text-4xl font-bold font-display text-slate-900">
          Smart Hospital Patient Flow & Live Queue Management
        </h1>
        <p className="text-base text-slate-600 leading-relaxed">
          A role-based web application that removes the guesswork from hospital waiting rooms. Patients book a digital token online or receive one as a walk-in, track their position in a live queue, and receive real-time notifications as their turn approaches.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <Zap className="w-8 h-8 text-teal-600 mb-3" />
          <h3 className="text-base font-bold font-display text-slate-900 mb-1">
            Single Source of Truth
          </h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Eliminates crowded hallway crowds by giving every patient their exact token number, queue position, and realistic wait time range.
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <ShieldCheck className="w-8 h-8 text-teal-600 mb-3" />
          <h3 className="text-base font-bold font-display text-slate-900 mb-1">
            Zero PII Public Displays
          </h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Waiting room television boards and digital QR payloads carry zero patient personal health information, strictly adhering to privacy safeguards.
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <Activity className="w-8 h-8 text-teal-600 mb-3" />
          <h3 className="text-base font-bold font-display text-slate-900 mb-1">
            Atomic State Transitions
          </h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            State transitions (Call Next, Skip, Complete, Check-in) are guarded against concurrent race conditions, ensuring two staff never call the same patient twice.
          </p>
        </div>
      </div>

      <div className="p-8 rounded-3xl bg-slate-100/70 border border-slate-200 space-y-4">
        <h3 className="text-lg font-bold font-display text-slate-900">
          System Architecture Highlights (MCA Sem 1 Full Project)
        </h3>
        <p className="text-xs text-slate-600 leading-relaxed">
          Built following modern software architecture best practices:
        </p>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-700">
          <li className="flex items-center gap-2 bg-white p-3 rounded-xl border border-slate-200">
            <Smartphone className="w-4 h-4 text-teal-600 shrink-0" />
            <span>Responsive React 18 + Vite frontend with Tailwind CSS</span>
          </li>
          <li className="flex items-center gap-2 bg-white p-3 rounded-xl border border-slate-200">
            <Server className="w-4 h-4 text-teal-600 shrink-0" />
            <span>Service-layer abstraction bridging Mock Store & REST API</span>
          </li>
          <li className="flex items-center gap-2 bg-white p-3 rounded-xl border border-slate-200">
            <Database className="w-4 h-4 text-teal-600 shrink-0" />
            <span>Atomic Mongoose models & compound unique indexes</span>
          </li>
          <li className="flex items-center gap-2 bg-white p-3 rounded-xl border border-slate-200">
            <Zap className="w-4 h-4 text-teal-600 shrink-0" />
            <span>Real-time pub-sub event bus matching Socket.IO contracts</span>
          </li>
        </ul>
      </div>
    </div>
  );
}
