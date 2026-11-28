// frontend/src/pages/public/Services.jsx
import React from 'react';
import { HeartPulse, Baby, Bone, Stethoscope, Brain, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import Button from '../../components/common/Button';

export default function Services() {
  const departments = [
    {
      title: 'Cardiology Clinic',
      icon: HeartPulse,
      color: 'text-rose-600 bg-rose-50 border-rose-100',
      description: 'Comprehensive outpatient cardiac assessments, hypertension clinics, non-invasive stress testing, and routine electrocardiograms.',
      timings: '09:00 AM - 05:00 PM (Mon-Fri)',
      room: 'OPD 302, 3rd Floor'
    },
    {
      title: 'Pediatrics Clinic',
      icon: Baby,
      color: 'text-cyan-600 bg-cyan-50 border-cyan-100',
      description: 'Child wellness checks, national immunization protocols, developmental screening, and pediatric acute care.',
      timings: '09:30 AM - 06:00 PM (Mon-Sat)',
      room: 'OPD 105, 1st Floor'
    },
    {
      title: 'Orthopedics & Sports Medicine',
      icon: Bone,
      color: 'text-amber-600 bg-amber-50 border-amber-100',
      description: 'Bone fracture management, arthroscopic consultation, joint arthritis therapy, and musculoskeletal rehabilitation.',
      timings: '10:00 AM - 02:00 PM (Tue, Thu, Sat)',
      room: 'OPD 210, 2nd Floor'
    },
    {
      title: 'General Internal Medicine',
      icon: Stethoscope,
      color: 'text-teal-600 bg-teal-50 border-teal-100',
      description: 'Primary triage, systemic evaluations, metabolic panels, seasonal infections, and chronic adult disease oversight.',
      timings: '08:30 AM - 06:00 PM (Mon-Sat)',
      room: 'OPD 204, 2nd Floor'
    },
    {
      title: 'Neurology Specialty',
      icon: Brain,
      color: 'text-indigo-600 bg-indigo-50 border-indigo-100',
      description: 'Headache management, epilepsy reviews, neuromuscular diagnostics, and chronic neuropathic pain clinics.',
      timings: '10:00 AM - 04:00 PM (Mon-Fri)',
      room: 'St. Jude Center, Suite 401'
    }
  ];

  return (
    <div className="max-w-5xl mx-auto py-8 text-left space-y-10">
      <div className="max-w-2xl">
        <span className="text-xs font-bold uppercase tracking-wider text-teal-600 font-mono">
          OUTPATIENT DEPARTMENTS
        </span>
        <h1 className="text-3xl sm:text-4xl font-bold font-display text-slate-900 mt-1">
          Clinical OPD Services & Schedules
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          All OPD clinics operate digital token queues. You can book in advance or register as a walk-in at reception.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {departments.map((dept) => {
          const Icon = dept.icon;
          return (
            <div key={dept.title} className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${dept.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold font-display text-slate-900">{dept.title}</h3>
                    <span className="text-xs font-semibold text-teal-700">{dept.room}</span>
                  </div>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed mb-4">{dept.description}</p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500 font-mono">{dept.timings}</span>
                <Link to="/find-doctor">
                  <Button size="sm" variant="ghost" className="text-teal-600 hover:text-teal-700 font-bold p-0">
                    Book Doctor <ArrowRight className="w-3.5 h-3.5 ml-1" />
                  </Button>
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
