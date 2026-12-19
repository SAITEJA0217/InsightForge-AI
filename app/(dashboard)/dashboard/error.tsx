'use client';

import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div
      role="alert"
      className="p-8 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-200 space-y-4 max-w-2xl mx-auto my-10"
    >
      <div className="flex items-center gap-3">
        <AlertTriangle className="w-6 h-6 text-rose-400 shrink-0" />
        <h2 className="text-lg font-bold text-white">Unable to Load Dashboard</h2>
      </div>
      <p className="text-sm text-rose-200/90">
        {error.message || 'A transient database error occurred while loading your workspace.'}
      </p>
      <button
        type="button"
        onClick={reset}
        className="px-4 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-white text-xs font-semibold inline-flex items-center gap-2"
      >
        <RefreshCw className="w-3.5 h-3.5" />
        <span>Try Again</span>
      </button>
    </div>
  );
}
