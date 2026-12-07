// frontend/src/pages/doctor/TodaysQueue.jsx
import React, { useState } from 'react';
import { useQueue } from '../../context/QueueContext';
import QueueTable from '../../components/queue/QueueTable';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import Modal from '../../components/common/Modal';
import {
  BellRing,
  FastForward,
  CheckCircle2,
  Play,
  Pause,
  UserX
} from 'lucide-react';

export default function TodaysQueue() {
  const {
    queueData,
    loading,
    actionLoading,
    error,
    loadQueue,
    callNext,
    skipPatient,
    recallPatient,
    startConsultation,
    completeConsultation,
    markNoShow,
    pauseQueue,
    resumeQueue
  } = useQueue();

  const [completingApt, setCompletingApt] = useState(null);
  const [completeNotes, setCompleteNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (loading && !queueData) {
    return <LoadingSpinner message="Syncing doctor queue list..." />;
  }

  if (error && !queueData) {
    return <ErrorBanner error={error} onRetry={() => loadQueue()} />;
  }

  if (!queueData) {
    return <ErrorBanner message="No active doctor profile linked to this account." />;
  }

  const { doctor, queue, activeCalled, activeInRoom, appointments, waitingCount } = queueData;
  const isPaused = queue?.status === 'paused';

  const handleAction = async (actionType, appointmentId) => {
    if (actionType === 'start') {
      await startConsultation(appointmentId, doctor.id);
    } else if (actionType === 'skip') {
      await skipPatient(appointmentId, doctor.id);
    } else if (actionType === 'recall') {
      await recallPatient(appointmentId, doctor.id);
    } else if (actionType === 'complete') {
      const apt = appointments.find((a) => a.id === appointmentId);
      setCompletingApt(apt);
      setCompleteNotes(apt?.notes || '');
    }
  };

  const handleFinalizeComplete = async () => {
    if (!completingApt) return;
    try {
      setSubmitting(true);
      await completeConsultation(completingApt.id, completeNotes, doctor.id);
      setCompletingApt(null);
    } catch {
      // Toast already emitted by QueueContext
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-teal-600 font-mono">
            OPD QUEUE RUNNER
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 mt-0.5">
            Today's Queue Control Station
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage consultations with atomic state safety: Call Next, Skip, Recall, and Complete.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isPaused ? (
            <Button
              size="sm"
              variant="warning"
              icon={Play}
              disabled={actionLoading}
              onClick={() => resumeQueue(doctor.id)}
            >
              Resume Station
            </Button>
          ) : (
            <Button
              size="sm"
              variant="outline"
              icon={Pause}
              disabled={actionLoading}
              onClick={() => pauseQueue(doctor.id, 'Doctor break')}
            >
              Pause Station
            </Button>
          )}

          <Button
            size="md"
            variant="call"
            icon={BellRing}
            isLoading={actionLoading}
            disabled={isPaused || waitingCount === 0 || Boolean(activeCalled || activeInRoom) || actionLoading}
            onClick={() => callNext(doctor.id)}
          >
            Call Next Patient
          </Button>
        </div>
      </div>

      {/* Pinned Active Patient Panel */}
      {(activeInRoom || activeCalled) && (
        <div
          className={`p-6 rounded-3xl border shadow-sm transition-all ${
            activeCalled
              ? 'bg-violet-50/90 border-violet-300 ring-2 ring-violet-400/40'
              : 'bg-emerald-50/90 border-emerald-300 ring-2 ring-emerald-400/40'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-slate-500">
                  {activeInRoom ? 'CURRENTLY CONSULTING' : 'CALL ACTIVE — AWAITING ENTRY'}
                </span>
                <Badge status={activeInRoom ? 'IN_PROGRESS' : 'CALLED'} size="sm" />
              </div>

              <div className="flex items-center gap-3">
                <span className="font-mono text-4xl font-black text-slate-900">
                  #{activeInRoom ? activeInRoom.tokenNumber : activeCalled.tokenNumber}
                </span>
                <div>
                  <h3 className="text-lg font-bold font-display text-slate-900">
                    {activeInRoom ? activeInRoom.patientName : activeCalled.patientName}
                  </h3>
                  <p className="text-xs text-slate-600">
                    Slot: {activeInRoom?.slotTime || activeCalled?.slotTime} • Type: {activeInRoom?.type || activeCalled?.type}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              {activeCalled && (
                <Button
                  variant="brand"
                  size="md"
                  icon={Play}
                  disabled={actionLoading}
                  onClick={() => startConsultation(activeCalled.id, doctor.id)}
                >
                  Start Consult
                </Button>
              )}

              {activeInRoom && (
                <Button
                  variant="primary"
                  size="md"
                  icon={CheckCircle2}
                  disabled={actionLoading}
                  onClick={() => handleAction('complete', activeInRoom.id)}
                >
                  Complete Consultation
                </Button>
              )}

              {activeCalled && (
                <>
                  <Button
                    variant="warning"
                    size="md"
                    icon={FastForward}
                    disabled={actionLoading}
                    onClick={() => skipPatient(activeCalled.id, doctor.id)}
                  >
                    Skip Patient
                  </Button>
                  <Button
                    variant="outline"
                    size="md"
                    icon={UserX}
                    disabled={actionLoading}
                    onClick={() => markNoShow(activeCalled.id, doctor.id)}
                  >
                    No-Show
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Filterable Queue Table */}
      <QueueTable
        appointments={appointments}
        onAction={handleAction}
      />

      {/* Complete Consultation Modal with Notes Input */}
      <Modal
        isOpen={Boolean(completingApt)}
        onClose={() => setCompletingApt(null)}
        title="Complete Patient Consultation"
      >
        <div className="space-y-4 text-left">
          <p className="text-xs text-slate-500">
            Confirm completion for Token #{completingApt?.tokenNumber} ({completingApt?.patientName}).
          </p>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-mono">
              Clinical Consultation Notes & Observations
            </label>
            <textarea
              rows="3"
              value={completeNotes}
              onChange={(e) => setCompleteNotes(e.target.value)}
              placeholder="e.g. ECG examined, prescribed beta-blockers for 14 days, follow-up in 2 weeks."
              className="w-full rounded-xl border border-slate-300 p-3 text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button size="sm" variant="outline" onClick={() => setCompletingApt(null)}>
              Cancel
            </Button>
            <Button
              size="sm"
              variant="primary"
              icon={CheckCircle2}
              isLoading={submitting}
              onClick={handleFinalizeComplete}
            >
              Finalize & Complete
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
