// frontend/src/pages/public/FindDoctor.jsx
import React, { useState, useEffect } from 'react';
import { getDoctors } from '../../services/api/doctorApi';
import { getDepartments } from '../../services/api/hospitalApi';
import DoctorCard from '../../components/cards/DoctorCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import { Search, Filter, Stethoscope } from 'lucide-react';

export default function FindDoctor() {
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDept, setSelectedDept] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const [docsRes, deptsRes] = await Promise.all([
          getDoctors(),
          getDepartments()
        ]);
        setDoctors(docsRes.data);
        setDepartments(deptsRes.data);
      } catch (err) {
        console.error('Failed to load doctors list', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const filteredDoctors = doctors.filter((doc) => {
    const departmentId =
      typeof doc.departmentId === 'object'
        ? doc.departmentId?.id || doc.departmentId?._id?.toString()
        : doc.departmentId;
    if (selectedDept !== 'ALL' && departmentId !== selectedDept) return false;
    if (searchQuery) {
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      const matchName = (doc.name || '').toLowerCase().includes(q);
      const matchDept = (doc.department?.name || '').toLowerCase().includes(q);
      const matchQual = (doc.qualification || '').toLowerCase().includes(q);
      return matchName || matchDept || matchQual;
    }
    return true;
  });

  return (
    <div className="space-y-8 py-6 text-left">
      <div className="max-w-2xl">
        <span className="text-xs font-bold uppercase tracking-wider text-teal-600 font-mono">
          CLINICAL SPECIALISTS
        </span>
        <h1 className="text-3xl font-bold font-display text-slate-900 mt-1">
          Find a Consulting Doctor
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Search qualified physicians across OPD departments and book your digital token directly.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Department Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
          <button
            type="button"
            onClick={() => setSelectedDept('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${
              selectedDept === 'ALL'
                ? 'bg-teal-600 text-white font-bold'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            All Departments
          </button>
          {departments.map((dept) => (
            <button
              key={dept.id}
              type="button"
              onClick={() => setSelectedDept(dept.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${
                selectedDept === dept.id
                  ? 'bg-teal-600 text-white font-bold'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {dept.name}
            </button>
          ))}
        </div>

        {/* Search input */}
        <div className="relative md:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by doctor or specialty..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>
      </div>

      {/* Doctors Grid */}
      {loading ? (
        <LoadingSpinner message="Loading hospital physicians..." />
      ) : filteredDoctors.length === 0 ? (
        <EmptyState
          icon={Stethoscope}
          title="No doctors match search"
          description="Try selecting another department or clearing your search keywords."
          actionLabel="Show All Doctors"
          onAction={() => {
            setSelectedDept('ALL');
            setSearchQuery('');
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDoctors.map((doc) => (
            <DoctorCard key={doc.id} doctor={doc} />
          ))}
        </div>
      )}
    </div>
  );
}
