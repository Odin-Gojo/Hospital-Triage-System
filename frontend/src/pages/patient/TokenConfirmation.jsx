// frontend/src/pages/patient/TokenConfirmation.jsx
import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getAppointmentById } from '../../services/api/appointmentApi';
import TokenStub from '../../components/queue/TokenStub';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import Button from '../../components/common/Button';
import { Clock, QrCode, Printer, CheckCircle2, ArrowRight } from 'lucide-react';

export default function TokenConfirmation() {
  const { appointmentId } = useParams();
  const [appointment, setAppointment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function loadApt() {
      try {
        setLoading(true);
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

  if (loading) return <LoadingSpinner message="Generating your verified digital token..." />;
  if (error || !appointment) return <ErrorBanner error={error} />;

  return (
    <div className="max-w-xl mx-auto py-8 text-left space-y-6">
      {/* Confirmation Banner */}
      <div className="text-center space-y-2">
        <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-2">
          <CheckCircle2 className="w-7 h-7" />
        </div>
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 font-mono">
          TOKEN ISSUED & CONFIRMED
        </span>
        <h1 className="text-2xl font-bold font-display text-slate-900">
          Token #{appointment.tokenNumber} is Ready
        </h1>
        <p className="text-xs text-slate-500 max-w-sm mx-auto">
          Save or screenshot your token ticket. You can track your position in real time below.
        </p>
      </div>

      {/* Signature stub-full ticket */}
      <TokenStub appointment={appointment} variant="stub-full" showQr={true} />

      {/* Action shortcuts */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2 no-print">
        <Link to={`/patient/queue/${appointment.id}`} className="w-full sm:w-auto">
          <Button variant="brand" icon={Clock} className="w-full">
            Open Live Queue Tracker
          </Button>
        </Link>
        <Link to={`/patient/qr/${appointment.id}`} className="w-full sm:w-auto">
          <Button variant="outline" icon={QrCode} className="w-full">
            Full QR Ticket
          </Button>
        </Link>
        <Button
          variant="secondary"
          icon={Printer}
          onClick={() => window.print()}
          className="w-full sm:w-auto"
        >
          Print Token
        </Button>
      </div>
    </div>
  );
}
