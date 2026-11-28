// frontend/src/pages/receptionist/CheckIn.jsx
import React, { useState } from 'react';
import { searchPatients, checkInPatient } from '../../services/api/receptionApi';
import TokenStub from '../../components/queue/TokenStub';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import ErrorBanner from '../../components/common/ErrorBanner';
import { Search, CheckCircle, QrCode, UserCheck, AlertCircle } from 'lucide-react';

export default function ReceptionCheckIn() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [checkingInId, setCheckingInId] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const [error, setError] = useState(null);

  const handleSearch = async (e) => {
    e?.preventDefault();
    if (!query.trim()) return;

    try {
      setSearching(true);
      setError(null);
      setSuccessMsg(null);
      const res = await searchPatients(query);
      setResults(res.data);
    } catch (err) {
      setError(err.message || 'Search failed');
    } finally {
      setSearching(false);
    }
  };

  const handleCheckIn = async (appointmentId) => {
    try {
      setCheckingInId(appointmentId);
      setError(null);
      const res = await checkInPatient(appointmentId);
      setSuccessMsg(`Token #${res.data.tokenNumber} (${res.data.patientName}) successfully checked in!`);
      // Update local item status
      setResults((prev) =>
        prev.map((item) => (item.id === appointmentId ? { ...item, status: 'CHECKED_IN' } : item))
      );
    } catch (err) {
      setError(err.message || 'Check-in failed');
    } finally {
      setCheckingInId(null);
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-6 text-left space-y-6">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-teal-600 font-mono">
          ARRIVAL VERIFICATION
        </span>
        <h1 className="text-2xl font-bold font-display text-slate-900 mt-0.5">
          Patient Arrival Check-In Desk
        </h1>
        <p className="text-xs text-slate-500">
          Search patient by name, phone number, token ID, or scan their digital QR payload.
        </p>
      </div>

      {error && <ErrorBanner error={error} />}
      {successMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Search Input Bar */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
        <form onSubmit={handleSearch} className="flex gap-3">
          <div className="flex-1">
            <Input
              placeholder="Search token # (e.g. 7), patient name, or phone number..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              icon={Search}
              className="py-3"
            />
          </div>
          <Button type="submit" variant="primary" size="md" isLoading={searching}>
            Search Patient
          </Button>
        </form>

        <div className="mt-3 flex items-center gap-2 text-xs text-slate-400 font-mono">
          <span>Quick search examples:</span>
          <button
            type="button"
            onClick={() => { setQuery('7'); }}
            className="text-teal-600 hover:underline"
          >
            Token #7 (Waiting)
          </button>
          <span>•</span>
          <button
            type="button"
            onClick={() => { setQuery('Wanda'); }}
            className="text-teal-600 hover:underline"
          >
            Wanda Maximoff
          </button>
          <span>•</span>
          <button
            type="button"
            onClick={() => { setQuery('John'); }}
            className="text-teal-600 hover:underline"
          >
            Johnathan Doe
          </button>
        </div>
      </div>

      {/* Results List */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold font-display uppercase tracking-wider text-slate-900">
          Matching Appointment Records ({results.length})
        </h3>

        {results.length === 0 ? (
          <EmptyState
            icon={UserCheck}
            title="Search for waiting appointments"
            description="Enter a token number, phone, or name above to verify patient arrival."
          />
        ) : (
          <div className="space-y-3">
            {results.map((apt) => {
              const isWaiting = apt.status === 'WAITING';
              const isCheckedIn = apt.status === 'CHECKED_IN';

              return (
                <div
                  key={apt.id}
                  className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-900 border">
                        Token #{apt.tokenNumber}
                      </span>
                      <h4 className="text-base font-bold text-slate-900 font-display">
                        {apt.patientName}
                      </h4>
                      <Badge status={apt.status} size="sm" />
                    </div>
                    <p className="text-xs text-slate-500">
                      Phone: {apt.patientPhone} • Slot: {apt.slotTime} ({apt.date}) • Doctor: {apt.doctorId}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {isWaiting ? (
                      <Button
                        size="md"
                        variant="primary"
                        icon={CheckCircle}
                        isLoading={checkingInId === apt.id}
                        onClick={() => handleCheckIn(apt.id)}
                      >
                        Confirm Arrival & Check-In
                      </Button>
                    ) : isCheckedIn ? (
                      <span className="text-xs font-bold text-blue-700 bg-blue-50 px-3 py-1.5 rounded-xl border border-blue-200">
                        ✓ Patient Checked In
                      </span>
                    ) : (
                      <span className="text-xs text-slate-500 italic">
                        Status: {apt.status}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
