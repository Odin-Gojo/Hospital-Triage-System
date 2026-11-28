// frontend/src/components/charts/UtilizationChart.jsx
import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';

export default function UtilizationChart({ data = [] }) {
  const defaultData = [
    { name: 'Dr. Chen (Cardio)', served: 18, capacity: 25 },
    { name: 'Dr. Patel (Pedia)', served: 22, capacity: 25 },
    { name: 'Dr. Vance (Gen Med)', served: 27, capacity: 30 },
    { name: 'Dr. Thorne (Ortho)', served: 12, capacity: 18 }
  ];

  const chartData = data.length > 0 ? data : defaultData;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm text-left">
      <div className="mb-4">
        <h4 className="text-sm font-bold font-display text-slate-900">
          Doctor Queue Throughput & Capacity
        </h4>
        <p className="text-xs text-slate-500">Patients completed vs slot capacity</p>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#0f172a',
                borderRadius: '12px',
                border: 'none',
                color: '#fff',
                fontSize: '12px'
              }}
            />
            <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
            <Bar dataKey="served" name="Patients Consulted" fill="#10b981" radius={[4, 4, 0, 0]} />
            <Bar dataKey="capacity" name="Daily Target Slots" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
