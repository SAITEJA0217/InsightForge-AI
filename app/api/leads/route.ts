import { NextResponse } from 'next/server';
import { getServerSession, isAdminSession } from '@/lib/auth/session';
import { getLeads } from '@/lib/storage';
import { logger } from '@/utils/logger';

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  if (!isAdminSession(session)) {
    return NextResponse.json({ success: false, error: 'Forbidden: Admin role required' }, { status: 403 });
  }

  try {
    logger.info('Fetching all leads for admin dashboard...');
    const leads = await getLeads();
    return NextResponse.json({ success: true, leads });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to fetch leads';
    logger.error(`Error fetching leads: ${msg}`);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch leads', message: msg },
      { status: 500 }
    );
  }
}
