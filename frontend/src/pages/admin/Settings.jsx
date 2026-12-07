// frontend/src/pages/admin/Settings.jsx
import React, { useState, useEffect } from 'react';
import { getAdminSettings, updateAdminSettings } from '../../services/api/settingsApi';
import { USE_MOCK } from '../../services/api/httpClient';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import { Save, RotateCcw, CheckCircle2 } from 'lucide-react';

export default function AdminSettings() {
  const [settings, setSettings] = useState({
    approachingTurnThreshold: 2,
    defaultConsultMinutes: 15,
    noShowGraceMinutes: 10
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function loadSettings() {
      try {
        setLoading(true);
        setError(null);
        const res = await getAdminSettings();
        if (res.data) {
          setSettings({
            approachingTurnThreshold: res.data.approachingTurnThreshold ?? 2,
            defaultConsultMinutes: res.data.defaultConsultMinutes ?? 15,
            noShowGraceMinutes: res.data.noShowGraceMinutes ?? 10
          });
        }
      } catch (err) {
        setError(err.message || 'Failed to load system settings.');
      } finally {
        setLoading(false);
      }
    }
    loadSettings();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError(null);
      const res = await updateAdminSettings(settings);
      if (res.data) {
        setSettings({
          approachingTurnThreshold: res.data.approachingTurnThreshold ?? settings.approachingTurnThreshold,
          defaultConsultMinutes: res.data.defaultConsultMinutes ?? settings.defaultConsultMinutes,
          noShowGraceMinutes: res.data.noShowGraceMinutes ?? settings.noShowGraceMinutes
        });
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(err.message || 'Failed to save system settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetData = async () => {
    if (!USE_MOCK) return;
    if (window.confirm('Reset all demo queue and appointment data back to original fresh seed state?')) {
      const { resetStoredState } = await import('../../services/mockStore/initialStore');
      resetStoredState();
      window.location.reload();
    }
  };

  if (loading) return <LoadingSpinner message="Loading queue engine configuration..." />;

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
          Configure live notification thresholds, default consult durations, and automated no-show grace timing.
        </p>
      </div>

      {error && <ErrorBanner error={error} />}

      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
        <form onSubmit={handleSave} className="space-y-4">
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
              Fires the automated push notification when patients-ahead in queue drops to or below this number.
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

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5 font-mono">
              No-Show Grace Period (Minutes)
            </label>
            <input
              type="number"
              min="1"
              max="60"
              value={settings.noShowGraceMinutes}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  noShowGraceMinutes: Number(e.target.value)
                })
              }
              className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-mono focus:ring-2 focus:ring-teal-500"
              required
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Automatically marks a CALLED patient as NO_SHOW if they do not enter within this grace window.
            </p>
          </div>

          <div className="pt-3 flex justify-end">
            <Button
              type="submit"
              variant="primary"
              size="md"
              isLoading={saving}
              icon={saved ? CheckCircle2 : Save}
            >
              {saved ? 'Settings Saved' : 'Save System Settings'}
            </Button>
          </div>
        </form>

        {USE_MOCK && (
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
        )}
      </div>
    </div>
  );
}
