// frontend/src/pages/patient/BookToken.jsx
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getDoctorById } from '../../services/api/doctorApi';
import { bookToken } from '../../services/api/appointmentApi';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import Modal from '../../components/common/Modal';
import { getTodayDateString } from '../../utils/formatTime';
import { Calendar, Clock, Stethoscope, MapPin, CheckCircle2, AlertCircle } from 'lucide-react';

export default function BookToken() {
  const { doctorId } = useParams();
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const [selectedDate, setSelectedDate] = useState(getTodayDateString());
  const [selectedSlot, setSelectedSlot] = useState('10:00 AM');
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const timeSlots = [
    '09:00 AM',
    '09:15 AM',
    '09:30 AM',
    '09:45 AM',
    '10:00 AM',
    '10:15 AM',
    '10:30 AM',
    '10:45 AM',
    '11:00 AM',
    '11:15 AM',
    '11:30 AM',
    '02:00 PM',
    '02:15 PM',
    '02:30 PM',
    '02:45 PM',
    '03:00 PM',
    '03:15 PM',
    '03:30 PM'
  ];

  useEffect(() => {
    async function loadDoc() {
      try {
        setLoading(true);
        const res = await getDoctorById(doctorId || 'doc-1');
        setDoctor(res.data);
      } catch (err) {
        setError(err.message || 'Failed to load doctor profile');
      } finally {
        setLoading(false);
      }
    }
    loadDoc();
  }, [doctorId]);

  const handleFinalizeBooking = async () => {
    if (!currentUser?.id) {
      navigate('/login');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      const res = await bookToken({
        patientId: currentUser.id,
        doctorId: doctor.id,
        date: selectedDate,
        slotTime: selectedSlot
      });
      setShowConfirmModal(false);
      navigate(`/patient/confirmation/${res.data.id}`);
    } catch (err) {
      setShowConfirmModal(false);
      setError(err.message || 'Booking failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading doctor schedule..." />;
  if (!doctor) return <ErrorBanner message="Doctor not found" />;

  return (
    <div className="max-w-2xl mx-auto py-6 text-left space-y-6">
      {/* Header */}
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-teal-600 font-mono">
          DIGITAL TOKEN BOOKING
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 mt-1">
          Book Token for {doctor.name}
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Select date and slot. Your sequential digital token number will be issued instantly.
        </p>
      </div>

      {error && <ErrorBanner error={error} />}

      {/* Doctor Info Card */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-start gap-4">
        <img
          src={doctor.avatar}
          alt={doctor.name}
          className="w-16 h-16 rounded-2xl object-cover border border-slate-100"
        />
        <div className="space-y-1">
          <h3 className="text-base font-bold font-display text-slate-900">{doctor.name}</h3>
          <p className="text-xs font-semibold text-teal-700">{doctor.department?.name}</p>
          <p className="text-xs text-slate-500">{doctor.qualification}</p>
          <div className="flex items-center gap-3 text-xs text-slate-600 pt-1">
            <span className="flex items-center gap-1 font-mono">
              <MapPin className="w-3.5 h-3.5 text-slate-400" /> {doctor.roomNumber}
            </span>
            <span>•</span>
            <span className="font-mono font-bold text-slate-800">₹{doctor.consultationFee} Fee</span>
          </div>
        </div>
      </div>

      {/* Slot Picker Form */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 font-mono">
            1. Select Consultation Date
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[0, 1, 2].map((offset) => {
              const d = new Date();
              d.setDate(d.getDate() + offset);
              const dateStr = d.toISOString().split('T')[0];
              const isToday = offset === 0;
              const isSelected = selectedDate === dateStr;

              return (
                <button
                  key={dateStr}
                  type="button"
                  onClick={() => setSelectedDate(dateStr)}
                  className={`p-3 rounded-2xl border text-left transition-all ${
                    isSelected
                      ? 'border-teal-600 bg-teal-50 text-teal-900 font-bold shadow-xs'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <span className="text-[11px] font-mono uppercase block text-slate-400">
                    {isToday ? 'Today' : offset === 1 ? 'Tomorrow' : d.toLocaleDateString(undefined, { weekday: 'short' })}
                  </span>
                  <span className="text-sm font-bold block mt-0.5">
                    {d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 font-mono">
            2. Choose Preferred Arrival Slot Window
          </label>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {timeSlots.map((slot) => {
              const isSelected = selectedSlot === slot;
              return (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setSelectedSlot(slot)}
                  className={`py-2 px-3 rounded-xl border text-xs font-mono font-medium transition-all ${
                    isSelected
                      ? 'border-teal-600 bg-teal-600 text-white font-bold shadow-sm'
                      : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'
                  }`}
                >
                  {slot}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 block font-mono">Selected:</span>
            <span className="text-sm font-bold text-slate-900 font-mono">
              {selectedDate} • {selectedSlot}
            </span>
          </div>

          {/* Explicit Confirmation Trigger (FR-F5: No silent auto-book) */}
          <Button
            variant="primary"
            size="md"
            onClick={() => setShowConfirmModal(true)}
          >
            Review & Confirm Booking
          </Button>
        </div>
      </div>

      {/* Explicit Confirmation Modal */}
      <Modal
        isOpen={showConfirmModal}
        onClose={() => setShowConfirmModal(false)}
        title="Confirm Appointment Token"
      >
        <div className="space-y-4 text-left">
          <p className="text-xs text-slate-500">
            Please review the details below. Once confirmed, your unique digital token will be issued.
          </p>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-500">Physician:</span>
              <span className="font-bold text-slate-900">{doctor.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Department:</span>
              <span className="font-medium text-slate-800">{doctor.department?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">OPD Room:</span>
              <span className="font-bold text-teal-700">{doctor.roomNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Date & Slot:</span>
              <span className="font-mono font-bold text-slate-900">{selectedDate} • {selectedSlot}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Patient:</span>
              <span className="font-semibold text-slate-900">{currentUser?.name || 'Self'}</span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowConfirmModal(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={CheckCircle2}
              isLoading={submitting}
              onClick={handleFinalizeBooking}
            >
              Confirm & Issue Token
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
