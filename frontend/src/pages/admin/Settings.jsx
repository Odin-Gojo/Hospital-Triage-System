// frontend/src/pages/admin/Settings.jsx
import React, { useState, useEffect } from 'react';
import { getStoredState, saveStoredState, resetStoredState } from '../../services/mockStore/initialStore';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import { Sliders, Save, RotateCcw, CheckCircle2, ShieldCheck } from 'lucide-react';

export default function AdminSettings() {
  const [settings, setSettings] = useState({
    approachingTurnThreshold: 2,
    defaultConsultMinutes: 12,
    hospitalName: 'Metro General Hospital & Heart Institute'
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const store = getStoredState();
    if (store.settings) {
      setSettings(store.settings);
    }
  }, []);

  const handleSave = (e) => {
    e.preventDefault();
    const store = getStoredState();
    store.settings = settings;
    saveStoredState(store);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleResetData = () => {
    if (window.confirm('Reset all demo queue and appointment data back to original fresh seed state?')) {
      resetStoredState();
      window.location.reload();
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-6 text-left space-y-6">
      <div className="pb-4 border-b border-slate-200">
        <span className="text-xs font-bold uppercase tracking-wider text-teal-600 font-mono">
          SYSTEM PREFERENCES
        </span>
        <h1 className="text-2xl font-bold font-display text-slate-900 mt-0.5">
          Hospital Queue Engine Settings
        </h1>
        <p className="text-xs text-slate-500">
          Configure notification thresholds, average consult duration standards, and demo data state.
        </p>
      </div>

      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Hospital Institution Name"
            value={settings.hospitalName}
            onChange={(e) => setSettings({ ...settings, hospitalName: e.target.value })}
            required
          />

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5 font-mono">
              Approaching Turn Notification Threshold (Patients Ahead)
            </label>
            <input
              type="number"
              min="1"
              max="10"
              value={settings.approachingTurnThreshold}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  approachingTurnThreshold: Number(e.target.value)
                })
              }
              className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-mono focus:ring-2 focus:ring-teal-500"
              required
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Fires the automated push notification when patients-ahead in queue drops to or below this number (SH-E5 / SH-J5).
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5 font-mono">
              Default Consultation Duration Baseline (Minutes)
            </label>
            <input
              type="number"
              min="3"
              max="60"
              value={settings.defaultConsultMinutes}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  defaultConsultMinutes: Number(e.target.value)
                })
              }
              className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-mono focus:ring-2 focus:ring-teal-500"
              required
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Baseline consultation length used for wait-time formula ranges when doctor history is nascent.
            </p>
          </div>

          <div className="pt-3 flex justify-end">
            <Button
              type="submit"
              variant="primary"
              size="md"
              icon={saved ? CheckCircle2 : Save}
            >
              {saved ? 'Settings Saved' : 'Save System Settings'}
            </Button>
          </div>
        </form>

        <div className="pt-6 border-t border-slate-200">
          <h4 className="text-xs font-bold uppercase font-mono text-slate-900 mb-1">
            Demo State Management
          </h4>
          <p className="text-xs text-slate-500 mb-3">
            Restore initial simulated multi-doctor queue dataset, active tokens, and notifications.
          </p>
          <Button
            variant="outline"
            size="sm"
            icon={RotateCcw}
            onClick={handleResetData}
            className="text-rose-600 border-rose-200 hover:bg-rose-50"
          >
            Reset Demo State to Initial Seed
          </Button>
        </div>
      </div>
    </div>
  );
}
