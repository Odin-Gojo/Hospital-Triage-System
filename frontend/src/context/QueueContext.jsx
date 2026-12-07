// frontend/src/context/QueueContext.jsx
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  getDoctorQueue,
  callNext as apiCallNext,
  skipPatient as apiSkipPatient,
  recallPatient as apiRecallPatient,
  startConsultation as apiStartConsultation,
  completeConsultation as apiCompleteConsultation,
  markNoShow as apiMarkNoShow,
  pauseQueue as apiPauseQueue,
  resumeQueue as apiResumeQueue
} from '../services/api/queueApi';
import { checkInPatient as apiCheckIn } from '../services/api/receptionApi';
import { USE_MOCK } from '../services/api/httpClient';
import realtime from '../services/realtime';
import { useAuth } from './AuthContext';
import { useNotifications } from './NotificationContext';

const QueueContext = createContext(null);

export function QueueProvider({ children }) {
  const { currentUser } = useAuth();
  const { addToast } = useNotifications();
  const [activeDoctorId, setActiveDoctorId] = useState(() =>
    USE_MOCK ? 'doc-1' : currentUser?.linkedDoctorId || null
  );
  const [queueData, setQueueData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [lastAnnouncement, setLastAnnouncement] = useState('');

  // Keep activeDoctorId synchronized with authenticated doctor profile
  useEffect(() => {
    if (currentUser?.linkedDoctorId) {
      setActiveDoctorId(currentUser.linkedDoctorId);
    } else if (!USE_MOCK) {
      setActiveDoctorId(null);
      setQueueData(null);
    } else {
      setActiveDoctorId('doc-1');
    }
  }, [currentUser?.linkedDoctorId, currentUser?.role]);

  useEffect(() => {
    if (USE_MOCK) return undefined;
    return realtime.subscribeConnection(({ isReconnecting: reconnecting }) => {
      setIsReconnecting(reconnecting);
    });
  }, []);

  const loadQueue = useCallback(
    async (doctorId = activeDoctorId) => {
      if (!doctorId) return;
      try {
        setLoading(true);
        setError(null);
        const res = await getDoctorQueue(doctorId);
        setQueueData(res.data);
      } catch (err) {
        console.error('Error loading doctor queue:', err);
        setError(err.message || 'Failed to load doctor queue.');
      } finally {
        setLoading(false);
      }
    },
    [activeDoctorId]
  );

  useEffect(() => {
    if (activeDoctorId && currentUser && ['doctor', 'admin'].includes(currentUser.role)) {
      loadQueue(activeDoctorId);
    }
  }, [activeDoctorId, currentUser, loadQueue]);

  // Subscribe to real-time updates for active doctor
  useEffect(() => {
    if (!activeDoctorId || !currentUser) return;
    if (!['doctor', 'receptionist', 'admin'].includes(currentUser.role)) return;

    const unsubscribe = realtime.subscribeDoctor(
      activeDoctorId,
      (eventPayload) => {
        loadQueue(activeDoctorId);

        const tok = eventPayload.data?.currentToken ?? eventPayload.data?.queue?.currentToken;
        if (tok) {
          setLastAnnouncement(
            `Queue update: Token #${tok} active for doctor queue.`
          );
        }
      },
      { mode: 'staff' }
    );

    return () => unsubscribe();
  }, [activeDoctorId, currentUser, loadQueue]);

  const runMutation = async (fn, targetDoctorId = activeDoctorId) => {
    try {
      setActionLoading(true);
      return await fn();
    } catch (err) {
      if (err.code === 'RACE_CONFLICT' || err.code === 'INVALID_TRANSITION') {
        await loadQueue(targetDoctorId);
      }
      addToast({
        title: 'Action Failed',
        message: err.message || 'Could not complete queue action.',
        type: 'error'
      });
      throw err;
    } finally {
      setActionLoading(false);
    }
  };

  const callNext = async (doctorId = activeDoctorId) => {
    return runMutation(async () => {
      const res = await apiCallNext(doctorId, undefined, currentUser?.id || 'doctor');
      addToast({
        title: `Token #${res.data.tokenNumber} Called`,
        message: `${res.data.patientName} has been called into consultation.`,
        type: 'success'
      });
      await loadQueue(doctorId);
      return res.data;
    }, doctorId);
  };

  const skipPatient = async (appointmentId, doctorId = activeDoctorId) => {
    return runMutation(async () => {
      const res = await apiSkipPatient(appointmentId, doctorId, currentUser?.id);
      addToast({
        title: 'Patient Skipped',
        message: `Token #${res.data.tokenNumber} marked skipped and can be recalled later.`,
        type: 'warning'
      });
      await loadQueue(doctorId);
      return res.data;
    }, doctorId);
  };

  const recallPatient = async (appointmentId, doctorId = activeDoctorId) => {
    return runMutation(async () => {
      const res = await apiRecallPatient(appointmentId, doctorId, currentUser?.id);
      addToast({
        title: 'Patient Recalled',
        message: `Token #${res.data.tokenNumber} recalled to the checked-in queue.`,
        type: 'success'
      });
      await loadQueue(doctorId);
      return res.data;
    }, doctorId);
  };

  const startConsultation = async (appointmentId, doctorId = activeDoctorId) => {
    return runMutation(async () => {
      const res = await apiStartConsultation(appointmentId, doctorId, currentUser?.id);
      addToast({
        title: 'Consultation In Progress',
        message: `Consultation started with ${res.data.patientName}.`,
        type: 'info'
      });
      await loadQueue(doctorId);
      return res.data;
    }, doctorId);
  };

  const completeConsultation = async (appointmentId, notes, doctorId = activeDoctorId) => {
    return runMutation(async () => {
      const res = await apiCompleteConsultation(appointmentId, notes, doctorId, currentUser?.id);
      addToast({
        title: 'Consultation Completed',
        message: `Token #${res.data.tokenNumber} consultation completed.`,
        type: 'success'
      });
      await loadQueue(doctorId);
      return res.data;
    }, doctorId);
  };

  const markNoShow = async (appointmentId, doctorId = activeDoctorId) => {
    return runMutation(async () => {
      const res = await apiMarkNoShow(appointmentId, doctorId);
      addToast({
        title: 'Marked No-Show',
        message: `Token #${res.data.tokenNumber} marked as NO_SHOW.`,
        type: 'warning'
      });
      await loadQueue(doctorId);
      return res.data;
    }, doctorId);
  };

  const checkIn = async (appointmentId) => {
    return runMutation(async () => {
      const res = await apiCheckIn(appointmentId, currentUser?.id);
      addToast({
        title: 'Checked In',
        message: `Token #${res.data.tokenNumber} has been checked in to the active queue.`,
        type: 'success'
      });
      await loadQueue(activeDoctorId);
      return res.data;
    });
  };

  const pauseQueue = async (doctorId = activeDoctorId, reason) => {
    return runMutation(async () => {
      const res = await apiPauseQueue(doctorId, undefined, reason);
      await loadQueue(doctorId);
      addToast({ title: 'Queue Paused', message: 'Doctor queue is now paused.', type: 'warning' });
      return res.data;
    }, doctorId);
  };

  const resumeQueue = async (doctorId = activeDoctorId) => {
    return runMutation(async () => {
      const res = await apiResumeQueue(doctorId, undefined);
      await loadQueue(doctorId);
      addToast({ title: 'Queue Resumed', message: 'Doctor queue is active again.', type: 'success' });
      return res.data;
    }, doctorId);
  };

  const value = {
    activeDoctorId,
    setActiveDoctorId,
    queueData,
    loading,
    actionLoading,
    error,
    isReconnecting,
    loadQueue,
    callNext,
    skipPatient,
    recallPatient,
    startConsultation,
    completeConsultation,
    markNoShow,
    checkIn,
    pauseQueue,
    resumeQueue,
    lastAnnouncement
  };

  return (
    <QueueContext.Provider value={value}>
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {lastAnnouncement}
      </div>
      {children}
    </QueueContext.Provider>
  );
}

export function useQueue() {
  const context = useContext(QueueContext);
  if (!context) throw new Error('useQueue must be used within a QueueProvider');
  return context;
}
