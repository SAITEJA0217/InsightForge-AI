import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
import { getServerSession, isAdminSession } from '@/lib/auth/session';
import { getLeadByIdFromStore } from '@/lib/db/leads';
import { logger } from '@/utils/logger';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  const resolvedParams = await params;
  const id = resolvedParams.id;
  try {
    logger.info(`Fetching lead details for ID: ${id}`);
    const lead = await getLeadByIdFromStore(id);
    if (!lead) {
      return NextResponse.json({ success: false, error: 'Lead not found' }, { status: 404 });
    }

    const isOwner = lead.userId === session.uid;
    if (!isAdminSession(session) && !isOwner) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    return NextResponse.json({ success: true, lead });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to fetch lead details';
    logger.error(`Error fetching lead ${id}: ${msg}`);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch lead details', message: msg },
      { status: 500 }
    );
  }
}
