// frontend/src/components/queue/TokenStub.jsx
import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import Badge from '../common/Badge';
import { generateQrPayload } from '../../utils/qrPayload';
import { Clock, MapPin, User, Stethoscope, Sparkles, Check, FastForward, Play, ShieldAlert } from 'lucide-react';
import Button from '../common/Button';

export default function TokenStub({
  appointment,
  variant = 'stub-row', // 'stub-full' | 'stub-row' | 'stub-compact'
  actions = null,
  showQr = true,
  onAction,
  className = ''
}) {
  if (!appointment) return null;

  const {
    id,
    tokenNumber,
    status,
    priority,
    patientName,
    doctor,
    department,
    doctorName = doctor?.name || 'Dr. Robert Chen',
    departmentName = department?.name || 'Cardiology',
    roomNumber = doctor?.roomNumber || 'Room 302',
    slotTime = '10:00 AM',
    date,
    type = 'ONLINE',
    waitEstimate,
    notes
  } = appointment;

  const isCalled = status === 'CALLED';
  const isInProgress = status === 'IN_PROGRESS';
  const isCheckedIn = status === 'CHECKED_IN';
  const isCompleted = status === 'COMPLETED';

  // Format token as T-04 or #04
  const tokenLabel = String(tokenNumber).padStart(2, '0');

  // ==========================================
  // VARIANT 1: stub-compact (Used in Public Live Display & Mini Widgets)
  // ==========================================
  if (variant === 'stub-compact') {
    return (
      <div
        className={`relative overflow-hidden rounded-2xl border transition-all duration-200 bg-white p-4 text-left shadow-sm hover:shadow-md ${
          isCalled
            ? 'border-violet-400 bg-gradient-to-br from-violet-50/80 to-white ring-2 ring-violet-500/30'
            : isInProgress
            ? 'border-emerald-300 bg-gradient-to-br from-emerald-50/50 to-white'
            : 'border-slate-200'
        } ${className}`}
      >
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-xs font-semibold text-slate-500">TOKEN</span>
            <span
              className={`font-mono text-2xl font-bold tracking-tight ${
                isCalled
                  ? 'text-violet-700 animate-pulse'
                  : isInProgress
                  ? 'text-emerald-700'
                  : 'text-slate-900'
              }`}
            >
              #{tokenLabel}
            </span>
          </div>
          <Badge status={status} size="sm" />
        </div>

        <div className="space-y-1">
          <p className="text-sm font-semibold font-display text-slate-900 truncate">{doctorName}</p>
          <p className="text-xs text-slate-500 flex items-center gap-1">
            <span className="truncate">{departmentName}</span>
            <span>•</span>
            <span className="font-medium text-slate-700 shrink-0">{roomNumber}</span>
          </p>
        </div>

        {priority && (
          <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center gap-1 text-[11px] font-semibold text-amber-700">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
            <span>Priority Queue (Walk-in Emergency)</span>
          </div>
        )}
      </div>
    );
  }

  // ==========================================
  // VARIANT 2: stub-row (Used in Doctor's Queue Dashboard & Reception Monitor)
  // ==========================================
  if (variant === 'stub-row') {
    return (
      <div
        className={`group relative overflow-hidden rounded-2xl border transition-all duration-200 bg-white p-4 shadow-sm hover:shadow-md ${
          isCalled
            ? 'border-violet-400 bg-violet-50/40 shadow-glow-violet ring-1 ring-violet-400'
            : isInProgress
            ? 'border-emerald-300 bg-emerald-50/30'
            : isCheckedIn
            ? 'border-blue-200 hover:border-blue-300'
            : 'border-slate-200 hover:border-slate-300'
        } ${className}`}
      >
        {/* Ticket Notch decoration on left */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Left section: Token badge + Patient info */}
          <div className="flex items-start sm:items-center gap-3.5">
            <div
              className={`flex flex-col items-center justify-center w-14 h-14 rounded-xl border font-mono shrink-0 shadow-inner ${
                isCalled
                  ? 'bg-violet-600 text-white border-violet-700 animate-pulse'
                  : isInProgress
                  ? 'bg-emerald-600 text-white border-emerald-700'
                  : isCheckedIn
                  ? 'bg-blue-50 text-blue-800 border-blue-200'
                  : 'bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              <span className="text-[10px] uppercase font-bold tracking-wider opacity-80">Token</span>
              <span className="text-xl font-bold leading-none">#{tokenLabel}</span>
            </div>

            <div className="text-left space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-sm font-semibold text-slate-900 font-display">
                  {patientName || 'Registered Patient'}
                </h4>
                {priority && (
                  <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                    <Sparkles className="w-2.5 h-2.5" /> PRIORITY
                  </span>
                )}
                <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-100">
                  {type}
                </span>
              </div>

              <p className="text-xs text-slate-500 flex items-center gap-2">
                <span>Slot: {slotTime}</span>
                {waitEstimate && ['WAITING', 'CHECKED_IN'].includes(status) && (
                  <>
                    <span>•</span>
                    <span className="text-teal-700 font-medium flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {waitEstimate.formattedRange}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Right section: Status badge + Actions */}
          <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
            <Badge status={status} size="md" />

            {actions ? (
              actions
            ) : onAction ? (
              <div className="flex items-center gap-1.5">
                {status === 'CALLED' && (
                  <Button
                    size="sm"
                    variant="brand"
                    icon={Play}
                    onClick={() => onAction('start', id)}
                  >
                    Start Consult
                  </Button>
                )}
                {status === 'IN_PROGRESS' && (
                  <Button
                    size="sm"
                    variant="primary"
                    icon={Check}
                    onClick={() => onAction('complete', id)}
                  >
                    Complete
                  </Button>
                )}
                {status === 'CALLED' && (
                  <Button
                    size="sm"
                    variant="warning"
                    icon={FastForward}
                    onClick={() => onAction('skip', id)}
                  >
                    Skip
                  </Button>
                )}
                {status === 'SKIPPED' && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => onAction('recall', id)}
                  >
                    Recall
                  </Button>
                )}
              </div>
            ) : null}
          </div>
        </div>

        {notes && (
          <div className="mt-2.5 pt-2 border-t border-slate-100 text-xs text-slate-500 text-left bg-slate-50/50 -mx-4 -mb-4 px-4 py-2">
            <span className="font-semibold text-slate-700">Note:</span> {notes}
          </div>
        )}
      </div>
    );
  }

  // ==========================================
  // VARIANT 3: stub-full (Signature Patient Token Stub & QR Confirmation Ticket)
  // ==========================================
  const qrData = generateQrPayload(id, tokenNumber, appointment.doctorId);

  return (
    <div
      className={`relative max-w-md mx-auto rounded-3xl bg-white border border-slate-200/90 shadow-stub overflow-hidden transition-all duration-200 text-left ${
        isCalled
          ? 'ring-4 ring-violet-500/20 border-violet-400 shadow-glow-violet'
          : 'hover:shadow-stub-hover'
      } ${className}`}
    >
      {/* Top Header Banner */}
      <div
        className={`px-6 py-4 flex items-center justify-between ${
          isCalled
            ? 'bg-gradient-to-r from-violet-600 to-indigo-700 text-white'
            : isInProgress
            ? 'bg-gradient-to-r from-teal-700 to-emerald-700 text-white'
            : 'bg-slate-900 text-white'
        }`}
      >
        <div className="flex items-center gap-2">
          <Stethoscope className="w-5 h-5 text-teal-300" />
          <div>
            <h3 className="text-sm font-semibold tracking-wide uppercase font-display">
              Hospital Queue Token
            </h3>
            <p className="text-[11px] text-slate-300">Metro General Hospital</p>
          </div>
        </div>
        <Badge status={status} size="sm" className="bg-white/90 shadow-sm" />
      </div>

      {/* Main Ticket Body */}
      <div className="p-6">
        <div className="flex items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 font-mono">
              YOUR TOKEN NUMBER
            </span>
            <div
              className={`font-mono text-5xl font-extrabold tracking-tight mt-1 ${
                isCalled
                  ? 'text-violet-600 animate-pulse'
                  : isInProgress
                  ? 'text-emerald-600'
                  : 'text-slate-900'
              }`}
            >
              #{tokenLabel}
            </div>
            {priority && (
              <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded text-xs font-bold bg-amber-100 text-amber-800">
                <Sparkles className="w-3 h-3 text-amber-600" /> Emergency Priority
              </span>
            )}
          </div>

          <div className="text-right">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 font-mono">
              ESTIMATED WAIT
            </span>
            <div className="text-base font-bold text-teal-700 mt-1 flex items-center justify-end gap-1">
              <Clock className="w-4 h-4 text-teal-600" />
              <span>{waitEstimate?.formattedRange || 'Next in line'}</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {waitEstimate?.patientsAhead || 0} patient(s) ahead
            </p>
          </div>
        </div>

        {/* Doctor & Room Details */}
        <div className="py-4 space-y-2.5 text-sm">
          <div className="flex justify-between items-center">
            <span className="text-slate-500 text-xs uppercase font-medium">Physician</span>
            <span className="font-semibold text-slate-900">{doctorName}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-500 text-xs uppercase font-medium">Department</span>
            <span className="font-medium text-slate-800">{departmentName}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-500 text-xs uppercase font-medium">Consultation Room</span>
            <span className="font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-lg border border-teal-200">
              {roomNumber}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-500 text-xs uppercase font-medium">Scheduled Date & Slot</span>
            <span className="font-mono text-xs font-semibold text-slate-700">{date} • {slotTime}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-500 text-xs uppercase font-medium">Patient</span>
            <span className="font-medium text-slate-800">{patientName}</span>
          </div>
        </div>
      </div>

      {/* Perforated Separator Divider */}
      <div className="relative py-2 bg-slate-50/50 border-t border-b border-dashed border-slate-300">
        <div className="absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-slate-100 border-r border-slate-300" />
        <div className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-slate-100 border-l border-slate-300" />
        <div className="text-center text-[10px] font-mono uppercase tracking-widest text-slate-400">
          • TEAR OR SCAN AT FRONT DESK CHECK-IN •
        </div>
      </div>

      {/* Bottom Section: QR Code & Verification Reference */}
      {showQr && (
        <div className="p-6 bg-slate-50/40 text-center flex flex-col items-center justify-center">
          <div className="p-3 bg-white rounded-2xl shadow-sm border border-slate-200 inline-block">
            <QRCodeSVG
              value={qrData}
              size={140}
              level="M"
              includeMargin={false}
              aria-label={`QR token reference for Token #${tokenNumber}`}
            />
          </div>
          <p className="mt-3 font-mono text-xs font-semibold text-slate-600">
            REF: <span className="text-slate-900">{id}</span>
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Present this QR code to the receptionist upon hospital arrival.
          </p>
        </div>
      )}

      {actions && <div className="p-4 border-t border-slate-100 bg-white">{actions}</div>}
    </div>
  );
}
