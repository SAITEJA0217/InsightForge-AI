import React from 'react';
import dynamic from 'next/dynamic';

const AnalyticsDashboard = dynamic(() => import('@/components/saas/AnalyticsDashboard'), {
  loading: () => (
    <div className="space-y-6">
      <div className="h-10 w-64 rounded-xl bg-slate-900/70 border border-slate-800 animate-pulse" />
      <div className="h-96 rounded-2xl bg-slate-900/60 border border-slate-800 animate-pulse" />
    </div>
  ),
});

export const metadata = {
  title: 'Analytics | InsightForge AI',
  description: 'Interactive SaaS revenue, user growth, and conversion analytics powered by Recharts.',
};

export default function AnalyticsPage() {
  return <AnalyticsDashboard />;
}
