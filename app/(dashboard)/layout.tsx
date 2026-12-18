import React from 'react';
import { redirect } from 'next/navigation';
import { getServerSession } from '@/lib/auth/session';
import { getUserProfile } from '@/lib/db/users';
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

  const profile = await getUserProfile(session.uid);

  return (
    <DashboardShell
      initialUser={{
        uid: session.uid,
        email: session.email,
        displayName: profile?.displayName || session.displayName,
        authMode: session.authMode,
      }}
    >
      {children}
    </DashboardShell>
  );
}
