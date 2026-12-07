// frontend/src/components/common/ServerStatusBanner.jsx
import React, { useState, useEffect } from 'react';
import { WifiOff, RefreshCw } from 'lucide-react';
import {
  USE_MOCK,
  subscribeServerStatus,
  pingServerHealth
} from '../../services/api/httpClient';

export default function ServerStatusBanner() {
  const [reachable, setReachable] = useState(true);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    if (USE_MOCK) return undefined;
    const unsub = subscribeServerStatus((ok) => setReachable(ok));

    let intervalId = null;
    if (!reachable) {
      intervalId = setInterval(() => {
        pingServerHealth();
      }, 10000);
    }

    return () => {
      unsub();
      if (intervalId) clearInterval(intervalId);
    };
  }, [reachable]);

  if (USE_MOCK || reachable) return null;

  const handleManualRetry = async () => {
    setRetrying(true);
    await pingServerHealth();
    setRetrying(false);
  };

  return (
    <div
      role="status"
      className="bg-amber-600 text-white text-xs font-medium px-4 py-2 flex items-center justify-center gap-3 z-50"
    >
      <WifiOff className="w-4 h-4 shrink-0 animate-pulse" />
      <span>Server is waking up or unreachable — retrying automatically…</span>
      <button
        type="button"
        onClick={handleManualRetry}
        disabled={retrying}
        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-white/20 hover:bg-white/30 font-semibold transition-colors disabled:opacity-60"
      >
        <RefreshCw className={`w-3 h-3 ${retrying ? 'animate-spin' : ''}`} />
        <span>Retry Now</span>
      </button>
    </div>
  );
}
