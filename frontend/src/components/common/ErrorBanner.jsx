// frontend/src/components/common/ErrorBanner.jsx
import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import Button from './Button';

export default function ErrorBanner({
  message = 'An error occurred while loading this section.',
  error,
  onRetry,
  className = ''
}) {
  const displayMsg = typeof error === 'string' ? error : error?.message || message;

  return (
    <div
      role="alert"
      className={`rounded-2xl bg-rose-50 border border-rose-200/80 p-4 text-rose-800 flex items-start gap-3 text-left ${className}`}
    >
      <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
      <div className="flex-1">
        <h5 className="text-sm font-semibold font-display text-rose-900">Something went wrong</h5>
        <p className="text-xs text-rose-700 mt-0.5">{displayMsg}</p>
      </div>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry} icon={RefreshCw} className="shrink-0 bg-white border-rose-200 text-rose-800 hover:bg-rose-100/50">
          Retry
        </Button>
      )}
    </div>
  );
}
