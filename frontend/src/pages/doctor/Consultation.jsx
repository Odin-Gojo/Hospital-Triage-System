// frontend/src/pages/doctor/Consultation.jsx
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getAppointmentById } from '../../services/api/appointmentApi';
import { completeConsultation, startConsultation } from '../../services/api/queueApi';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import { CheckCircle2, FileText, ArrowLeft } from 'lucide-react';

export default function DoctorConsultation() {
  const { appointmentId } = useParams();
  const navigate = useNavigate();

  const [appointment, setAppointment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function loadApt() {
      if (!appointmentId) {
        setError('Missing appointment ID.');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        const res = await getAppointmentById(appointmentId);
        setAppointment(res.data);
        setNotes(res.data.notes || '');

        if (res.data.status === 'CALLED') {
          await startConsultation(res.data.id, res.data.doctorId);
          const updated = await getAppointmentById(res.data.id);
          setAppointment(updated.data);
        }
      } catch (err) {
        setError(err.message || 'Failed to load consultation');
      } finally {
        setLoading(false);
      }
    }
    loadApt();
  }, [appointmentId]);

  const handleComplete = async () => {
    if (!appointment) return;
    try {
      setSaving(true);
      setError(null);
      await completeConsultation(appointment.id, notes, appointment.doctorId);
      navigate('/doctor/queue');
    } catch (err) {
      setError(err.message || 'Complete failed');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner message="Opening clinical consultation room..." />;
  if (error || !appointment) return <ErrorBanner error={error} />;

  return (
    <div className="max-w-3xl mx-auto py-6 text-left space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
        <button
          onClick={() => navigate('/doctor/queue')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Queue List
        </button>

        <Badge status={appointment.status} size="md" />
      </div>

      {/* Patient Header Banner */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-teal-50 border border-teal-200 flex flex-col items-center justify-center font-mono text-teal-800 shrink-0">
            <span className="text-[10px] font-bold uppercase">Token</span>
            <span className="text-xl font-bold leading-none">#{appointment.tokenNumber}</span>
          </div>

          <div>
            <h2 className="text-xl font-bold font-display text-slate-900">
              {appointment.patientName}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Phone: {appointment.patientPhone} • Ref: {appointment.id}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="primary"
            size="md"
            icon={CheckCircle2}
            isLoading={saving}
            onClick={handleComplete}
          >
            Complete Consultation
          </Button>
        </div>
      </div>

      {/* Clinical Notes & Diagnosis Area */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
          <FileText className="w-5 h-5 text-teal-600" />
          <h3 className="text-base font-bold font-display text-slate-900">
            Consultation Observations & Prescription
          </h3>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 font-mono">
            Doctor's Clinical Notes
          </label>
          <textarea
            rows="6"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Document symptoms, diagnosis, vitals (BP, SpO2), prescribed medication dosage, and follow-up guidance..."
            className="w-full rounded-2xl border border-slate-300 p-4 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
          />
        </div>

        <div className="pt-2 flex justify-end">
          <Button
            variant="primary"
            size="md"
            icon={CheckCircle2}
            isLoading={saving}
            onClick={handleComplete}
          >
            Save & Conclude Consultation
          </Button>
        </div>
      </div>
    </div>
  );
}
