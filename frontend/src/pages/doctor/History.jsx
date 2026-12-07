// frontend/src/pages/doctor/History.jsx
import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getDoctorQueue } from '../../services/api/queueApi';
import { USE_MOCK } from '../../services/api/httpClient';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import ErrorBanner from '../../components/common/ErrorBanner';
import { History as HistoryIcon, Search } from 'lucide-react';
import { formatDateTime } from '../../utils/formatTime';

export default function DoctorHistory() {
  const { currentUser } = useAuth();
  const doctorId = currentUser?.linkedDoctorId || (USE_MOCK ? 'doc-1' : null);

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    async function loadData() {
      if (!doctorId) {
        setError('No doctor profile linked to your account.');
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        setError(null);
        const res = await getDoctorQueue(doctorId);
        const completed = (res.data.appointments || []).filter(
          (a) => a.status === 'COMPLETED'
        );
        setAppointments(completed);
      } catch (err) {
        setError(err.message || 'Failed to load past patients');
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [doctorId]);

  const filtered = appointments.filter((a) =>
    (a.patientName || '').toLowerCase().includes(search.toLowerCase()) ||
    String(a.tokenNumber).includes(search)
  );

  return (
    <div className="max-w-4xl mx-auto py-6 text-left space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-teal-600 font-mono">
            CONSULTATION LOG
          </span>
          <h1 className="text-2xl font-bold font-display text-slate-900 mt-0.5">
            Past Patients & History
          </h1>
          <p className="text-xs text-slate-500">
            Log of concluded patient consultations, notes, and visit timings.
          </p>
        </div>

        <div className="relative w-64">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search patient name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
          />
        </div>
      </div>

      {error && <ErrorBanner error={error} />}

      {loading ? (
        <LoadingSpinner message="Loading consultation logs..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={HistoryIcon}
          title="No completed consultations match"
          description="Patients completed today will be archived here."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((apt) => (
            <div
              key={apt.id}
              className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-800">
                    Token #{apt.tokenNumber}
                  </span>
                  <h4 className="text-sm font-bold text-slate-900 font-display">
                    {apt.patientName}
                  </h4>
                  <Badge status="COMPLETED" size="sm" />
                </div>
                <p className="text-xs text-slate-500">
                  Phone: {apt.patientPhone} • Slot: {apt.slotTime} • Completed at: {formatDateTime(apt.completedTime)}
                </p>
                {apt.notes && (
                  <p className="text-xs text-slate-700 bg-slate-50 p-2 rounded-lg border border-slate-100 mt-1">
                    <strong className="text-slate-900">Notes:</strong> {apt.notes}
                  </p>
                )}
              </div>

              <div className="text-right shrink-0">
                <span className="text-[10px] text-slate-400 uppercase font-mono block">Reference</span>
                <span className="font-mono text-xs text-slate-700">{apt.id}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
