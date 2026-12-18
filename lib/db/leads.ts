import { getAdminDb, isFirebaseAdminConfigured } from '../firebase/admin';
import { getLeads, getLeadById, saveLead, updateLeadStatus } from '../storage';
import { Lead } from '../../types';

export interface AdminLeadsQuery {
  search?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface PaginatedLeadsResult {
  leads: Lead[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

function assertLocalStorageAllowed(): void {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_LOCAL_STORAGE !== 'true') {
    throw new Error(
      'Firestore is not configured. Production lead storage requires Firebase Admin credentials (or ALLOW_LOCAL_STORAGE=true for demo evaluation).'
    );
  }
}

function filterAndPaginateLeads(allLeads: Lead[], query: AdminLeadsQuery): PaginatedLeadsResult {
  const search = (query.search || '').trim().toLowerCase();
  const status = query.status || 'all';
  const page = Math.max(1, query.page || 1);
  const pageSize = Math.min(100, Math.max(1, query.pageSize || 50));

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

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;

  return {
    leads: filtered.slice(start, start + pageSize),
    pagination: {
      page: safePage,
      pageSize,
      total,
      totalPages,
    },
  };
}

export async function getAllLeadsForAdmin(query: AdminLeadsQuery = {}): Promise<PaginatedLeadsResult> {
  if (isFirebaseAdminConfigured()) {
    const db = getAdminDb()!;
    const snap = await db.collection('leads').orderBy('timestamp', 'desc').get();
    const allLeads = snap.docs.map((doc) => doc.data() as Lead);
    return filterAndPaginateLeads(allLeads, query);
  }

  assertLocalStorageAllowed();
  const allLeads = await getLeads();
  return filterAndPaginateLeads(allLeads, query);
}

export async function getLeadByIdFromStore(id: string): Promise<Lead | null> {
  if (isFirebaseAdminConfigured()) {
    const db = getAdminDb()!;
    const snap = await db.collection('leads').doc(id).get();
    return snap.exists ? (snap.data() as Lead) : null;
  }

  assertLocalStorageAllowed();
  const lead = await getLeadById(id);
  return lead || null;
}

export async function getLeadsForUser(uid: string, includeDemo = false): Promise<Lead[]> {
  if (isFirebaseAdminConfigured()) {
    const db = getAdminDb()!;
    const snap = await db
      .collection('leads')
      .where('userId', '==', uid)
      .orderBy('timestamp', 'desc')
      .get();

    return snap.docs.map((doc) => doc.data() as Lead);
  }

  assertLocalStorageAllowed();
  const allLeads = await getLeads();
  return allLeads.filter((l) => l.userId === uid || (includeDemo && !l.userId));
}

export async function getLeadByIdForUser(id: string, uid: string, allowDemo = false): Promise<Lead | null> {
  if (isFirebaseAdminConfigured()) {
    const db = getAdminDb()!;
    const snap = await db.collection('leads').doc(id).get();
    if (!snap.exists) return null;
    const lead = snap.data() as Lead;
    return lead.userId === uid ? lead : null;
  }

  assertLocalStorageAllowed();
  const lead = await getLeadById(id);
  if (!lead) return null;
  if (lead.userId === uid || (allowDemo && !lead.userId)) {
    return lead;
  }
  return null;
}

export async function saveLeadForStore(lead: Lead): Promise<void> {
  if (isFirebaseAdminConfigured()) {
    const db = getAdminDb()!;
    await db.collection('leads').doc(lead.id).set(lead, { merge: true });
    return;
  }

  assertLocalStorageAllowed();
  await saveLead(lead);
}

export async function updateLeadForStore(
  id: string,
  updates: Partial<
    Pick<
      Lead,
      'reportStatus' | 'emailStatus' | 'pdfArchiveStatus' | 'scrapedData' | 'aiAnalysis' | 'pdfUrl' | 'driveFileId' | 'error'
    >
  >
): Promise<void> {
  if (isFirebaseAdminConfigured()) {
    const db = getAdminDb()!;
    await db.collection('leads').doc(id).set(updates, { merge: true });
    return;
  }

  assertLocalStorageAllowed();
  await updateLeadStatus(id, updates);
}
