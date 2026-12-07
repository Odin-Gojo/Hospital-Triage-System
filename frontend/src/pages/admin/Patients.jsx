// frontend/src/pages/admin/Patients.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { getAdminPatients, getPatientAppointmentsForAudit } from '../../services/api/patientsApi';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import Badge from '../../components/common/Badge';
import { Search, History, ShieldAlert } from 'lucide-react';

export default function AdminPatients() {
  const { currentUser } = useAuth();
  const [patients, setPatients] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedPatient, setSelectedPatient] = useState(null);
  const [patientAppointments, setPatientAppointments] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const loadPatients = useCallback(async (targetPage = page, query = search) => {
    try {
      setLoading(true);
      setError(null);
      const res = await getAdminPatients({ page: targetPage, limit: 20, q: query });
      setPatients(res.data || []);
      setTotal(res.total ?? (res.data || []).length);
    } catch (err) {
      setError(err.message || 'Failed to load patients directory.');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadPatients(page, search);
    }, 250);
    return () => clearTimeout(timer);
  }, [page, search, loadPatients]);

  const handleInspectPatient = async (patient) => {
    setSelectedPatient(patient);
    setPatientAppointments([]);
    try {
      setLoadingHistory(true);
      const res = await getPatientAppointmentsForAudit(patient.id);
      setPatientAppointments(res.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load patient audit records.');
    } finally {
      setLoadingHistory(false);
    }
  };

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-teal-600 font-mono">
            SECURITY & RECORDS
          </span>
          <h1 className="text-2xl font-bold font-display text-slate-900 mt-0.5">
            Registered Patients Directory
          </h1>
          <p className="text-xs text-slate-500">
            Read-mostly patient directory ({total} total). Access to patient records is audit-logged.
          </p>
        </div>

        <div className="relative w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search patient by name, phone, or email..."
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
          />
        </div>
      </div>

      {error && <ErrorBanner error={error} onRetry={() => loadPatients(page, search)} />}

      {loading ? (
        <LoadingSpinner message="Loading registered patients..." />
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 uppercase tracking-wider font-mono">
                  <th className="py-3 px-4">Patient Name</th>
                  <th className="py-3 px-4">Phone Contact</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {patients.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="py-8 text-center text-slate-400">
                      No patient records match your search.
                    </td>
                  </tr>
                ) : (
                  patients.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-semibold text-slate-900 font-display">
                        {p.name}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-600">
                        {p.phone || 'N/A'}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {p.email}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded text-[11px] font-bold uppercase bg-teal-50 text-teal-800 border border-teal-200">
                          {p.status || 'Active'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          icon={History}
                          onClick={() => handleInspectPatient(p)}
                        >
                          Audit View
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {total > 20 && (
        <div className="flex items-center justify-end gap-2 text-xs">
          <Button
            size="sm"
            variant="outline"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </Button>
          <span className="font-mono text-slate-600">Page {page}</span>
          <Button
            size="sm"
            variant="outline"
            disabled={page * 20 >= total}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      )}

      {/* Patient Detail & Audit Inspection Modal */}
      <Modal
        isOpen={Boolean(selectedPatient)}
        onClose={() => setSelectedPatient(null)}
        title="Patient Records (Audit Logged)"
      >
        {selectedPatient && (
          <div className="space-y-4 text-left">
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 text-xs flex items-center gap-2 font-mono">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Inspection logged to AuditLog with Admin ID #{currentUser?.id || 'admin'}.</span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
              <p><strong>Name:</strong> {selectedPatient.name}</p>
              <p><strong>Phone:</strong> {selectedPatient.phone}</p>
              <p><strong>Email:</strong> {selectedPatient.email}</p>
              <p><strong>Patient ID:</strong> {selectedPatient.id}</p>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase font-mono text-slate-700 mb-2">
                Patient Consultation History
              </h4>
              {loadingHistory ? (
                <LoadingSpinner message="Loading patient consultation logs..." />
              ) : patientAppointments.length === 0 ? (
                <p className="text-xs text-slate-500">No appointments logged for this patient.</p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {patientAppointments.map((apt) => (
                    <div
                      key={apt.id}
                      className="p-3 rounded-xl border border-slate-200 text-xs flex items-center justify-between"
                    >
                      <div>
                        <span className="font-mono font-bold">Token #{apt.tokenNumber}</span> • {apt.date} ({apt.slotTime})
                        <p className="text-slate-500 text-[11px]">{apt.notes || 'No doctor notes logged.'}</p>
                      </div>
                      <Badge status={apt.status} size="sm" />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <Button size="sm" variant="outline" onClick={() => setSelectedPatient(null)}>
                Close Record
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
