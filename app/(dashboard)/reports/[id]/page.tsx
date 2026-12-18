import React from 'react';
import Link from 'next/link';
import { ArrowLeft, AlertTriangle, Clock, Mail, HardDrive } from 'lucide-react';
import { getServerSession } from '@/lib/auth/session';
import { getLeadByIdForUser } from '@/lib/db/leads';
import ReportPreview from '@/components/ReportPreview';

export const metadata = {
  title: 'Report Details | InsightForge AI',
};

export default async function ReportDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getServerSession();
  const lead = session
    ? await getLeadByIdForUser(id, session.uid, session.authMode === 'demo')
    : null;

  if (!lead) {
    return (
      <div className="py-20 text-center space-y-4">
        <AlertTriangle className="w-12 h-12 text-amber-400 mx-auto" />
        <h1 className="text-2xl font-bold text-white">Report Not Found</h1>
        <p className="text-sm text-slate-400">
          No audit report matching ID ({id}) was found in your workspace.
        </p>
        <Link
          href="/reports"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-sm font-semibold text-white hover:border-slate-700"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Reports</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Link
          href="/reports"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Reports</span>
        </Link>

        {/* Report Delivery History */}
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 border border-slate-800">
            <Clock className="w-3.5 h-3.5 text-sky-400" />
            <span>{new Date(lead.timestamp).toLocaleString()}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 capitalize">
            <Mail className="w-3.5 h-3.5 text-indigo-400" />
            <span>Email: {lead.emailStatus}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 capitalize">
            <HardDrive className="w-3.5 h-3.5 text-emerald-400" />
            <span>Drive: {lead.pdfArchiveStatus}</span>
          </span>
        </div>
      </div>

      <ReportPreview lead={lead} />
    </div>
  );
}
