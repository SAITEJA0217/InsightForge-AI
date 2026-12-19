import React from 'react';
import Link from 'next/link';
import { getServerSession } from '@/lib/auth/session';
import { getLeadsForUser } from '@/lib/db/leads';
import { getUserProfile } from '@/lib/db/users';
import { BarChart3, Bot, FileText, PlusCircle, ArrowRight, CheckCircle2, Sparkles, AlertTriangle } from 'lucide-react';

export const metadata = {
  title: 'Dashboard | InsightForge AI',
  description: 'SaaS workspace overview for InsightForge AI lead audits, analytics, and AI insights.',
};

export default async function DashboardPage() {
  const session = await getServerSession();
  const isDemo = session?.authMode === 'demo';
  let leads: Awaited<ReturnType<typeof getLeadsForUser>> = [];
  let profile: Awaited<ReturnType<typeof getUserProfile>> = null;
  let loadError = '';

  if (session) {
    try {
      [leads, profile] = await Promise.all([
        getLeadsForUser(session.uid, isDemo),
        getUserProfile(session.uid),
      ]);
    } catch (err) {
      loadError =
        err instanceof Error
          ? err.message
          : 'Unable to load workspace data from Firestore.';
    }
  }

  const displayName = profile?.displayName || session?.displayName || 'Workspace User';

  const completedReports = leads.filter((l) => l.reportStatus === 'completed').length;
  const avgScore =
    completedReports > 0
      ? Math.round(
          leads
            .filter((l) => l.aiAnalysis?.auditScores?.overall)
            .reduce((acc, l) => acc + (l.aiAnalysis?.auditScores?.overall || 0), 0) /
            Math.max(1, leads.filter((l) => l.aiAnalysis?.auditScores?.overall).length)
        )
      : 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Welcome back, {displayName}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Your centralized command center for AI lead enrichment, SaaS analytics, and executive reports.
          </p>
        </div>

        <Link
          href="/lead"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white text-sm font-semibold shadow-lg shadow-sky-500/20 transition-all self-start"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Run New Lead Audit</span>
        </Link>
      </div>

      {loadError && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-sm text-rose-200 flex items-center gap-3"
        >
          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
          <span>Workspace data could not be loaded: {loadError}</span>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800/80 space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Workspace Reports</div>
          <div className="text-3xl font-extrabold text-white">{leads.length}</div>
          <div className="text-xs text-emerald-400 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{completedReports} completed audits</span>
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800/80 space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Avg. AI Readiness</div>
          <div className="text-3xl font-extrabold text-sky-400">{avgScore > 0 ? `${avgScore}%` : '—'}</div>
          <div className="text-xs text-slate-400">Across completed lead audits</div>
        </div>

        <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800/80 space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Auth Provider</div>
          <div className="text-xl font-bold text-white capitalize">
            {session?.authMode === 'firebase' ? 'Firebase Auth' : 'Demo Session'}
          </div>
          <div className="text-xs text-slate-400">Server-verified HttpOnly session</div>
        </div>

        <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800/80 space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">AI Engine</div>
          <div className="text-xl font-bold text-indigo-400 flex items-center gap-2">
            <Sparkles className="w-5 h-5" />
            <span>Gemini 2.5 Flash</span>
          </div>
          <div className="text-xs text-slate-400">With intelligent fallback guard</div>
        </div>
      </div>

      {/* Quick Navigation Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link
          href="/analytics"
          className="group p-6 rounded-2xl bg-slate-900/50 border border-slate-800/80 hover:border-sky-500/40 transition-all space-y-3"
        >
          <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400">
            <BarChart3 className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-bold text-white flex items-center justify-between">
            <span>SaaS Analytics</span>
            <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-sky-400 group-hover:translate-x-1 transition-all" />
          </h2>
          <p className="text-sm text-slate-400">
            Explore MRR, active users, conversion rates, channel performance, and interactive Recharts visualizations.
          </p>
        </Link>

        <Link
          href="/ai-assistant"
          className="group p-6 rounded-2xl bg-slate-900/50 border border-slate-800/80 hover:border-indigo-500/40 transition-all space-y-3"
        >
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <Bot className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-bold text-white flex items-center justify-between">
            <span>AI Strategy Assistant</span>
            <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-indigo-400 group-hover:translate-x-1 transition-all" />
          </h2>
          <p className="text-sm text-slate-400">
            Chat with Gemini AI grounded in your workspace reports and SaaS metrics with full conversation history.
          </p>
        </Link>

        <Link
          href="/reports"
          className="group p-6 rounded-2xl bg-slate-900/50 border border-slate-800/80 hover:border-emerald-500/40 transition-all space-y-3"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <FileText className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-bold text-white flex items-center justify-between">
            <span>Audit Reports</span>
            <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-emerald-400 group-hover:translate-x-1 transition-all" />
          </h2>
          <p className="text-sm text-slate-400">
            Search, filter, sort, and paginate all generated AI Growth Audits and download Puppeteer PDFs.
          </p>
        </Link>
      </div>

      {/* Recent Reports */}
      <div className="p-6 rounded-2xl bg-slate-900/50 border border-slate-800/80 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Recent Audit Reports</h2>
          <Link href="/reports" className="text-xs font-semibold text-sky-400 hover:text-sky-300">
            View all reports &rarr;
          </Link>
        </div>

        {leads.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-400">
            No audit reports yet. Run your first AI lead audit to populate your workspace.
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {leads.slice(0, 5).map((lead) => (
              <div key={lead.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-white text-sm">{lead.companyName}</div>
                  <div className="text-xs text-slate-400">
                    {lead.fullName} &bull; {lead.industry} &bull; {new Date(lead.timestamp).toLocaleDateString()}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 capitalize">
                    {lead.reportStatus.replace('_', ' ')}
                  </span>
                  <Link
                    href={`/reports/${lead.id}`}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-white transition-colors"
                  >
                    Open Report
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
