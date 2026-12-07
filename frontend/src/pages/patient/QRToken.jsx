// frontend/src/pages/patient/QRToken.jsx
import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { getAppointmentById } from '../../services/api/appointmentApi';
import { generateQrPayload } from '../../utils/qrPayload';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import Button from '../../components/common/Button';
import { Printer, Clock, ArrowLeft, ShieldCheck, Stethoscope } from 'lucide-react';

export default function QRToken() {
  const { appointmentId } = useParams();
  const [appointment, setAppointment] = useState(null);
  const [loading, setLoading] = useState(true);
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
      } catch (err) {
        setError(err.message || 'Appointment not found');
      } finally {
        setLoading(false);
      }
    }
    loadApt();
  }, [appointmentId]);

  if (loading) return <LoadingSpinner message="Generating your verified QR token..." />;
  if (error || !appointment) return <ErrorBanner error={error} />;

  const qrData = generateQrPayload(appointment.id, appointment.tokenNumber, appointment.doctorId);

  return (
    <div className="max-w-md mx-auto py-6 text-left space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200 no-print">
        <Link to="/patient/dashboard" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800">
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </Link>
        <Button size="sm" variant="outline" icon={Printer} onClick={() => window.print()}>
          Print Ticket
        </Button>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-stub p-8 text-center space-y-6">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-bold font-mono uppercase">
            <Stethoscope className="w-3.5 h-3.5 text-teal-600" />
            <span>OPD Digital Token</span>
          </div>
          <h2 className="text-xl font-bold font-display text-slate-900 mt-2">
            {appointment.hospital?.name || 'Metro General Hospital'}
          </h2>
          <p className="text-xs text-slate-500">
            {appointment.department?.name || 'Department'} • {appointment.doctor?.name}
          </p>
        </div>

        <div className="py-2">
          <span className="text-xs font-mono uppercase font-bold text-slate-400 block tracking-widest">
            YOUR TOKEN NUMBER
          </span>
          <div className="font-mono text-6xl font-black text-slate-900 tracking-tight mt-1">
            #{String(appointment.tokenNumber).padStart(2, '0')}
          </div>
          <div className="mt-2">
            <Badge status={appointment.status} size="md" />
          </div>
        </div>

        <div className="p-4 bg-white rounded-2xl border-2 border-slate-200 inline-block shadow-sm">
          <QRCodeSVG
            value={qrData}
            size={200}
            level="M"
            includeMargin={true}
            aria-label={`Digital QR Code for Token #${appointment.tokenNumber}`}
          />
        </div>

        <div className="space-y-1 font-mono text-xs">
          <p className="font-bold text-slate-700">
            REFERENCE: <span className="text-slate-900">{appointment.id}</span>
          </p>
          <p className="text-[11px] text-slate-400">
            Consultation Slot: {appointment.date} • {appointment.slotTime}
          </p>
          <p className="text-[11px] text-teal-700 font-sans font-medium flex items-center justify-center gap-1 mt-1">
            <ShieldCheck className="w-3.5 h-3.5 text-teal-600" /> Safe Token (Encodes reference only, zero PII)
          </p>
        </div>

        <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Room: <strong className="text-slate-800">{appointment.doctor?.roomNumber}</strong></span>
          <Link to={`/patient/queue/${appointment.id}`} className="text-teal-600 font-bold hover:underline flex items-center gap-1 no-print">
            <Clock className="w-3.5 h-3.5" /> Track Live Queue
          </Link>
        </div>
      </div>
    </div>
  );
}
