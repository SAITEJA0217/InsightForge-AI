import React from 'react';
import ReportsListClient from '@/components/saas/ReportsListClient';

export const metadata = {
  title: 'Reports | InsightForge AI',
  description: 'Search, filter, sort, and download AI Growth Audit reports.',
};

export default function ReportsPage() {
  return <ReportsListClient />;
}
