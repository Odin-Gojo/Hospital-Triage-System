// frontend/src/components/charts/WaitTimeChart.jsx
import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts';

export default function WaitTimeChart({ data = [] }) {
  const defaultData = [
    { time: '08:00 AM', wait: 8, target: 15 },
    { time: '09:00 AM', wait: 16, target: 15 },
    { time: '10:00 AM', wait: 28, target: 15 },
    { time: '11:00 AM', wait: 34, target: 15 },
    { time: '12:00 PM', wait: 22, target: 15 },
    { time: '01:00 PM', wait: 12, target: 15 },
    { time: '02:00 PM', wait: 24, target: 15 },
    { time: '03:00 PM', wait: 30, target: 15 },
    { time: '04:00 PM', wait: 18, target: 15 },
    { time: '05:00 PM', wait: 10, target: 15 }
  ];

  const chartData = data.length > 0 ? data : defaultData;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm text-left">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h4 className="text-sm font-bold font-display text-slate-900">
            Average Wait Time Trend (Minutes)
          </h4>
          <p className="text-xs text-slate-500">Hourly patient wait before consultation call</p>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <span className="flex items-center gap-1.5 text-teal-700 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-teal-500" /> Actual Wait
          </span>
          <span className="flex items-center gap-1.5 text-slate-500">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-300" /> Target (15m)
          </span>
        </div>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="waitGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0d9488" stopOpacity={0.4} />
                <stop offset="95%" stopColor="#0d9488" stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
            <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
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
            <Area
              type="monotone"
              dataKey="wait"
              name="Wait (mins)"
              stroke="#0d9488"
              strokeWidth={2.5}
              fillOpacity={1}
              fill="url(#waitGrad)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
