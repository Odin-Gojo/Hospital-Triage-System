// frontend/src/components/queue/LiveQueueTracker.jsx
import React from 'react';
import Badge from '../common/Badge';
import { Clock, BellRing, Users, MapPin, Stethoscope, AlertTriangle, Wifi, WifiOff } from 'lucide-react';

export default function LiveQueueTracker({
  appointment,
  queueStatus,
  isReconnecting = false,
  className = ''
}) {
  if (!appointment) return null;

  const {
    tokenNumber,
    status,
    doctorName = 'Dr. Robert Chen',
    departmentName = 'Cardiology',
    roomNumber = 'OPD Room 302',
    waitEstimate
  } = appointment;

  const isCalled = status === 'CALLED';
  const isInProgress = status === 'IN_PROGRESS';
  const isCheckedIn = status === 'CHECKED_IN';
  const isWaiting = status === 'WAITING';

  const patientsAhead = waitEstimate?.patientsAhead || 0;
  const currentServing = queueStatus?.currentServingToken || appointment.tokenNumber - patientsAhead;

  return (
    <div className={`space-y-4 text-left ${className}`}>
      {/* Reconnection alert banner per SH-E4 / SRS FR-F9 */}
      {isReconnecting && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium">
          <WifiOff className="w-4 h-4 text-amber-600 animate-pulse" />
          <span>Live channel reconnecting... displaying cached queue position.</span>
        </div>
      )}

      {/* Main Called Alert Banner if status is CALLED (SH-E1, FR-F8) */}
      {isCalled && (
        <div
          role="alert"
          className="p-5 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-glow-violet animate-pulse flex items-start gap-4"
        >
          <div className="p-2.5 rounded-xl bg-white/20 text-white shrink-0">
            <BellRing className="w-7 h-7 animate-bounce" />
          </div>
          <div>
            <h3 className="text-lg font-bold font-display tracking-tight text-white">
              IT IS YOUR TURN! PROCEED TO {roomNumber.toUpperCase()}
            </h3>
            <p className="text-xs text-violet-100 mt-1 leading-relaxed">
              Dr. {doctorName} is waiting for Token #{tokenNumber}. Please step directly into the consultation room.
            </p>
          </div>
        </div>
      )}

      {/* Live Position & Status Card */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm text-left">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono">
              YOUR APPOINTMENT TOKEN
            </span>
            <div className="flex items-center gap-3 mt-1">
              <span className="font-mono text-5xl font-black text-slate-900 tracking-tight">
                #{String(tokenNumber).padStart(2, '0')}
              </span>
              <Badge status={status} size="lg" />
            </div>
          </div>

          <div className="sm:text-right">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono">
              CURRENTLY CONSULTING
            </span>
            <div className="font-mono text-3xl font-bold text-teal-600 mt-1">
              {currentServing ? `#${String(currentServing).padStart(2, '0')}` : 'Ready for Next'}
            </div>
          </div>
        </div>

        {/* 3 Metric Pills */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-6">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
            <span className="text-xs font-semibold text-slate-500 uppercase flex items-center gap-1.5 mb-1 font-mono">
              <Users className="w-3.5 h-3.5 text-teal-600" /> Patients Ahead
            </span>
            <div className="font-mono text-2xl font-bold text-slate-900">
              {isCalled || isInProgress ? '0' : patientsAhead}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {patientsAhead === 0 ? 'Next in line' : 'In queue ahead of you'}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-teal-50/60 border border-teal-100">
            <span className="text-xs font-semibold text-teal-700 uppercase flex items-center gap-1.5 mb-1 font-mono">
              <Clock className="w-3.5 h-3.5 text-teal-600" /> Estimated Wait Range
            </span>
            <div className="font-mono text-xl font-bold text-teal-900">
              {isCalled || isInProgress ? 'Immediate' : waitEstimate?.formattedRange || '5–10 mins'}
            </div>
            <p className="text-[11px] text-teal-700 mt-0.5">
              Live estimate based on doctor pace
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
            <span className="text-xs font-semibold text-slate-500 uppercase flex items-center gap-1.5 mb-1 font-mono">
              <MapPin className="w-3.5 h-3.5 text-teal-600" /> OPD Room
            </span>
            <div className="font-semibold text-base text-slate-900 truncate">
              {roomNumber}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5 truncate">
              {doctorName} ({departmentName})
            </p>
          </div>
        </div>

        {/* Informational Guidance */}
        {isWaiting && (
          <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Not yet checked in:</span> You booked online. Please present your digital QR token at the Reception Front Desk when you arrive so the doctor knows you are physically in the clinic.
            </div>
          </div>
        )}

        {isCheckedIn && !isCalled && (
          <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200 text-xs text-blue-900 flex items-start gap-2.5">
            <Wifi className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Checked In:</span> You are confirmed present in the waiting room. Keep this screen open; your device will notify you as soon as your turn approaches.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
