// frontend/src/pages/patient/Notifications.jsx
import React from 'react';
import { useNotifications } from '../../context/NotificationContext';
import Button from '../../components/common/Button';
import EmptyState from '../../components/common/EmptyState';
import { Bell, CheckCheck, Clock, BellRing, Info } from 'lucide-react';
import { formatDateTime } from '../../utils/formatTime';

export default function Notifications() {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();

  return (
    <div className="max-w-2xl mx-auto py-6 text-left space-y-6">
      <div className="flex items-center justify-between pb-4 border-b border-slate-200">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-teal-600 font-mono">
            IN-APP ALERTS
          </span>
          <h1 className="text-2xl font-bold font-display text-slate-900 mt-0.5">
            Notifications Feed
          </h1>
          <p className="text-xs text-slate-500">
            Real-time updates regarding your token status, approaching turns, and calls.
          </p>
        </div>

        {unreadCount > 0 && (
          <Button size="sm" variant="outline" icon={CheckCheck} onClick={markAllAsRead}>
            Mark All Read
          </Button>
        )}
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="You will receive alerts here when your token is called or your turn approaches."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => {
            const isCalled = n.type === 'CALLED' || n.type === 'QUEUE_ALERT';
            const isApproaching = n.type === 'APPROACHING_TURN' || n.type === 'TURN_APPROACHING';

            return (
              <div
                key={n.id}
                onClick={() => !n.isRead && markAsRead(n.id)}
                className={`p-4 rounded-2xl border transition-all duration-150 flex items-start gap-3.5 cursor-pointer ${!n.isRead
                    ? isCalled
                      ? 'bg-violet-50/70 border-violet-300 shadow-sm ring-1 ring-violet-300'
                      : 'bg-white border-teal-200 shadow-sm'
                    : 'bg-white/70 border-slate-200 opacity-80'
                  }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${isCalled
                      ? 'bg-violet-600 text-white animate-bounce'
                      : isApproaching
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-teal-100 text-teal-700'
                    }`}
                >
                  {isCalled ? (
                    <BellRing className="w-5 h-5" />
                  ) : isApproaching ? (
                    <Clock className="w-5 h-5" />
                  ) : (
                    <Info className="w-5 h-5" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-bold font-display text-slate-900 truncate">
                      {n.title}
                    </h4>
                    <span className="text-[10px] font-mono text-slate-400 shrink-0">
                      {formatDateTime(n.createdAt)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    {n.message}
                  </p>
                </div>

                {!n.isRead && (
                  <span className="w-2 h-2 rounded-full bg-teal-500 shrink-0 mt-1.5" />
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
  );
}
