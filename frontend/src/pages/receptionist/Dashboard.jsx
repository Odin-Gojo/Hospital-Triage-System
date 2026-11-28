// frontend/src/pages/receptionist/Dashboard.jsx
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getAllActiveQueues } from '../../services/api/receptionApi';
import StatCard from '../../components/cards/StatCard';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import {
  Ticket,
  CheckCircle,
  UserPlus,
  Tv,
  Clock,
  ArrowRight,
  Sparkles,
  Users
} from 'lucide-react';

export default function ReceptionDashboard() {
  const [queues, setQueues] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const res = await getAllActiveQueues();
        setQueues(res.data);
      } catch (err) {
        console.error('Failed to load reception overview', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const totalPatientsToday = queues.reduce((sum, q) => sum + (q.totalTokens || 0), 0);
  const totalWaiting = queues.reduce((sum, q) => sum + (q.waitingCount || 0), 0);
  const totalCompleted = queues.reduce((sum, q) => sum + (q.completedCount || 0), 0);

  return (
    <div className="space-y-8 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-teal-600 font-mono">
            HOSPITAL FRONT DESK
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 mt-0.5">
            Receptionist Command Center
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Handle walk-in registrations, verify QR token check-ins, and monitor OPD waiting halls.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link to="/receptionist/walk-in">
            <Button variant="primary" icon={Ticket} size="sm">
              Issue Walk-in Token
            </Button>
          </Link>
          <Link to="/receptionist/check-in">
            <Button variant="outline" icon={CheckCircle} size="sm">
              Check-in Arrival
            </Button>
          </Link>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard
          title="Total Tokens Today"
          value={String(totalPatientsToday)}
          subtitle="Online + Walk-ins"
          icon={Ticket}
          color="teal"
        />
        <StatCard
          title="In Waiting Halls"
          value={String(totalWaiting)}
          subtitle="Currently waiting"
          icon={Users}
          color="blue"
        />
        <StatCard
          title="Consultations Done"
          value={String(totalCompleted)}
          subtitle="Concluded visits"
          icon={CheckCircle}
          color="emerald"
        />
        <StatCard
          title="Active OPD Clinics"
          value={String(queues.length)}
          subtitle="Specialists on duty"
          icon={Clock}
          color="violet"
        />
      </div>

      {/* Fast Operational Launch Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <Link
          to="/receptionist/walk-in"
          className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-md hover:border-teal-400 transition-all text-left group"
        >
          <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
            <Ticket className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold font-display text-slate-900">
            Fast Walk-in Token
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Register arrival and generate printed token in &lt; 30 seconds. Joins the same unified queue.
          </p>
          <span className="inline-flex items-center text-xs font-bold text-teal-600 mt-4 group-hover:translate-x-1 transition-transform">
            Open Token Issuer →
          </span>
        </Link>

        <Link
          to="/receptionist/check-in"
          className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-400 transition-all text-left group"
        >
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
            <CheckCircle className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold font-display text-slate-900">
            Patient Arrival Check-in
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Verify online token QR codes or lookup patients by phone to change status to CHECKED_IN.
          </p>
          <span className="inline-flex items-center text-xs font-bold text-blue-600 mt-4 group-hover:translate-x-1 transition-transform">
            Check-in Patient →
          </span>
        </Link>

        <Link
          to="/receptionist/monitor"
          className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-md hover:border-violet-400 transition-all text-left group"
        >
          <div className="w-12 h-12 rounded-2xl bg-violet-50 text-violet-600 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
            <Tv className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold font-display text-slate-900">
            Multi-Queue Monitor
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Live overview of all active doctor queues, current calling tokens, and bottlenecks.
          </p>
          <span className="inline-flex items-center text-xs font-bold text-violet-600 mt-4 group-hover:translate-x-1 transition-transform">
            Open Monitor View →
          </span>
        </Link>
      </div>

      {/* OPD Clinics Snapshot */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold font-display uppercase tracking-wider text-slate-900">
            Doctor OPD Queues Snapshot
          </h3>
          <Link to="/receptionist/monitor" className="text-xs font-semibold text-teal-600 hover:underline">
            View All Queues →
          </Link>
        </div>

        {loading ? (
          <LoadingSpinner message="Loading queue status..." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {queues.map((item) => (
              <div
                key={item.doctor.id}
                className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between"
              >
                <div>
                  <h4 className="text-sm font-bold text-slate-900 font-display">
                    {item.doctor.name}
                  </h4>
                  <p className="text-xs text-teal-700 font-medium">
                    {item.department?.name} • {item.doctor.roomNumber}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Waiting in hall: <strong className="text-slate-800">{item.waitingCount}</strong> patient(s)
                  </p>
                </div>

                <div className="text-right">
                  <span className="text-[10px] font-mono uppercase text-slate-400 block font-bold">
                    Now Serving
                  </span>
                  <span className="font-mono text-2xl font-black text-slate-900">
                    {item.activeInRoom?.tokenNumber
                      ? `#${item.activeInRoom.tokenNumber}`
                      : item.activeCalled?.tokenNumber
                      ? `#${item.activeCalled.tokenNumber}`
                      : 'None'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
