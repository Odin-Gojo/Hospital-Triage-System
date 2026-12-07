// frontend/src/pages/public/LiveDisplay.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getPublicLiveQueues } from '../../services/api/queueApi';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import realtime from '../../services/realtime';
import { Tv, Maximize2, Minimize2, Radio, Clock, ShieldCheck, ArrowLeft } from 'lucide-react';

export default function LiveDisplay() {
  const { doctorId } = useParams();
  const [queues, setQueues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString());
  const [isFullscreen, setIsFullscreen] = useState(false);

  const fetchQueues = useCallback(async () => {
    try {
      setError(null);
      const res = await getPublicLiveQueues();
      const all = res.data || [];
      setQueues(doctorId ? all.filter((q) => q.doctor?.id === doctorId) : all);
    } catch (err) {
      setError(err.message || 'Failed to load live display.');
    } finally {
      setLoading(false);
    }
  }, [doctorId]);

  useEffect(() => {
    fetchQueues();

    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString());
    }, 1000);

    return () => clearInterval(timer);
  }, [fetchQueues]);

  // Join public zero-PII live:<doctorId> socket rooms for displayed doctors
  const doctorIdsKey = queues
    .map((item) => item.doctor?.id)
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
          { mode: 'live' }
        )
      );

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [doctorIdsKey, fetchQueues]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true));
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false));
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white p-4 sm:p-8 flex flex-col justify-between text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <Link to="/" className="text-slate-400 hover:text-white p-1 rounded-lg">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="w-10 h-10 rounded-2xl bg-teal-500/20 border border-teal-500/40 flex items-center justify-center text-teal-400 shadow-glow-teal">
            <Tv className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black font-display tracking-tight text-white flex items-center gap-2">
              Metro General Hospital • OPD Live Queue Board
            </h1>
            <p className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
              <span className="inline-flex items-center gap-1 text-emerald-400 font-mono font-bold">
                <Radio className="w-3.5 h-3.5 animate-pulse" /> LIVE REAL-TIME BROADCAST
              </span>
              <span>•</span>
              <span className="flex items-center gap-1 text-slate-400 font-mono">
                <ShieldCheck className="w-3.5 h-3.5 text-teal-400" /> Safe Display (Zero PII)
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right font-mono">
            <span className="text-2xl font-bold text-white tracking-wider block">
              {currentTime}
            </span>
            <span className="text-[11px] text-slate-400 uppercase">
              {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
            </span>
          </div>

          <button
            onClick={toggleFullscreen}
            className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
            title="Toggle Fullscreen for Waiting Hall Display"
          >
            {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
          </button>
        </div>
      </div>

      <div className="my-8 flex-1">
        {error && <ErrorBanner error={error} onRetry={fetchQueues} className="mb-6" />}
        {loading ? (
          <LoadingSpinner message="Connecting to hospital live queue feed..." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {queues.map((item) => {
              const { doctor, department, queue, activeCalled, activeInRoom, waitingCount } = item;
              const currentToken = activeInRoom?.tokenNumber || activeCalled?.tokenNumber;

              return (
                <div
                  key={doctor.id}
                  className={`relative rounded-3xl p-6 border transition-all duration-300 ${
                    activeCalled
                      ? 'bg-gradient-to-br from-violet-950/70 to-slate-900 border-violet-500 shadow-glow-violet ring-2 ring-violet-500/30'
                      : activeInRoom
                      ? 'bg-gradient-to-br from-teal-950/50 to-slate-900 border-teal-500 shadow-glow-teal'
                      : 'bg-slate-900/90 border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div>
                      <span className="text-[11px] font-mono uppercase tracking-wider font-bold text-teal-400 block">
                        {department?.name || 'OPD Clinic'}
                      </span>
                      <h3 className="text-lg font-bold font-display text-white mt-0.5">
                        {doctor.name}
                      </h3>
                      <p className="text-xs text-slate-400">{doctor.roomNumber}</p>
                    </div>

                    <div className="text-right">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border font-mono inline-block bg-slate-800 text-slate-300 border-slate-700">
                        {queue.status === 'paused' ? 'Paused' : 'Active'}
                      </span>
                    </div>
                  </div>

                  <div className="bg-slate-950/80 rounded-2xl p-5 border border-slate-800/80 text-center my-4">
                    <span className="text-[11px] font-mono uppercase font-bold tracking-widest text-slate-400 block mb-1">
                      NOW CALLING / IN CONSULTATION
                    </span>
                    <div
                      className={`font-mono text-6xl font-black tracking-tight ${
                        activeCalled
                          ? 'text-violet-400 animate-pulse'
                          : activeInRoom
                          ? 'text-teal-400'
                          : 'text-slate-600'
                      }`}
                    >
                      {currentToken ? `#${String(currentToken).padStart(2, '0')}` : '---'}
                    </div>
                    <span className="text-xs font-semibold text-slate-400 mt-1 block">
                      {activeCalled
                        ? '📢 CALLED — Please enter OPD room'
                        : activeInRoom
                        ? '🩺 In Consultation with Physician'
                        : 'Doctor ready for next token'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-3 border-t border-slate-800 text-slate-400">
                    <span className="flex items-center gap-1.5 font-mono">
                      <Clock className="w-3.5 h-3.5 text-teal-400" />
                      <span>In Queue: <strong className="text-white">{waitingCount}</strong> patient(s)</span>
                    </span>
                    <span className="font-mono text-slate-400">
                      Total Today: <strong className="text-white">{item.totalTokens}</strong>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-xs text-slate-400 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span>Notice: Patients with approaching tokens should remain in the designated OPD waiting zone.</span>
        </div>
        <div className="font-mono text-[11px] text-teal-400">
          SmartHospital v2.0 • Zero PII Public Board
        </div>
      </div>
    </div>
  );
}
