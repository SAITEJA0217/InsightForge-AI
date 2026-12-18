import { NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth/session';
import { getLeadsForUser } from '@/lib/db/leads';
import { buildAnalyticsSnapshot } from '@/lib/analytics/data';
import { analyticsQuerySchema } from '@/lib/validations';

export async function GET(request: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const parsed = analyticsQuerySchema.safeParse({
    range: searchParams.get('range') || '30d',
    search: searchParams.get('search') || '',
    channel: searchParams.get('channel') || 'all',
  });

  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: 'Invalid analytics query parameters', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const leads = await getLeadsForUser(session.uid, session.authMode === 'demo');
  const snapshot = buildAnalyticsSnapshot(
    parsed.data.range,
    leads,
    parsed.data.search,
    parsed.data.channel
  );

  return NextResponse.json({ success: true, snapshot });
}
