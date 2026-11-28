// frontend/src/components/charts/PeakHoursChart.jsx
import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts';

export default function PeakHoursChart({ data = [] }) {
  const defaultData = [
    { hour: '8 AM', tokens: 4 },
    { hour: '9 AM', tokens: 14 },
    { hour: '10 AM', tokens: 24 },
    { hour: '11 AM', tokens: 21 },
    { hour: '12 PM', tokens: 12 },
    { hour: '1 PM', tokens: 6 },
    { hour: '2 PM', tokens: 16 },
    { hour: '3 PM', tokens: 18 },
    { hour: '4 PM', tokens: 11 },
    { hour: '5 PM', tokens: 5 }
  ];

  const chartData = data.length > 0 ? data : defaultData;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm text-left">
      <div className="mb-4">
        <h4 className="text-sm font-bold font-display text-slate-900">
          Peak Arrival & Booking Distribution
        </h4>
        <p className="text-xs text-slate-500">Hourly load volume across all departments today</p>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
            <XAxis dataKey="hour" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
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
            <Bar dataKey="tokens" name="Tokens Issued" fill="#0284c7" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
