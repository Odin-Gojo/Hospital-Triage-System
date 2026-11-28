// frontend/src/components/queue/QueueTable.jsx
import React, { useState } from 'react';
import TokenStub from './TokenStub';
import Badge from '../common/Badge';
import EmptyState from '../common/EmptyState';
import { Filter, Search } from 'lucide-react';

export default function QueueTable({
  appointments = [],
  onAction,
  readOnly = false,
  className = ''
}) {
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const statuses = [
    { key: 'ALL', label: 'All Tokens' },
    { key: 'CHECKED_IN', label: 'Checked In' },
    { key: 'CALLED', label: 'Called' },
    { key: 'IN_PROGRESS', label: 'In Room' },
    { key: 'WAITING', label: 'Waiting Arrival' },
    { key: 'SKIPPED', label: 'Skipped' },
    { key: 'COMPLETED', label: 'Completed' }
  ];

  const filtered = appointments.filter((apt) => {
    if (filterStatus !== 'ALL' && apt.status !== filterStatus) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchName = (apt.patientName || '').toLowerCase().includes(q);
      const matchToken = String(apt.tokenNumber).includes(q);
      return matchName || matchToken;
    }
    return true;
  });

  return (
    <div className={`space-y-4 text-left ${className}`}>
      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          {statuses.map((st) => (
            <button
              key={st.key}
              type="button"
              onClick={() => setFilterStatus(st.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${
                filterStatus === st.key
                  ? 'bg-teal-600 text-white font-bold shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>

        <div className="relative sm:w-64">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search patient or token..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>
      </div>

      {/* List of Token Stubs */}
      {filtered.length === 0 ? (
        <EmptyState
          title="No tokens match criteria"
          description="Try selecting another status tab or clearing the search box."
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((apt) => (
            <TokenStub
              key={apt.id}
              appointment={apt}
              variant="stub-row"
              onAction={readOnly ? null : onAction}
            />
          ))}
        </div>
      )}
    </div>
  );
}
