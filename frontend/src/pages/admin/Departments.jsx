// frontend/src/pages/admin/Departments.jsx
import React, { useState, useEffect } from 'react';
import { getDepartments, getHospitals, createDepartment, updateDepartment } from '../../services/api/hospitalApi';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { FolderTree, Plus, Edit2, Stethoscope, Building2 } from 'lucide-react';

export default function AdminDepartments() {
  const [departments, setDepartments] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [hospitalId, setHospitalId] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const [deptRes, hospRes] = await Promise.all([getDepartments(), getHospitals()]);
      setDepartments(deptRes.data);
      setHospitals(hospRes.data);
      if (hospRes.data.length > 0 && !hospitalId) {
        setHospitalId(hospRes.data[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenCreate = () => {
    setEditingDept(null);
    setName('');
    setDescription('');
    setModalOpen(true);
  };

  const handleOpenEdit = (dept) => {
    setEditingDept(dept);
    setName(dept.name);
    setDescription(dept.description || '');
    setHospitalId(dept.hospitalId);
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (editingDept) {
      await updateDepartment(editingDept.id, { name, description, hospitalId });
    } else {
      await createDepartment({ name, description, hospitalId });
    }
    setModalOpen(false);
    loadData();
  };

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-teal-600 font-mono">
            MASTER DATA
          </span>
          <h1 className="text-2xl font-bold font-display text-slate-900 mt-0.5">
            Clinical OPD Departments
          </h1>
          <p className="text-xs text-slate-500">
            Departments categorized under parent hospitals with specialty descriptions.
          </p>
        </div>

        <Button variant="primary" icon={Plus} size="sm" onClick={handleOpenCreate}>
          Add Department
        </Button>
      </div>

      {loading ? (
        <LoadingSpinner message="Loading hospital departments..." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {departments.map((dept) => {
            const hosp = hospitals.find((h) => h.id === dept.hospitalId);

            return (
              <div
                key={dept.id}
                className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono uppercase font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200">
                      {hosp ? hosp.name : 'Central Campus'}
                    </span>
                    <span className="text-xs font-bold font-mono text-emerald-700">Active</span>
                  </div>

                  <h3 className="text-lg font-bold font-display text-slate-900 mt-1">
                    {dept.name}
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {dept.description}
                  </p>
                </div>

                <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="font-mono text-slate-400">ID: {dept.id}</span>
                  <Button size="sm" variant="ghost" icon={Edit2} onClick={() => handleOpenEdit(dept)}>
                    Edit
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Department Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingDept ? 'Edit Clinical Department' : 'Create Clinical Department'}
      >
        <form onSubmit={handleSave} className="space-y-4 text-left">
          <Input
            label="Department Name"
            placeholder="e.g. Ophthalmology / ENT"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <Select
            label="Parent Hospital Campus"
            options={hospitals.map((h) => ({ value: h.id, label: h.name }))}
            value={hospitalId}
            onChange={(e) => setHospitalId(e.target.value)}
            required
          />

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Clinical Scope & Description
            </label>
            <textarea
              rows="3"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Clinical conditions handled..."
              className="w-full rounded-xl border border-slate-300 p-3 text-xs focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button size="sm" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" variant="primary" type="submit">
              Save Department
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
