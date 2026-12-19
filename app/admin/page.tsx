import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { getServerSession, isAdminSession } from '@/lib/auth/session';
import AdminTable from '../../components/AdminTable';
import Footer from '../../components/Footer';

export default async function AdminPage() {
  const session = await getServerSession();
  if (!session) {
    redirect('/login?redirect=/admin');
  }

  if (!isAdminSession(session)) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6 text-center">
        <ShieldAlert className="w-14 h-14 text-rose-400 mb-4" />
        <h1 className="text-2xl font-extrabold text-white mb-2">403 — Admin Access Required</h1>
        <p className="text-sm text-slate-400 max-w-md mb-6">
          Your account ({session.email}) does not have administrator privileges to view all workspace leads.
        </p>
        <Link
          href="/dashboard"
          className="px-5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-sm font-semibold text-white inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Dashboard</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100 overflow-hidden selection:bg-sky-500/30 selection:text-sky-200">
      <main className="flex-1">
        <AdminTable />
      </main>
      <Footer />
    </div>
  );
}
