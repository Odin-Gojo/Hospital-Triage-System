// frontend/src/pages/admin/Queues.jsx
import React, { useState, useEffect } from 'react';
import { getAllActiveQueues } from '../../services/api/receptionApi';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import Button from '../../components/common/Button';
import { RefreshCw, Play, Pause } from 'lucide-react';
import { pauseQueue, resumeQueue } from '../../services/api/queueApi';

export default function AdminQueues() {
  const [queues, setQueues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchQueues = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getAllActiveQueues();
      setQueues(res.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load active queues.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQueues();
  }, []);

  const handleTogglePause = async (item) => {
    try {
      setError(null);
      if (item.queue.status === 'paused') {
        await resumeQueue(item.doctor.id);
      } else {
        await pauseQueue(item.doctor.id, undefined, 'Admin operational pause');
      }
      await fetchQueues();
    } catch (err) {
      setError(err.message || 'Unable to change queue status.');
    }
  };

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-teal-600 font-mono">
            OPERATIONAL CONTROL
          </span>
          <h1 className="text-2xl font-bold font-display text-slate-900 mt-0.5">
            Hospital Queue Oversight
          </h1>
          <p className="text-xs text-slate-500">
            Administrative monitoring across all OPD doctor queue lines.
          </p>
        </div>

        <Button size="sm" variant="outline" icon={RefreshCw} onClick={fetchQueues}>
          Refresh All Lines
        </Button>
      </div>

      {error && <ErrorBanner error={error} onRetry={fetchQueues} />}

      {loading ? (
        <LoadingSpinner message="Loading active queue lines..." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {queues.map((item) => {
            const isPaused = item.queue.status === 'paused';
            const currentServingToken = item.activeInRoom?.tokenNumber || item.activeCalled?.tokenNumber;

            return (
              <div
                key={item.doctor.id}
                className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-base font-bold font-display text-slate-900">{item.doctor.name}</h3>
                    <p className="text-xs text-teal-700 font-medium">
                      {item.department?.name} • {item.doctor.roomNumber}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-mono font-bold uppercase border ${
                      isPaused
                        ? 'bg-amber-50 text-amber-800 border-amber-300'
                        : 'bg-emerald-50 text-emerald-800 border-emerald-300'
                    }`}
                  >
                    {item.queue.status}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 p-3 bg-slate-50 rounded-2xl text-xs">
                  <div>
                    <span className="text-[10px] uppercase font-mono text-slate-400 block">Now Serving</span>
                    <strong className="text-sm font-mono text-slate-900">
                      {currentServingToken ? `#${currentServingToken}` : 'None'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-mono text-slate-400 block">Waiting Count</span>
                    <strong className="text-sm font-mono text-teal-700">{item.waitingCount}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-mono text-slate-400 block">Completed</span>
                    <strong className="text-sm font-mono text-slate-900">{item.completedCount}</strong>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between">
                  <span className="text-xs text-slate-400 font-mono">
                    Last Token: #{item.queue.lastToken || 0}
                  </span>
                  <Button
                    size="sm"
                    variant={isPaused ? 'warning' : 'outline'}
                    icon={isPaused ? Play : Pause}
                    onClick={() => handleTogglePause(item)}
                  >
                    {isPaused ? 'Resume OPD Queue' : 'Pause OPD Queue'}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
