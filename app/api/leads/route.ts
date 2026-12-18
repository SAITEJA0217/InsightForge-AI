import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
import { getServerSession, isAdminSession } from '@/lib/auth/session';
import { getAllLeadsForAdmin } from '@/lib/db/leads';
import { adminLeadsQuerySchema } from '@/lib/validations';
import { logger } from '@/utils/logger';

export async function GET(request: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  if (!isAdminSession(session)) {
    return NextResponse.json({ success: false, error: 'Forbidden: Admin role required' }, { status: 403 });
  }

  try {
    const searchParams = new URL(request.url).searchParams;
    const parsed = adminLeadsQuerySchema.safeParse({
      search: searchParams.get('search') || '',
      status: searchParams.get('status') || 'all',
      page: searchParams.get('page') || '1',
      pageSize: searchParams.get('pageSize') || '50',
    });

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: 'Invalid query parameters', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    logger.info('Fetching leads for admin dashboard...');
    const result = await getAllLeadsForAdmin(parsed.data);
    return NextResponse.json({
      success: true,
      leads: result.leads,
      pagination: result.pagination,
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to fetch leads';
    logger.error(`Error fetching leads: ${msg}`);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch leads', message: msg },
      { status: 500 }
    );
  }
}
