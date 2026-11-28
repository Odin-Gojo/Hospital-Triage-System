// frontend/src/components/common/Badge.jsx
import React from 'react';
import {
  Clock,
  CheckCircle2,
  BellRing,
  Stethoscope,
  CheckCheck,
  FastForward,
  XCircle,
  UserX,
  Sparkles
} from 'lucide-react';

export const STATUS_META = {
  WAITING: {
    label: 'Waiting',
    icon: Clock,
    classes: 'bg-amber-50 text-amber-700 border-amber-200/80',
    dot: 'bg-amber-500'
  },
  CHECKED_IN: {
    label: 'Checked In',
    icon: CheckCircle2,
    classes: 'bg-blue-50 text-blue-700 border-blue-200/80',
    dot: 'bg-blue-500'
  },
  CALLED: {
    label: 'CALLED — Proceed to Room',
    icon: BellRing,
    classes: 'bg-violet-100 text-violet-800 border-violet-300 animate-pulse font-semibold shadow-sm',
    dot: 'bg-violet-600'
  },
  IN_PROGRESS: {
    label: 'In Consultation',
    icon: Stethoscope,
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-200/80 font-medium',
    dot: 'bg-emerald-500'
  },
  COMPLETED: {
    label: 'Completed',
    icon: CheckCheck,
    classes: 'bg-slate-100 text-slate-700 border-slate-200',
    dot: 'bg-slate-400'
  },
  SKIPPED: {
    label: 'Skipped',
    icon: FastForward,
    classes: 'bg-orange-50 text-orange-700 border-orange-200/80',
    dot: 'bg-orange-500'
  },
  CANCELLED: {
    label: 'Cancelled',
    icon: XCircle,
    classes: 'bg-rose-50 text-rose-700 border-rose-200/80',
    dot: 'bg-rose-500'
  },
  NO_SHOW: {
    label: 'No Show',
    icon: UserX,
    classes: 'bg-zinc-100 text-zinc-600 border-zinc-200',
    dot: 'bg-zinc-400'
  }
};

export default function Badge({
  status,
  label: customLabel,
  size = 'md',
  showDot = false,
  className = ''
}) {
  const meta = STATUS_META[status] || {
    label: customLabel || status,
    icon: Sparkles,
    classes: 'bg-slate-100 text-slate-700 border-slate-200',
    dot: 'bg-slate-400'
  };

  const Icon = meta.icon;
  const label = customLabel || meta.label;

  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-1 gap-1.5',
    lg: 'text-sm px-3 py-1.5 gap-2'
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border font-medium ${meta.classes} ${sizeClasses[size] || sizeClasses.md} ${className}`}
      role="status"
    >
      {showDot && <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />}
      <Icon className={size === 'sm' ? 'w-3 h-3' : size === 'lg' ? 'w-4 h-4' : 'w-3.5 h-3.5'} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
