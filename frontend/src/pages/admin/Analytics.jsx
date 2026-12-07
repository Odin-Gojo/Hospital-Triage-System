// frontend/src/pages/admin/Analytics.jsx
import React, { useState, useEffect } from 'react';
import {
  getOverviewStats,
  getPeakHoursData,
  getDoctorUtilization,
  getTrends
} from '../../services/api/analyticsApi';
import StatCard from '../../components/cards/StatCard';
import WaitTimeChart from '../../components/charts/WaitTimeChart';
import PeakHoursChart from '../../components/charts/PeakHoursChart';
import UtilizationChart from '../../components/charts/UtilizationChart';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import { Clock, Activity, TrendingUp, AlertTriangle } from 'lucide-react';

export default function AdminAnalytics() {
  const [stats, setStats] = useState(null);
  const [peakHours, setPeakHours] = useState([]);
  const [utilization, setUtilization] = useState([]);
  const [trends, setTrends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const [ovRes, pkRes, utRes, trRes] = await Promise.all([
        getOverviewStats(),
        getPeakHoursData(),
        getDoctorUtilization(),
        getTrends(7)
      ]);
      setStats(ovRes.data);
      setPeakHours(pkRes.data || []);
      setUtilization(utRes.data || []);
      setTrends(trRes.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load hospital analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  if (loading) {
    return <LoadingSpinner message="Aggregating hospital queue telemetry..." />;
  }

  if (error || !stats) {
    return <ErrorBanner error={error || 'Failed to load analytics.'} onRetry={loadStats} />;
  }

  const avgWaitDisplay =
    stats.avgWaitMinutes === null || stats.avgWaitMinutes === undefined
      ? 'No data yet'
      : `~${stats.avgWaitMinutes} mins`;

  const avgConsultDisplay =
    stats.avgConsultMinutes === null || stats.avgConsultMinutes === undefined
      ? 'No data yet'
      : `~${stats.avgConsultMinutes} mins`;

  const trendChartData = trends.map((t) => ({
    time: t.date,
    wait: t.total,
    target: t.completed
  }));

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
          Derived from persisted Consultation & Appointment timestamps in the configured hospital time zone.
        </p>
      </div>

      {/* KPI Top Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard
          title="Average Wait Time"
          value={avgWaitDisplay}
          subtitle="Target: ≤15 mins"
          icon={Clock}
          color="blue"
        />
        <StatCard
          title="Average Consult Duration"
          value={avgConsultDisplay}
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
        <WaitTimeChart data={trendChartData} />
        <PeakHoursChart data={peakHours} />
      </div>

      <div className="w-full">
        <UtilizationChart data={utilization} />
      </div>
    </div>
  );
}
