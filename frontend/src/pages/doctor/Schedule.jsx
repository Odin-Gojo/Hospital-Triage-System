// frontend/src/pages/doctor/Schedule.jsx
import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getDoctorSchedule, updateDoctorSchedule } from '../../services/api/doctorApi';
import { USE_MOCK } from '../../services/api/httpClient';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import { Save, CheckCircle2 } from 'lucide-react';

export default function DoctorSchedule() {
  const { currentUser } = useAuth();
  const doctorId = currentUser?.linkedDoctorId || (USE_MOCK ? 'doc-1' : null);

  const [schedule, setSchedule] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(null);

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  useEffect(() => {
    async function loadSch() {
      if (!doctorId) {
        setError('No doctor profile linked to your account.');
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        setError(null);
        const res = await getDoctorSchedule(doctorId);
        setSchedule(
          res.data || {
            days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
            timeSlots: ['09:00 AM - 01:00 PM', '02:00 PM - 05:00 PM'],
            slotIntervalMinutes: 15,
            maxTokensPerDay: 40
          }
        );
      } catch (err) {
        setError(err.message || 'Failed to load schedule');
      } finally {
        setLoading(false);
      }
    }
    loadSch();
  }, [doctorId]);

  const toggleDay = (day) => {
    setSchedule((prev) => {
      const days = prev.days.includes(day)
        ? prev.days.filter((d) => d !== day)
        : [...prev.days, day];
      return { ...prev, days };
    });
  };

  const handleSave = async () => {
    if (!doctorId) return;
    try {
      setSaving(true);
      setError(null);
      await updateDoctorSchedule(doctorId, schedule);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(err.message || 'Failed to save schedule.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading your OPD weekly schedule..." />;
  if (!schedule) return <ErrorBanner error={error || 'Schedule unavailable.'} />;

  return (
    <div className="max-w-3xl mx-auto py-6 text-left space-y-6">
      <div className="flex items-center justify-between pb-4 border-b border-slate-200">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-teal-600 font-mono">
            OPD AVAILABILITY
          </span>
          <h1 className="text-2xl font-bold font-display text-slate-900 mt-0.5">
            Weekly Consultation Schedule
          </h1>
          <p className="text-xs text-slate-500">
            Configure your active OPD days, consultation slot intervals, and daily token limits.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          icon={saved ? CheckCircle2 : Save}
          isLoading={saving}
          onClick={handleSave}
        >
          {saved ? 'Saved Successfully' : 'Save Schedule'}
        </Button>
      </div>

      {error && <ErrorBanner error={error} />}

      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 font-mono">
            Active OPD Days
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {daysOfWeek.map((day) => {
              const isActive = schedule.days.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleDay(day)}
                  className={`p-3 rounded-2xl border text-left transition-all ${
                    isActive
                      ? 'border-teal-600 bg-teal-50 text-teal-900 font-bold'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm">{day}</span>
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isActive ? 'bg-teal-600' : 'bg-slate-300'
                      }`}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-mono">
              Average Consultation Pace (Minutes)
            </label>
            <input
              type="number"
              value={schedule.slotIntervalMinutes || 15}
              onChange={(e) =>
                setSchedule({ ...schedule, slotIntervalMinutes: Number(e.target.value) })
              }
              className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-mono focus:ring-2 focus:ring-teal-500"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Feeds the patient live queue wait-time estimation range.
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-mono">
              Max Tokens Per OPD Session
            </label>
            <input
              type="number"
              value={schedule.maxTokensPerDay || 40}
              onChange={(e) =>
                setSchedule({ ...schedule, maxTokensPerDay: Number(e.target.value) })
              }
              className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-mono focus:ring-2 focus:ring-teal-500"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Cap on total tokens issued per morning/evening OPD.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
