// frontend/src/components/layout/Sidebar.jsx
import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useQueue } from '../../context/QueueContext';
import {
  LayoutDashboard,
  Search,
  Clock,
  Bell,
  History,
  User,
  Users,
  Stethoscope,
  Calendar,
  UserPlus,
  Ticket,
  CheckCircle,
  Tv,
  Building2,
  FolderTree,
  BarChart3,
  Sliders,
  X
} from 'lucide-react';

export default function Sidebar({ isOpen, onClose }) {
  const { role, currentUser } = useAuth();
  const { queueData } = useQueue();

  const activeConsultId = queueData?.activeInRoom?.id || queueData?.activeCalled?.id;

  const navSections = {
    patient: [
      { to: '/patient/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/find-doctor', label: 'Book Appointment', icon: Search },
      { to: '/patient/notifications', label: 'Notifications', icon: Bell },
      { to: '/patient/history', label: 'Medical History', icon: History },
      { to: '/patient/profile', label: 'My Profile', icon: User }
    ],
    doctor: [
      { to: '/doctor/dashboard', label: 'Doctor Overview', icon: LayoutDashboard },
      { to: '/doctor/queue', label: "Today's Live Queue", icon: Clock },
      ...(activeConsultId
        ? [{ to: `/doctor/consultation/${activeConsultId}`, label: 'Active Consultation', icon: Stethoscope }]
        : []),
      { to: '/doctor/schedule', label: 'OPD Schedule', icon: Calendar },
      { to: '/doctor/history', label: 'Past Patients', icon: History }
    ],
    receptionist: [
      { to: '/receptionist/dashboard', label: 'Front Desk Desk', icon: LayoutDashboard },
      { to: '/receptionist/walk-in', label: 'Walk-in Token Issue', icon: Ticket },
      { to: '/receptionist/register', label: 'Register Patient', icon: UserPlus },
      { to: '/receptionist/check-in', label: 'Patient Check-in', icon: CheckCircle },
      { to: '/receptionist/monitor', label: 'Queue Monitor', icon: Tv }
    ],
    admin: [
      { to: '/admin/dashboard', label: 'Executive Dashboard', icon: LayoutDashboard },
      { to: '/admin/analytics', label: 'Flow Analytics', icon: BarChart3 },
      { to: '/admin/hospitals', label: 'Hospitals', icon: Building2 },
      { to: '/admin/departments', label: 'Departments', icon: FolderTree },
      { to: '/admin/doctors', label: 'Doctors', icon: Stethoscope },
      { to: '/admin/patients', label: 'Patients Directory', icon: Users },
      { to: '/admin/queues', label: 'Queue Oversight', icon: Clock },
      { to: '/admin/settings', label: 'System Settings', icon: Sliders }
    ]
  };

  const currentNav = navSections[role] || navSections.patient;

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed top-16 bottom-0 left-0 z-40 w-64 bg-white border-r border-slate-200 transition-transform duration-200 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } flex flex-col justify-between overflow-y-auto`}
      >
        <div className="p-4 space-y-6">
          <div className="flex items-center justify-between lg:hidden pb-3 border-b border-slate-100">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Menu Navigation
            </span>
            <button onClick={onClose} className="p-1 text-slate-500 hover:text-slate-800 rounded-lg">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div>
            <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 font-mono mb-2">
              {role ? `${role.toUpperCase()} PORTAL` : 'PORTAL'}
            </p>
            <nav className="space-y-1">
              {currentNav.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => onClose && onClose()}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all ${
                        isActive
                          ? 'bg-teal-50 text-teal-900 font-semibold shadow-xs border border-teal-200/60'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0 text-slate-500" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>
        </div>

        <div className="p-4 border-t border-slate-100 bg-slate-50/50 m-3 rounded-2xl">
          <div className="flex items-center gap-2.5 text-left">
            <div className="w-8 h-8 rounded-xl bg-teal-600 text-white flex items-center justify-center font-bold text-xs">
              {currentUser?.name ? currentUser.name[0] : 'U'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-slate-900 truncate">{currentUser?.name || 'Guest User'}</p>
              <p className="text-[10px] text-teal-700 capitalize font-medium">{role || 'Visitor'}</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
