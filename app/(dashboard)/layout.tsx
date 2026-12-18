import React from 'react';
import { redirect } from 'next/navigation';
import { getServerSession } from '@/lib/auth/session';
import DashboardShell from '@/components/saas/DashboardShell';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession();
  if (!session) {
    redirect('/login');
  }

  return (
    <DashboardShell
      initialUser={{
        uid: session.uid,
        email: session.email,
        displayName: session.displayName,
        authMode: session.authMode,
      }}
    >
      {children}
    </DashboardShell>
  );
}
