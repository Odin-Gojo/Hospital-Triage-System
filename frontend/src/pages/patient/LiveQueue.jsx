// frontend/src/pages/patient/LiveQueue.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getAppointmentById, cancelAppointment } from '../../services/api/appointmentApi';
import { getQueueStatus } from '../../services/api/queueApi';
import LiveQueueTracker from '../../components/queue/LiveQueueTracker';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import realtime from '../../services/realtime';
import { QrCode, RefreshCw, XCircle, ArrowLeft } from 'lucide-react';

export default function LiveQueue() {
  const { appointmentId } = useParams();
  const [appointment, setAppointment] = useState(null);
  const [queueStatus, setQueueStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const fetchLiveState = useCallback(async () => {
    try {
      const res = await getAppointmentById(appointmentId || 'apt-104');
      setAppointment(res.data);
      if (res.data.doctorId) {
        const qRes = await getQueueStatus(res.data.doctorId);
        setQueueStatus(qRes.data);
      }
    } catch (err) {
      setError(err.message || 'Failed to sync live queue.');
    } finally {
      setLoading(false);
    }
  }, [appointmentId]);

  useEffect(() => {
    fetchLiveState();

    // Subscribe to real-time doctor queue updates
    if (appointment?.doctorId) {
      const unsub = realtime.subscribeDoctor(appointment.doctorId, () => {
        fetchLiveState();
      });
      return () => unsub();
    }
  }, [appointment?.doctorId, fetchLiveState]);

  const handleCancel = async () => {
    try {
      setCancelling(true);
      await cancelAppointment(appointment.id, 'Patient requested cancellation');
      setShowCancelModal(false);
      await fetchLiveState();
    } catch (err) {
      alert(err.message || 'Cancel failed');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <LoadingSpinner message="Connecting to live doctor queue channel..." />;
  if (error || !appointment) return <ErrorBanner error={error} onRetry={fetchLiveState} />;

  return (
    <div className="max-w-2xl mx-auto py-6 text-left space-y-6">
      {/* Top Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
        <Link to="/patient/dashboard" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800">
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </Link>

        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" icon={RefreshCw} onClick={fetchLiveState}>
            Refresh
          </Button>
          <Link to={`/patient/qr/${appointment.id}`}>
            <Button size="sm" variant="secondary" icon={QrCode}>
              View QR
            </Button>
          </Link>
        </div>
      </div>

      {/* Core Live Tracker Component */}
      <LiveQueueTracker
        appointment={appointment}
        queueStatus={queueStatus}
      />

      {/* Cancel option if still waiting or checked in */}
      {['WAITING', 'CHECKED_IN'].includes(appointment.status) && (
        <div className="pt-4 border-t border-slate-200 flex justify-end">
          <Button
            size="sm"
            variant="ghost"
            icon={XCircle}
            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
            onClick={() => setShowConfirmModal(true)}
          >
            Cancel My Token
          </Button>
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      <Modal
        isOpen={showCancelModal}
        onClose={() => setShowCancelModal(false)}
        title="Cancel Appointment Token"
      >
        <div className="space-y-4 text-left">
          <p className="text-xs text-slate-600">
            Are you sure you want to cancel Token #{appointment.tokenNumber}? This will release your position in the active queue.
          </p>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button size="sm" variant="outline" onClick={() => setShowCancelModal(false)}>
              Keep My Spot
            </Button>
            <Button size="sm" variant="danger" isLoading={cancelling} onClick={handleCancel}>
              Yes, Cancel Token
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
