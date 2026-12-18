import { NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth/session';
import { getLeadsForUser } from '@/lib/db/leads';

export async function GET(request: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const search = (searchParams.get('search') || '').trim().toLowerCase();
  const status = searchParams.get('status') || 'all';
  const sortBy = searchParams.get('sortBy') || 'timestamp';
  const sortOrder = searchParams.get('sortOrder') === 'asc' ? 'asc' : 'desc';
  const page = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1);
  const pageSize = Math.min(50, Math.max(1, Number.parseInt(searchParams.get('pageSize') || '6', 10) || 6));

  const allLeads = await getLeadsForUser(session.uid, session.authMode === 'demo');

  const filtered = allLeads.filter((lead) => {
    const matchesSearch =
      !search ||
      lead.companyName.toLowerCase().includes(search) ||
      lead.fullName.toLowerCase().includes(search) ||
      lead.email.toLowerCase().includes(search) ||
      lead.industry.toLowerCase().includes(search);

    const matchesStatus = status === 'all' || lead.reportStatus === status;
    return matchesSearch && matchesStatus;
  });

  filtered.sort((a, b) => {
    let cmp = 0;
    if (sortBy === 'companyName') {
      cmp = a.companyName.localeCompare(b.companyName);
    } else if (sortBy === 'score') {
      const scoreA = a.aiAnalysis?.auditScores?.overall ?? 0;
      const scoreB = b.aiAnalysis?.auditScores?.overall ?? 0;
      cmp = scoreA - scoreB;
    } else {
      cmp = new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
    }
    return sortOrder === 'asc' ? cmp : -cmp;
  });

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;
  const items = filtered.slice(start, start + pageSize);

  return NextResponse.json({
    success: true,
    reports: items,
    pagination: {
      page: safePage,
      pageSize,
      total,
      totalPages,
    },
  });
}
