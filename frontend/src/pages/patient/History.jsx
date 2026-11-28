// frontend/src/pages/patient/History.jsx
import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getMyAppointments, submitFeedback } from '../../services/api/appointmentApi';
import TokenStub from '../../components/queue/TokenStub';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import { History as HistoryIcon, Star, MessageSquarePlus, CheckCircle2 } from 'lucide-react';
import { formatDateTime } from '../../utils/formatTime';

export default function PatientHistory() {
  const { currentUser } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  const [feedbackApt, setFeedbackApt] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  useEffect(() => {
    async function loadData() {
      if (!currentUser?.id) return;
      try {
        setLoading(true);
        const res = await getMyAppointments(currentUser.id);
        setAppointments(res.data);
      } catch (err) {
        console.error('Failed to load history', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [currentUser]);

  const handleOpenFeedback = (apt) => {
    setFeedbackApt(apt);
    setRating(5);
    setComment('');
  };

  const handleSubmitFeedback = async (e) => {
    e.preventDefault();
    if (!feedbackApt) return;
    try {
      setSubmittingFeedback(true);
      await submitFeedback({
        appointmentId: feedbackApt.id,
        rating,
        comment,
        patientId: currentUser?.id
      });
      alert('Thank you! Your feedback has been recorded.');
      setFeedbackApt(null);
    } catch (err) {
      alert(err.message || 'Failed to submit feedback');
    } finally {
      setSubmittingFeedback(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-6 text-left space-y-6">
      <div className="pb-4 border-b border-slate-200">
        <span className="text-xs font-bold uppercase tracking-wider text-teal-600 font-mono">
          CONSULTATION ARCHIVE
        </span>
        <h1 className="text-2xl font-bold font-display text-slate-900 mt-0.5">
          Appointment & Token History
        </h1>
        <p className="text-xs text-slate-500">
          Review your previous doctor visits, token statuses, and leave doctor feedback.
        </p>
      </div>

      {loading ? (
        <LoadingSpinner message="Loading your consultation records..." />
      ) : appointments.length === 0 ? (
        <EmptyState
          icon={HistoryIcon}
          title="No appointment history found"
          description="Your completed and past appointments will appear here."
        />
      ) : (
        <div className="space-y-4">
          {appointments.map((apt) => (
            <div
              key={apt.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 border border-slate-200">
                    Token #{apt.tokenNumber}
                  </span>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">{apt.doctor?.name || 'Doctor'}</h4>
                    <span className="text-xs text-teal-700 font-medium">{apt.department?.name}</span>
                  </div>
                </div>
                <Badge status={apt.status} size="sm" />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-slate-600">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-mono block">Date & Slot</span>
                  <span className="font-semibold text-slate-800">{apt.date} • {apt.slotTime}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-mono block">Room</span>
                  <span className="font-semibold text-slate-800">{apt.doctor?.roomNumber}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-mono block">Type</span>
                  <span className="font-semibold text-slate-800 uppercase">{apt.type}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-mono block">Reference</span>
                  <span className="font-mono text-slate-700">{apt.id}</span>
                </div>
              </div>

              {/* Feedback CTA if appointment is COMPLETED (SH-F4) */}
              {apt.status === 'COMPLETED' && (
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs text-slate-500">How was your consultation experience?</span>
                  <Button
                    size="sm"
                    variant="outline"
                    icon={MessageSquarePlus}
                    onClick={() => handleOpenFeedback(apt)}
                  >
                    Give Feedback
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Feedback Modal */}
      <Modal
        isOpen={Boolean(feedbackApt)}
        onClose={() => setFeedbackApt(null)}
        title="Consultation Feedback"
      >
        <form onSubmit={handleSubmitFeedback} className="space-y-4 text-left">
          <p className="text-xs text-slate-500">
            Share your thoughts on your visit with {feedbackApt?.doctor?.name} on {feedbackApt?.date}.
          </p>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 font-mono">
              Rating
            </label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="p-1 hover:scale-110 transition-transform"
                >
                  <Star
                    className={`w-7 h-7 ${
                      star <= rating
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
              <span className="text-xs font-bold text-slate-700 ml-2 font-mono">
                {rating} of 5 Stars
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 font-mono">
              Comments & Wait Time Experience
            </label>
            <textarea
              rows="3"
              required
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Was your wait time accurate? How was the physician consultation?"
              className="w-full rounded-xl border border-slate-300 p-3 text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button size="sm" variant="outline" onClick={() => setFeedbackApt(null)}>
              Cancel
            </Button>
            <Button size="sm" variant="primary" type="submit" isLoading={submittingFeedback}>
              Submit Feedback
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
