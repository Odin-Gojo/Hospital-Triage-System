// frontend/src/pages/receptionist/QueueMonitor.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { getAllActiveQueues } from '../../services/api/receptionApi';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import Button from '../../components/common/Button';
import realtime from '../../services/realtime';
import { Tv, RefreshCw, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function QueueMonitor() {
  const [queues, setQueues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchQueues = useCallback(async () => {
    try {
      setError(null);
      const res = await getAllActiveQueues();
      setQueues(res.data || []);
    } catch (err) {
      setError(err.message || 'Failed to sync queue monitor.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchQueues();
  }, [fetchQueues]);

  const doctorIdsKey = queues
    .map((q) => q.doctor?.id)
    .filter(Boolean)
    .join(',');

  useEffect(() => {
    if (!doctorIdsKey) return undefined;
    const unsubs = doctorIdsKey
      .split(',')
      .filter(Boolean)
      .map((docId) =>
        realtime.subscribeDoctor(
          docId,
          () => {
            fetchQueues();
          },
          { mode: 'staff' }
        )
      );
    return () => unsubs.forEach((fn) => fn());
  }, [doctorIdsKey, fetchQueues]);

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-teal-600 font-mono">
            MULTI-DOCTOR OVERSIGHT
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 mt-0.5">
            Real-Time OPD Queue Monitor
          </h1>
          <p className="text-xs text-slate-500">
            Simultaneous live monitoring across all clinical OPD stations.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" icon={RefreshCw} onClick={fetchQueues}>
            Refresh
          </Button>
          <Link to="/live-display" target="_blank">
            <Button size="sm" variant="secondary" icon={Tv}>
              Open Public TV Board
            </Button>
          </Link>
        </div>
      </div>

      {error && <ErrorBanner error={error} onRetry={fetchQueues} />}

      {loading ? (
        <LoadingSpinner message="Syncing hospital OPD lines..." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {queues.map((item) => {
            const { doctor, department, queue, activeCalled, activeInRoom, waitingCount } = item;
            const currentServingToken = activeInRoom?.tokenNumber || activeCalled?.tokenNumber;

            return (
              <div
                key={doctor.id}
                className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5"
              >
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="text-lg font-bold font-display text-slate-900">{doctor.name}</h3>
                    <p className="text-xs font-semibold text-teal-700">
                      {department?.name} • {doctor.roomNumber}
                    </p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold uppercase border bg-slate-100 text-slate-700 border-slate-200">
                    {queue.status}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 text-left">
                    <span className="text-[10px] font-mono uppercase text-slate-400 font-bold block">
                      Now Serving
                    </span>
                    <span className="font-mono text-2xl font-black text-slate-900">
                      {currentServingToken ? `#${currentServingToken}` : 'Idle'}
                    </span>
                    <span className="text-[10px] text-slate-500 block truncate">
                      {activeInRoom ? 'In Room' : activeCalled ? 'Called' : 'Waiting call'}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-teal-50 border border-teal-100 text-left">
                    <span className="text-[10px] font-mono uppercase text-teal-700 font-bold block">
                      Waiting In Lobby
                    </span>
                    <span className="font-mono text-2xl font-black text-teal-900">
                      {waitingCount}
                    </span>
                    <span className="text-[10px] text-teal-700 block">Checked in</span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 text-left">
                    <span className="text-[10px] font-mono uppercase text-slate-400 font-bold block">
                      Completed Today
                    </span>
                    <span className="font-mono text-2xl font-black text-slate-900">
                      {item.completedCount}
                    </span>
                    <span className="text-[10px] text-slate-500 block">Total: {item.totalTokens}</span>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between text-xs text-slate-500 border-t border-slate-100">
                  <span>Average consult: ~{doctor.avgConsultMinutes} mins</span>
                  <Link
                    to="/receptionist/check-in"
                    className="text-teal-600 font-bold hover:underline flex items-center gap-1"
                  >
                    Check-in Patient <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
