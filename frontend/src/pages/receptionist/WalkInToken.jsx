// frontend/src/pages/receptionist/WalkInToken.jsx
import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { getDoctors } from '../../services/api/doctorApi';
import { registerWalkIn } from '../../services/api/receptionApi';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Button from '../../components/common/Button';
import TokenStub from '../../components/queue/TokenStub';
import ErrorBanner from '../../components/common/ErrorBanner';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { Ticket, User, Phone, Sparkles, Printer, PlusCircle } from 'lucide-react';

export default function WalkInToken() {
  const location = useLocation();
  const prefill = location.state || {};

  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const [name, setName] = useState(prefill.name || '');
  const [phone, setPhone] = useState(prefill.phone || '');
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [priority, setPriority] = useState(false);
  const [notes, setNotes] = useState('');

  const [generatedAppointment, setGeneratedAppointment] = useState(null);

  useEffect(() => {
    async function loadDocs() {
      try {
        setLoading(true);
        setError(null);
        const res = await getDoctors();
        setDoctors(res.data || []);
        if ((res.data || []).length > 0) {
          setSelectedDoctorId(res.data[0].id);
        }
      } catch (err) {
        setError(err.message || 'Failed to load physicians directory.');
      } finally {
        setLoading(false);
      }
    }
    loadDocs();
  }, []);

  const handleIssueToken = async (e) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !selectedDoctorId) {
      setError('Please fill in patient name, phone, and target doctor.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      const res = await registerWalkIn({
        name,
        phone,
        doctorId: selectedDoctorId,
        priority,
        notes
      });
      const selectedDoctor = doctors.find((d) => d.id === selectedDoctorId) || null;
      setGeneratedAppointment({
        ...res.data,
        doctor: res.data.doctor || selectedDoctor,
        department: res.data.department || selectedDoctor?.department || null,
        doctorName: res.data.doctorName || selectedDoctor?.name || 'Doctor',
        departmentName: res.data.departmentName || selectedDoctor?.department?.name || '',
        roomNumber: res.data.roomNumber || selectedDoctor?.roomNumber || ''
      });
    } catch (err) {
      setError(err.message || 'Token generation failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetForNext = () => {
    setName('');
    setPhone('');
    setPriority(false);
    setNotes('');
    setGeneratedAppointment(null);
  };

  if (loading) return <LoadingSpinner message="Loading hospital departments & physicians..." />;

  const doctorOptions = doctors.map((d) => ({
    value: d.id,
    label: `${d.name} (${d.department?.name || 'OPD'} - ${d.roomNumber})`
  }));

  return (
    <div className="max-w-2xl mx-auto py-6 text-left space-y-6">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-teal-600 font-mono">
          FRONT DESK WALK-IN ISSUER
        </span>
        <h1 className="text-2xl font-bold font-display text-slate-900 mt-0.5">
          Issue Walk-in Digital Token
        </h1>
        <p className="text-xs text-slate-500">
          Fast registration under 30 seconds. Patient immediately joins the active live queue.
        </p>
      </div>

      {error && <ErrorBanner error={error} />}

      {generatedAppointment ? (
        <div className="space-y-6">
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between">
            <span className="font-bold">
              Walk-in Token #{generatedAppointment.tokenNumber} issued successfully!
            </span>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" icon={Printer} onClick={() => window.print()}>
                Print Slip
              </Button>
              <Button size="sm" variant="primary" icon={PlusCircle} onClick={handleResetForNext}>
                Issue Next Token
              </Button>
            </div>
          </div>

          <TokenStub appointment={generatedAppointment} variant="stub-full" showQr={true} />
        </div>
      ) : (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm">
          <form onSubmit={handleIssueToken} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Patient Full Name"
                icon={User}
                placeholder="e.g. Arthur Dent"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />

              <Input
                label="Contact Phone"
                icon={Phone}
                placeholder="9876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </div>

            <Select
              label="Select Consulting Physician & OPD Clinic"
              options={doctorOptions}
              value={selectedDoctorId}
              onChange={(e) => setSelectedDoctorId(e.target.value)}
              required
            />

            <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 text-left">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={priority}
                  onChange={(e) => setPriority(e.target.checked)}
                  className="mt-1 rounded text-teal-600 focus:ring-teal-500 w-4 h-4"
                />
                <div>
                  <span className="text-xs font-bold text-amber-900 flex items-center gap-1 font-mono uppercase">
                    <Sparkles className="w-3.5 h-3.5 text-amber-600" /> Mark as Emergency Priority Token
                  </span>
                  <p className="text-[11px] text-amber-800 mt-0.5">
                    Operational staff convenience to fast-track acute walk-in patients (Not a clinical diagnostic triage engine).
                  </p>
                </div>
              </label>
            </div>

            <Input
              label="Front Desk Triage Notes (Optional)"
              placeholder="e.g. Acute chest discomfort / Wheelchair assistance"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full"
              isLoading={submitting}
              icon={Ticket}
            >
              Generate Token & Check-in Patient
            </Button>
          </form>
        </div>
      )}
    </div>
  );
}
