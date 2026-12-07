// frontend/src/pages/admin/Doctors.jsx
import React, { useState, useEffect } from 'react';
import { getDoctors, createDoctor, updateDoctor } from '../../services/api/doctorApi';
import { getDepartments, getHospitals } from '../../services/api/hospitalApi';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import { Plus, Edit2 } from 'lucide-react';

export default function AdminDoctors() {
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState(null);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [qualification, setQualification] = useState('');
  const [experience, setExperience] = useState('10 years');
  const [consultationFee, setConsultationFee] = useState(70);
  const [roomNumber, setRoomNumber] = useState('OPD Room 101');
  const [avgConsultMinutes, setAvgConsultMinutes] = useState(12);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [docRes, deptRes, hospRes] = await Promise.all([
        getDoctors(),
        getDepartments(),
        getHospitals()
      ]);
      setDoctors(docRes.data || []);
      setDepartments(deptRes.data || []);
      setHospitals(hospRes.data || []);
      if ((deptRes.data || []).length > 0 && !departmentId) {
        setDepartmentId(deptRes.data[0].id);
      }
    } catch (err) {
      setError(err.message || 'Failed to load physicians directory.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenCreate = () => {
    setEditingDoc(null);
    setName('');
    setQualification('');
    setExperience('8 years');
    setConsultationFee(65);
    setRoomNumber('OPD Room 205');
    setAvgConsultMinutes(12);
    setModalOpen(true);
  };

  const handleOpenEdit = (d) => {
    setEditingDoc(d);
    setName(d.name);
    setDepartmentId(d.departmentId);
    setQualification(d.qualification);
    setExperience(d.experience);
    setConsultationFee(d.consultationFee);
    setRoomNumber(d.roomNumber);
    setAvgConsultMinutes(d.avgConsultMinutes);
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError(null);
      const matchedDept = departments.find((d) => d.id === departmentId);
      const resolvedHospitalId =
        matchedDept?.hospitalId || hospitals[0]?.id || editingDoc?.hospitalId;

      const payload = {
        name,
        departmentId,
        hospitalId: resolvedHospitalId,
        qualification,
        experience,
        consultationFee: Number(consultationFee),
        roomNumber,
        avgConsultMinutes: Number(avgConsultMinutes)
      };

      if (editingDoc) {
        await updateDoctor(editingDoc.id, payload);
      } else {
        await createDoctor(payload);
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to save doctor profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-teal-600 font-mono">
            MASTER DATA
          </span>
          <h1 className="text-2xl font-bold font-display text-slate-900 mt-0.5">
            Physicians & Specialists Directory
          </h1>
          <p className="text-xs text-slate-500">
            Configure consulting doctors, assigned OPD rooms, fees, and consultation duration paces.
          </p>
        </div>

        <Button variant="primary" icon={Plus} size="sm" onClick={handleOpenCreate}>
          Add Doctor
        </Button>
      </div>

      {error && <ErrorBanner error={error} onRetry={loadData} />}

      {loading ? (
        <LoadingSpinner message="Loading physicians directory..." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {doctors.map((doc) => (
            <div
              key={doc.id}
              className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-start gap-3.5">
                  <img
                    src={doc.avatar}
                    alt={doc.name}
                    className="w-14 h-14 rounded-2xl object-cover border border-slate-100"
                  />
                  <div>
                    <h3 className="text-base font-bold font-display text-slate-900">{doc.name}</h3>
                    <p className="text-xs font-semibold text-teal-700">{doc.department?.name}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{doc.qualification}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs p-3 bg-slate-50 rounded-2xl">
                  <div>
                    <span className="text-slate-400 uppercase font-mono text-[10px] block">Room</span>
                    <strong className="text-slate-800">{doc.roomNumber}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 uppercase font-mono text-[10px] block">Fee</span>
                    <strong className="text-slate-800 font-mono">₹{doc.consultationFee}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 uppercase font-mono text-[10px] block">Avg Pace</span>
                    <strong className="text-slate-800 font-mono">~{doc.avgConsultMinutes}m</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 uppercase font-mono text-[10px] block">Experience</span>
                    <strong className="text-slate-800">{doc.experience}</strong>
                  </div>
                </div>
              </div>

              <div className="pt-3 mt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="font-mono text-slate-400">ID: {doc.id}</span>
                <Button size="sm" variant="ghost" icon={Edit2} onClick={() => handleOpenEdit(doc)}>
                  Edit Doctor
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Doctor Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingDoc ? 'Edit Doctor Profile' : 'Add New Doctor Profile'}
      >
        <form onSubmit={handleSave} className="space-y-4 text-left">
          <Input
            label="Doctor Full Name"
            placeholder="e.g. Dr. Jane Foster"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <Select
            label="Clinical Department"
            options={departments.map((d) => ({ value: d.id, label: d.name }))}
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            required
          />

          <Input
            label="Medical Qualifications & Degrees"
            placeholder="MD, MBBS, Fellowship..."
            value={qualification}
            onChange={(e) => setQualification(e.target.value)}
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Assigned OPD Room"
              placeholder="OPD 204 (2nd Floor)"
              value={roomNumber}
              onChange={(e) => setRoomNumber(e.target.value)}
              required
            />
            <Input
              label="Consultation Fee (₹)"
              type="number"
              value={consultationFee}
              onChange={(e) => setConsultationFee(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Avg Consult Pace (Mins)"
              type="number"
              value={avgConsultMinutes}
              onChange={(e) => setAvgConsultMinutes(e.target.value)}
              required
            />
            <Input
              label="Experience"
              placeholder="12 years"
              value={experience}
              onChange={(e) => setExperience(e.target.value)}
              required
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button size="sm" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" variant="primary" type="submit" isLoading={saving}>
              Save Doctor
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
