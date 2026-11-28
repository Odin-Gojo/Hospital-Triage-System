// frontend/src/pages/admin/Patients.jsx
import React, { useState, useEffect } from 'react';
import { getStoredState, saveStoredState } from '../../services/mockStore/initialStore';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Badge from '../../components/common/Badge';
import { Users, Search, History, ShieldAlert, Phone, Mail } from 'lucide-react';
import { formatDateTime } from '../../utils/formatTime';

export default function AdminPatients() {
  const { currentUser } = useAuth();
  const [patients, setPatients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [auditNotice, setAuditNotice] = useState(false);

  useEffect(() => {
    const store = getStoredState();
    const patientUsers = (store.users || []).filter((u) => u.role === 'patient');
    setPatients(patientUsers);
    setAppointments(store.appointments || []);
  }, []);

  const handleInspectPatient = (patient) => {
    // Log inspection access to AuditLog per SECURITY.md §4.2 & §7 / TICKETS SH-J4
    const store = getStoredState();
    const auditRecord = {
      id: `aud-${Date.now()}`,
      actorId: currentUser?.id || 'admin',
      actorRole: 'admin',
      action: 'INSPECT_PATIENT_RECORDS',
      targetType: 'User',
      targetId: patient.id,
      details: `Admin inspected patient appointment history for ${patient.name}`,
      timestamp: new Date().toISOString()
    };
    store.auditLogs.push(auditRecord);
    saveStoredState(store);

    setSelectedPatient(patient);
    setAuditNotice(true);
  };

  const filtered = patients.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.phone && p.phone.includes(search)) ||
      (p.email && p.email.toLowerCase().includes(search.toLowerCase()))
  );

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
            Read-mostly patient directory. Access to full patient consultation history is audit-logged.
          </p>
        </div>

        <div className="relative w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search patient by name, phone, or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500"
          />
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 uppercase tracking-wider font-mono">
                <th className="py-3 px-4">Patient Name</th>
                <th className="py-3 px-4">Phone Contact</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Role / Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((p) => (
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
              ))}
            </tbody>
          </table>
        </div>
      </div>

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
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {appointments
                  .filter((a) => a.patientId === selectedPatient.id)
                  .map((apt) => (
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
