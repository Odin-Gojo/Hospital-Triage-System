// frontend/src/context/QueueContext.jsx
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  getDoctorQueue,
  callNext as apiCallNext,
  skipPatient as apiSkipPatient,
  recallPatient as apiRecallPatient,
  startConsultation as apiStartConsultation,
  completeConsultation as apiCompleteConsultation,
  pauseQueue as apiPauseQueue,
  resumeQueue as apiResumeQueue
} from '../services/api/queueApi';
import { checkInPatient as apiCheckIn } from '../services/api/receptionApi';
import realtime from '../services/realtime';
import { useAuth } from './AuthContext';
import { useNotifications } from './NotificationContext';

const QueueContext = createContext(null);

export function QueueProvider({ children }) {
  const { currentUser } = useAuth();
  const { addToast } = useNotifications();
  const [activeDoctorId, setActiveDoctorId] = useState('doc-1');
  const [queueData, setQueueData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [lastAnnouncement, setLastAnnouncement] = useState('');

  const loadQueue = useCallback(async (doctorId = activeDoctorId) => {
    if (!doctorId) return;
    try {
      setLoading(true);
      const res = await getDoctorQueue(doctorId);
      setQueueData(res.data);
    } catch (err) {
      console.error('Error loading doctor queue:', err);
    } finally {
      setLoading(false);
    }
  }, [activeDoctorId]);

  useEffect(() => {
    loadQueue(activeDoctorId);
  }, [activeDoctorId, loadQueue]);

  // Subscribe to real-time updates for active doctor
  useEffect(() => {
    if (!activeDoctorId) return;

    const unsubscribe = realtime.subscribeDoctor(activeDoctorId, (eventPayload) => {
      loadQueue(activeDoctorId);

      if (eventPayload.data?.currentToken) {
        const msg = `Queue update: Token #${eventPayload.data.currentToken} called by ${queueData?.doctor?.name || 'doctor'}.`;
        setLastAnnouncement(msg);
      }
    });

    return () => unsubscribe();
  }, [activeDoctorId, loadQueue, queueData]);

  // Doctor Action Handlers
  const callNext = async (doctorId = activeDoctorId) => {
    try {
      const res = await apiCallNext(doctorId, undefined, currentUser?.id || 'doctor');
      addToast({
        title: `Token #${res.data.tokenNumber} Called`,
        message: `${res.data.patientName} has been called into consultation.`,
        type: 'success'
      });
      await loadQueue(doctorId);
      return res.data;
    } catch (err) {
      addToast({
        title: 'Action Failed',
        message: err.message,
        type: 'error'
      });
      throw err;
    }
  };

  const skipPatient = async (appointmentId) => {
    try {
      const res = await apiSkipPatient(appointmentId, currentUser?.id);
      addToast({
        title: 'Patient Skipped',
        message: `Token #${res.data.tokenNumber} marked skipped and can be recalled later.`,
        type: 'warning'
      });
      await loadQueue(activeDoctorId);
      return res.data;
    } catch (err) {
      addToast({ title: 'Error', message: err.message, type: 'error' });
      throw err;
    }
  };

  const recallPatient = async (appointmentId) => {
    try {
      const res = await apiRecallPatient(appointmentId, currentUser?.id);
      addToast({
        title: 'Patient Recalled',
        message: `Token #${res.data.tokenNumber} recalled to CALLED status.`,
        type: 'success'
      });
      await loadQueue(activeDoctorId);
      return res.data;
    } catch (err) {
      addToast({ title: 'Error', message: err.message, type: 'error' });
      throw err;
    }
  };

  const startConsultation = async (appointmentId) => {
    try {
      const res = await apiStartConsultation(appointmentId, currentUser?.id);
      addToast({
        title: 'Consultation In Progress',
        message: `Consultation started with ${res.data.patientName}.`,
        type: 'info'
      });
      await loadQueue(activeDoctorId);
      return res.data;
    } catch (err) {
      addToast({ title: 'Error', message: err.message, type: 'error' });
      throw err;
    }
  };

  const completeConsultation = async (appointmentId, notes) => {
    try {
      const res = await apiCompleteConsultation(appointmentId, notes, currentUser?.id);
      addToast({
        title: 'Consultation Completed',
        message: `Token #${res.data.tokenNumber} consultation completed.`,
        type: 'success'
      });
      await loadQueue(activeDoctorId);
      return res.data;
    } catch (err) {
      addToast({ title: 'Error', message: err.message, type: 'error' });
      throw err;
    }
  };

  const checkIn = async (appointmentId) => {
    try {
      const res = await apiCheckIn(appointmentId, currentUser?.id);
      addToast({
        title: 'Checked In',
        message: `Token #${res.data.tokenNumber} has been checked in to the active queue.`,
        type: 'success'
      });
      await loadQueue(activeDoctorId);
      return res.data;
    } catch (err) {
      addToast({ title: 'Error', message: err.message, type: 'error' });
      throw err;
    }
  };

  const pauseQueue = async (doctorId = activeDoctorId, reason) => {
    const res = await apiPauseQueue(doctorId, undefined, reason, currentUser?.id);
    await loadQueue(doctorId);
    addToast({ title: 'Queue Paused', message: 'Doctor queue is now paused.', type: 'warning' });
    return res.data;
  };

  const resumeQueue = async (doctorId = activeDoctorId) => {
    const res = await apiResumeQueue(doctorId, undefined, currentUser?.id);
    await loadQueue(doctorId);
    addToast({ title: 'Queue Resumed', message: 'Doctor queue is active again.', type: 'success' });
    return res.data;
  };

  const value = {
    activeDoctorId,
    setActiveDoctorId,
    queueData,
    loading,
    isReconnecting,
    loadQueue,
    callNext,
    skipPatient,
    recallPatient,
    startConsultation,
    completeConsultation,
    checkIn,
    pauseQueue,
    resumeQueue,
    lastAnnouncement
  };

  return (
    <QueueContext.Provider value={value}>
      {/* Screen reader polite announcement region per FRONTEND_SPEC.md §7 / TICKETS.md SH-E1 */}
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
