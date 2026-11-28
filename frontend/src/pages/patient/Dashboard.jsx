// frontend/src/pages/patient/Dashboard.jsx
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getMyAppointments } from '../../services/api/appointmentApi';
import TokenStub from '../../components/queue/TokenStub';
import StatCard from '../../components/cards/StatCard';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import {
  Ticket,
  Clock,
  QrCode,
  Search,
  CheckCircle2,
  Calendar,
  ArrowRight,
  Sparkles
} from 'lucide-react';

export default function PatientDashboard() {
  const { currentUser } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      if (!currentUser?.id) return;
      try {
        setLoading(true);
        const res = await getMyAppointments(currentUser.id);
        setAppointments(res.data);
      } catch (err) {
        console.error('Failed to load my appointments', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [currentUser]);

  // Find active appointment for today (WAITING, CHECKED_IN, CALLED, IN_PROGRESS)
  const activeAppointment = appointments.find((a) =>
    ['WAITING', 'CHECKED_IN', 'CALLED', 'IN_PROGRESS'].includes(a.status)
  );

  const pastAppointments = appointments.filter((a) =>
    ['COMPLETED', 'CANCELLED', 'NO_SHOW'].includes(a.status)
  );

  return (
    <div className="space-y-8 text-left">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-teal-600 font-mono">
            PATIENT FLOW PORTAL
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 mt-0.5">
            Hello, {currentUser?.name || 'Patient'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track your real-time queue position and upcoming outpatient visits.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link to="/find-doctor">
            <Button variant="primary" icon={Search} size="sm">
              Book New Token
            </Button>
          </Link>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner message="Loading your queue status..." />
      ) : (
        <>
          {/* Active Token Hero Banner */}
          {activeAppointment ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-teal-500 animate-ping" />
                  <h3 className="text-sm font-bold font-display uppercase tracking-wider text-slate-900">
                    Active Token Today
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <Link to={`/patient/queue/${activeAppointment.id}`}>
                    <Button size="sm" variant="brand" icon={Clock}>
                      Live Queue Tracker
                    </Button>
                  </Link>
                  <Link to={`/patient/qr/${activeAppointment.id}`}>
                    <Button size="sm" variant="outline" icon={QrCode}>
                      Digital QR Token
                    </Button>
                  </Link>
                </div>
              </div>

              <TokenStub appointment={activeAppointment} variant="stub-row" />
            </div>
          ) : (
            <div className="p-6 rounded-3xl bg-gradient-to-r from-teal-50 to-cyan-50 border border-teal-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-teal-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                  <Ticket className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-base font-bold font-display text-slate-900">
                    No Active Tokens Waiting Today
                  </h4>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Ready to consult? Choose a specialist doctor and get your digital queue token in seconds.
                  </p>
                </div>
              </div>
              <Link to="/find-doctor">
                <Button variant="primary" size="md">
                  Find Doctor & Book Token
                </Button>
              </Link>
            </div>
          )}

          {/* Quick Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <StatCard
              title="Active Tokens"
              value={activeAppointment ? '1' : '0'}
              subtitle={activeAppointment ? `Token #${activeAppointment.tokenNumber}` : 'None active'}
              icon={Ticket}
              color="teal"
            />
            <StatCard
              title="Completed Visits"
              value={String(pastAppointments.filter((a) => a.status === 'COMPLETED').length)}
              subtitle="Past consultations logged"
              icon={CheckCircle2}
              color="blue"
            />
            <StatCard
              title="Preferred Hospital"
              value="Metro General"
              subtitle="Central Campus (NY)"
              icon={Calendar}
              color="violet"
            />
          </div>

          {/* Recent Appointments Table */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold font-display uppercase tracking-wider text-slate-900">
                Recent Appointments & Tokens
              </h3>
              <Link to="/patient/history" className="text-xs font-semibold text-teal-600 hover:underline">
                View All History →
              </Link>
            </div>

            {appointments.length === 0 ? (
              <EmptyState
                icon={Ticket}
                title="No tokens booked yet"
                description="Book your first appointment token with our clinical specialists."
                actionLabel="Book Token"
                onAction={() => window.location.assign('/find-doctor')}
              />
            ) : (
              <div className="space-y-2.5">
                {appointments.slice(0, 4).map((apt) => (
                  <TokenStub key={apt.id} appointment={apt} variant="stub-row" />
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
