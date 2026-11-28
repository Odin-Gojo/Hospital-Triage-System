// frontend/src/pages/admin/Hospitals.jsx
import React, { useState, useEffect } from 'react';
import { getHospitals, createHospital, updateHospital } from '../../services/api/hospitalApi';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Badge from '../../components/common/Badge';
import { Building2, Plus, Edit2, MapPin, Phone, Star } from 'lucide-react';

export default function AdminHospitals() {
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHosp, setEditingHosp] = useState(null);

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [contact, setContact] = useState('');

  const loadHospitals = async () => {
    try {
      setLoading(true);
      const res = await getHospitals();
      setHospitals(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHospitals();
  }, []);

  const handleOpenCreate = () => {
    setEditingHosp(null);
    setName('');
    setAddress('');
    setContact('');
    setModalOpen(true);
  };

  const handleOpenEdit = (h) => {
    setEditingHosp(h);
    setName(h.name);
    setAddress(h.address);
    setContact(h.contact);
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (editingHosp) {
      await updateHospital(editingHosp.id, { name, address, contact });
    } else {
      await createHospital({ name, address, contact });
    }
    setModalOpen(false);
    loadHospitals();
  };

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-teal-600 font-mono">
            MASTER DATA
          </span>
          <h1 className="text-2xl font-bold font-display text-slate-900 mt-0.5">
            Hospital Campuses & Facilities
          </h1>
          <p className="text-xs text-slate-500">
            Manage hospital locations, emergency lines, and facility status.
          </p>
        </div>

        <Button variant="primary" icon={Plus} size="sm" onClick={handleOpenCreate}>
          Add Hospital Campus
        </Button>
      </div>

      {loading ? (
        <LoadingSpinner message="Loading hospital campuses..." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {hospitals.map((hosp) => (
            <div
              key={hosp.id}
              className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold font-display text-slate-900">{hosp.name}</h3>
                    <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" /> {hosp.address}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold uppercase font-mono bg-emerald-50 text-emerald-800 border border-emerald-200">
                    {hosp.status}
                  </span>
                </div>

                <div className="p-3 bg-slate-50 rounded-2xl text-xs text-slate-600 space-y-1">
                  <p className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-teal-600" /> Reception: <strong className="text-slate-800">{hosp.contact}</strong>
                  </p>
                  {hosp.emergencyContact && (
                    <p className="flex items-center gap-2 text-rose-700">
                      <Phone className="w-3.5 h-3.5 text-rose-600" /> Emergency: <strong>{hosp.emergencyContact}</strong>
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="font-mono text-slate-400">ID: {hosp.id}</span>
                <Button size="sm" variant="ghost" icon={Edit2} onClick={() => handleOpenEdit(hosp)}>
                  Edit Details
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Hospital Form Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingHosp ? 'Edit Hospital Campus' : 'Create Hospital Campus'}
      >
        <form onSubmit={handleSave} className="space-y-4 text-left">
          <Input
            label="Hospital Campus Name"
            placeholder="e.g. Metro General Hospital"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Input
            label="Campus Physical Address"
            placeholder="100 Health Way, Metropolis, NY"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            required
          />
          <Input
            label="Reception Phone Line"
            placeholder="+1 555-019-2831"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            required
          />

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button size="sm" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" variant="primary" type="submit">
              Save Campus
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
