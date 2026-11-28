// frontend/src/pages/admin/Dashboard.jsx
import React, { useState, useEffect } from 'react';
import { getOverviewStats } from '../../services/api/analyticsApi';
import { getStoredState } from '../../services/mockStore/initialStore';
import StatCard from '../../components/cards/StatCard';
import WaitTimeChart from '../../components/charts/WaitTimeChart';
import PeakHoursChart from '../../components/charts/PeakHoursChart';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import {
  Activity,
  Users,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Building2,
  Stethoscope,
  BarChart3,
  ArrowRight
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDateTime } from '../../utils/formatTime';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [recentEvents, setRecentEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const res = await getOverviewStats();
        setStats(res.data);
        const store = getStoredState();
        setRecentEvents((store.queueEvents || []).slice(-6).reverse());
      } catch (err) {
        console.error('Failed to load admin stats', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  if (loading || !stats) {
    return <LoadingSpinner message="Calculating operational queue analytics..." />;
  }

  return (
    <div className="space-y-8 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-teal-600 font-mono">
            HOSPITAL OPERATIONS EXECUTIVE
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 mt-0.5">
            Admin Operations Dashboard
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Live patient throughput metrics, wait time trends, and bottlenecks.
          </p>
        </div>

        <Link to="/admin/analytics">
          <Button variant="primary" icon={BarChart3} size="sm">
            Deep Flow Analytics
          </Button>
        </Link>
      </div>

      {/* KPI Cards (TICKETS SH-K1) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard
          title="Total Tokens Today"
          value={String(stats.totalTokens)}
          subtitle="Walk-in + Online"
          icon={Users}
          color="teal"
          trend={{ value: '+14%', isPositive: true }}
        />
        <StatCard
          title="Average Wait Time"
          value={`~${stats.avgWaitMinutes}m`}
          subtitle="From check-in to call"
          icon={Clock}
          color="blue"
          trend={{ value: '-8%', isPositive: true }}
        />
        <StatCard
          title="Consultations Done"
          value={String(stats.completedCount)}
          subtitle="Concluded visits"
          icon={CheckCircle2}
          color="emerald"
        />
        <StatCard
          title="No-Show Rate"
          value={stats.noShowRate}
          subtitle={`Cancellation: ${stats.cancelRate}`}
          icon={AlertTriangle}
          color="amber"
          trend={{ value: '-3.2%', isPositive: true }}
        />
      </div>

      {/* Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <WaitTimeChart />
        <PeakHoursChart />
      </div>

      {/* Recent QueueEvents Audit Trail */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-teal-600" />
            <h3 className="text-sm font-bold font-display uppercase tracking-wider text-slate-900">
              Live Queue Audit Stream (QueueEvents)
            </h3>
          </div>
          <span className="text-[10px] font-mono text-slate-400">
            Immutable transition ledger
          </span>
        </div>

        <div className="divide-y divide-slate-100 text-xs">
          {recentEvents.map((evt) => (
            <div key={evt.id} className="py-2.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-800">
                  {evt.eventType}
                </span>
                <span className="text-slate-700">
                  Apt: <strong className="font-mono">{evt.appointmentId}</strong> transitioned to <strong className="font-mono text-teal-700">{evt.newStatus}</strong>
                </span>
              </div>
              <span className="text-[10px] font-mono text-slate-400 shrink-0">
                {formatDateTime(evt.timestamp)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
