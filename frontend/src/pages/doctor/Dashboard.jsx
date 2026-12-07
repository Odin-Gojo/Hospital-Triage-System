// frontend/src/pages/doctor/Dashboard.jsx
import React from 'react';
import { Link } from 'react-router-dom';
import { useQueue } from '../../context/QueueContext';
import StatCard from '../../components/cards/StatCard';
import Button from '../../components/common/Button';
import TokenStub from '../../components/queue/TokenStub';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import {
  Users,
  Clock,
  CheckCircle2,
  FastForward,
  Play,
  Pause,
  ArrowRight,
  Stethoscope,
  BellRing
} from 'lucide-react';

export default function DoctorDashboard() {
  const {
    queueData,
    loading,
    actionLoading,
    error,
    loadQueue,
    callNext,
    pauseQueue,
    resumeQueue,
    skipPatient,
    completeConsultation,
    startConsultation
  } = useQueue();

  if (loading && !queueData) {
    return <LoadingSpinner message="Loading doctor consultation queue..." />;
  }

  if (error && !queueData) {
    return <ErrorBanner error={error} onRetry={() => loadQueue()} />;
  }

  if (!queueData) {
    return <ErrorBanner message="No linked doctor queue found for this user account." />;
  }

  const { doctor, queue, activeCalled, activeInRoom, waitingCount, totalToday, completedToday } = queueData;
  const isPaused = queue?.status === 'paused';

  return (
    <div className="space-y-8 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-teal-600 font-mono">
            PHYSICIAN OPD CONSOLE
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 mt-0.5">
            {doctor?.name || 'Doctor Station'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {doctor?.department?.name || 'OPD'} • {doctor?.roomNumber}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {isPaused ? (
            <Button
              size="sm"
              variant="warning"
              icon={Play}
              disabled={actionLoading}
              onClick={() => resumeQueue(doctor.id)}
            >
              Resume Queue
            </Button>
          ) : (
            <Button
              size="sm"
              variant="outline"
              icon={Pause}
              disabled={actionLoading}
              onClick={() => pauseQueue(doctor.id, 'Doctor attending emergency round')}
            >
              Pause Queue
            </Button>
          )}

          <Button
            size="md"
            variant="call"
            icon={BellRing}
            isLoading={actionLoading}
            disabled={isPaused || Boolean(activeCalled || activeInRoom) || actionLoading}
            onClick={() => callNext(doctor.id)}
          >
            Call Next Patient
          </Button>
        </div>
      </div>

      {/* Queue Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard
          title="In Queue (Waiting)"
          value={String(waitingCount)}
          subtitle="Checked in and ready"
          icon={Users}
          color="blue"
        />
        <StatCard
          title="Consulted Today"
          value={String(completedToday)}
          subtitle="Consultations completed"
          icon={CheckCircle2}
          color="emerald"
        />
        <StatCard
          title="Current Serving"
          value={activeInRoom ? `#${activeInRoom.tokenNumber}` : activeCalled ? `#${activeCalled.tokenNumber}` : 'None'}
          subtitle={activeInRoom ? 'In Room' : activeCalled ? 'Called' : 'Idle'}
          icon={Stethoscope}
          color="violet"
        />
        <StatCard
          title="Total Tokens"
          value={String(totalToday)}
          subtitle="Booked for today"
          icon={Clock}
          color="teal"
        />
      </div>

      {/* Currently Serving or Called Patient Spotlight */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold font-display uppercase tracking-wider text-slate-900">
            Active Patient in OPD Station
          </h3>
          <Link to="/doctor/queue" className="text-xs font-semibold text-teal-600 hover:underline flex items-center gap-1">
            Open Full Queue Console <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {activeInRoom ? (
          <div className="p-6 rounded-3xl bg-emerald-50/80 border border-emerald-200 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-mono uppercase font-bold text-emerald-800 block">
                  IN CONSULTATION NOW
                </span>
                <h2 className="text-2xl font-bold font-display text-emerald-950 mt-1">
                  Token #{activeInRoom.tokenNumber} — {activeInRoom.patientName}
                </h2>
                <p className="text-xs text-emerald-700 mt-0.5">
                  Type: {activeInRoom.type} • Phone: {activeInRoom.patientPhone}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Link to={`/doctor/consultation/${activeInRoom.id}`}>
                  <Button variant="primary" size="md">
                    Open Consultation Notes & Prescription
                  </Button>
                </Link>
                <Button
                  variant="outline"
                  size="md"
                  disabled={actionLoading}
                  onClick={() => completeConsultation(activeInRoom.id, 'Consultation completed from dashboard.', doctor.id)}
                >
                  Quick Complete
                </Button>
              </div>
            </div>
          </div>
        ) : activeCalled ? (
          <div className="p-6 rounded-3xl bg-violet-50/80 border border-violet-200 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-mono uppercase font-bold text-violet-800 block">
                  TOKEN CALLED — PATIENT ENTERING
                </span>
                <h2 className="text-2xl font-bold font-display text-violet-950 mt-1">
                  Token #{activeCalled.tokenNumber} — {activeCalled.patientName}
                </h2>
                <p className="text-xs text-violet-700 mt-0.5">
                  Patient alerted via mobile push and waiting hall display.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="brand"
                  size="md"
                  icon={Play}
                  disabled={actionLoading}
                  onClick={() => startConsultation(activeCalled.id, doctor.id)}
                >
                  Start Consultation
                </Button>
                <Button
                  variant="warning"
                  size="md"
                  icon={FastForward}
                  disabled={actionLoading}
                  onClick={() => skipPatient(activeCalled.id, doctor.id)}
                >
                  Skip
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-8 rounded-3xl bg-white border border-slate-200 text-center space-y-3">
            <Stethoscope className="w-10 h-10 text-slate-300 mx-auto" />
            <h4 className="text-base font-bold font-display text-slate-900">
              Station is Ready for Next Patient
            </h4>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              There are {waitingCount} patients checked in and ready in the waiting lobby. Click Call Next to summon the next patient.
            </p>
            <Button
              variant="call"
              size="md"
              icon={BellRing}
              isLoading={actionLoading}
              disabled={isPaused || waitingCount === 0 || actionLoading}
              onClick={() => callNext(doctor.id)}
            >
              Call Next Patient
            </Button>
          </div>
        )}
      </div>

      {/* Up Next in Line Queue List Preview */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold font-display uppercase tracking-wider text-slate-900">
          Up Next in Today's Queue
        </h3>
        <div className="space-y-2.5">
          {(queueData.appointments || [])
            .filter((a) => ['CHECKED_IN', 'WAITING'].includes(a.status))
            .slice(0, 4)
            .map((apt) => (
              <TokenStub key={apt.id} appointment={apt} variant="stub-row" />
            ))}
        </div>
      </div>
    </div>
  );
}
