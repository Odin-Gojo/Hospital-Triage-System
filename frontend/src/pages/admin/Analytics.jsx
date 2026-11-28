// frontend/src/pages/admin/Analytics.jsx
import React, { useState, useEffect } from 'react';
import { getOverviewStats } from '../../services/api/analyticsApi';
import StatCard from '../../components/cards/StatCard';
import WaitTimeChart from '../../components/charts/WaitTimeChart';
import PeakHoursChart from '../../components/charts/PeakHoursChart';
import UtilizationChart from '../../components/charts/UtilizationChart';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { Clock, Users, Activity, BarChart3, TrendingUp, AlertTriangle } from 'lucide-react';

export default function AdminAnalytics() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStats() {
      try {
        setLoading(true);
        const res = await getOverviewStats();
        setStats(res.data);
      } catch (err) {
        console.error('Failed to load analytics', err);
      } finally {
        setLoading(false);
      }
    }
    loadStats();
  }, []);

  if (loading || !stats) {
    return <LoadingSpinner message="Aggregating hospital queue telemetry..." />;
  }

  return (
    <div className="space-y-8 text-left">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-teal-600 font-mono">
          OPERATIONAL INSIGHTS
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 mt-0.5">
          Hospital Flow & Wait-Time Analytics
        </h1>
        <p className="text-xs text-slate-500">
          Derived from persisted QueueEvent logs to reveal hospital bottlenecks and peak utilization.
        </p>
      </div>

      {/* KPI Top Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard
          title="Average Wait Time"
          value={`~${stats.avgWaitMinutes} mins`}
          subtitle="Target: ≤15 mins"
          icon={Clock}
          color="blue"
        />
        <StatCard
          title="Average Consult Duration"
          value={`~${stats.avgConsultMinutes} mins`}
          subtitle="Pace across all OPDs"
          icon={Activity}
          color="teal"
        />
        <StatCard
          title="No-Show Rate"
          value={stats.noShowRate}
          subtitle="Tokens abandoned"
          icon={AlertTriangle}
          color="amber"
        />
        <StatCard
          title="Completion Rate"
          value={`${stats.totalTokens > 0 ? Math.round((stats.completedCount / stats.totalTokens) * 100) : 0}%`}
          subtitle={`${stats.completedCount} of ${stats.totalTokens} served`}
          icon={TrendingUp}
          color="emerald"
        />
      </div>

      {/* Charts Trio */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <WaitTimeChart />
        <PeakHoursChart />
      </div>

      <div className="w-full">
        <UtilizationChart />
      </div>
    </div>
  );
}
