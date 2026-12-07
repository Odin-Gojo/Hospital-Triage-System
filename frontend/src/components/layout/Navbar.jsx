// frontend/src/components/layout/Navbar.jsx
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import {
  Activity,
  Bell,
  User,
  LogOut,
  Monitor,
  Search,
  Shield,
  Stethoscope,
  ClipboardList,
  Menu
} from 'lucide-react';
import Button from '../common/Button';

export default function Navbar({ onToggleSidebar }) {
  const { currentUser, role, logout, switchRole, isMockMode } = useAuth();
  const { unreadCount } = useNotifications();
  const navigate = useNavigate();
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const roles = [
    { key: 'patient', label: 'Patient (John Doe)', icon: User, path: '/patient/dashboard' },
    { key: 'doctor', label: 'Doctor (Dr. Chen)', icon: Stethoscope, path: '/doctor/dashboard' },
    { key: 'receptionist', label: 'Receptionist (Elena)', icon: ClipboardList, path: '/receptionist/dashboard' },
    { key: 'admin', label: 'Admin (Hospital Ops)', icon: Shield, path: '/admin/dashboard' }
  ];

  const handleRoleSwitch = async (r) => {
    if (!switchRole) return;
    await switchRole(r.key);
    setShowRoleMenu(false);
    navigate(r.path);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Left: Brand logo & Mobile menu trigger */}
          <div className="flex items-center gap-3">
            {onToggleSidebar && (
              <button
                type="button"
                onClick={onToggleSidebar}
                className="lg:hidden p-2 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100"
                aria-label="Toggle navigation menu"
              >
                <Menu className="w-5 h-5" />
              </button>
            )}

            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-cyan-600 flex items-center justify-center text-white shadow-md shadow-teal-500/20 group-hover:scale-105 transition-transform">
                <Activity className="w-6 h-6" />
              </div>
              <div>
                <span className="font-display font-bold text-lg text-slate-900 tracking-tight block leading-tight">
                  Smart<span className="text-teal-600">Hospital</span>
                </span>
                <span className="text-[10px] font-mono tracking-wider uppercase text-slate-400 block -mt-0.5">
                  Live Queue Flow
                </span>
              </div>
            </Link>
          </div>

          {/* Middle: Public links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <Link to="/find-doctor" className="hover:text-teal-600 transition-colors flex items-center gap-1.5">
              <Search className="w-4 h-4 text-slate-400" /> Find Doctor
            </Link>
            <Link to="/live-display" className="hover:text-teal-600 transition-colors flex items-center gap-1.5">
              <Monitor className="w-4 h-4 text-slate-400" /> Public Live Board
            </Link>
            <Link to="/about" className="hover:text-teal-600 transition-colors">
              About
            </Link>
            <Link to="/services" className="hover:text-teal-600 transition-colors">
              Services
            </Link>
          </nav>

          {/* Right: Demo Role Switcher (mock mode only) + Notification Bell + Profile */}
          <div className="flex items-center gap-3">
            {isMockMode && switchRole && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowRoleMenu(!showRoleMenu)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-teal-50 text-teal-800 border border-teal-200/80 hover:bg-teal-100 transition-colors"
                  title="Switch active role for live demo"
                >
                  <span className="w-2 h-2 rounded-full bg-teal-500 animate-pulse" />
                  <span className="uppercase tracking-wider">Role: {role || 'Guest'}</span>
                </button>

                {showRoleMenu && (
                  <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white shadow-xl border border-slate-100 p-2 z-50">
                    <div className="px-3 py-2 border-b border-slate-100">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        Switch Role (Demo Mode)
                      </p>
                    </div>
                    <div className="py-1">
                      {roles.map((r) => {
                        const Icon = r.icon;
                        const isActive = role === r.key;
                        return (
                          <button
                            key={r.key}
                            type="button"
                            onClick={() => handleRoleSwitch(r)}
                            className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs rounded-xl font-medium transition-colors ${
                              isActive
                                ? 'bg-teal-50 text-teal-800 font-bold'
                                : 'text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <Icon className={`w-4 h-4 ${isActive ? 'text-teal-600' : 'text-slate-400'}`} />
                            <span className="flex-1 text-left">{r.label}</span>
                            {isActive && <span className="text-[10px] text-teal-600">Active</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {currentUser && (
              <Link
                to="/patient/notifications"
                className="relative p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors"
                aria-label={`Notifications (${unreadCount} unread)`}
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center animate-pulse">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </Link>
            )}

            {currentUser ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="flex items-center gap-2 pl-2 pr-1 py-1 rounded-xl hover:bg-slate-100 transition-colors"
                >
                  <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs uppercase">
                    {currentUser.name ? currentUser.name[0] : 'U'}
                  </div>
                  <span className="hidden sm:inline text-xs font-semibold text-slate-800 max-w-[120px] truncate">
                    {currentUser.name}
                  </span>
                </button>

                {showUserMenu && (
                  <div className="absolute right-0 mt-2 w-52 rounded-2xl bg-white shadow-xl border border-slate-100 p-2 z-50">
                    <div className="px-3 py-2 border-b border-slate-100">
                      <p className="text-xs font-bold text-slate-900 truncate">{currentUser.name}</p>
                      <p className="text-[11px] text-slate-500 truncate">{currentUser.email}</p>
                      <p className="text-[10px] font-mono uppercase text-teal-600 mt-0.5">{currentUser.role}</p>
                    </div>
                    <div className="py-1">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Log In
                  </Button>
                </Link>
                <Link to="/register">
                  <Button variant="primary" size="sm">
                    Register
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
