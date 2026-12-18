import { getAdminDb, isFirebaseAdminConfigured } from '../firebase/admin';
import { getLeads, getLeadById, saveLead, updateLeadStatus } from '../storage';
import { Lead } from '../../types';

export async function getLeadsForUser(uid: string, includeDemo = false): Promise<Lead[]> {
  if (isFirebaseAdminConfigured()) {
    const db = getAdminDb()!;
    const snap = await db
      .collection('leads')
      .where('userId', '==', uid)
      .orderBy('timestamp', 'desc')
      .get();

    const userLeads = snap.docs.map((doc) => doc.data() as Lead);
    if (includeDemo && userLeads.length === 0) {
      const localLeads = await getLeads();
      return localLeads.filter((l) => !l.userId || l.userId === uid);
    }
    return userLeads;
  }

  const allLeads = await getLeads();
  return allLeads.filter((l) => l.userId === uid || (includeDemo && !l.userId));
}

export async function getLeadByIdForUser(id: string, uid: string, allowDemo = false): Promise<Lead | null> {
  if (isFirebaseAdminConfigured()) {
    const db = getAdminDb()!;
    const snap = await db.collection('leads').doc(id).get();
    if (snap.exists) {
      const lead = snap.data() as Lead;
      if (lead.userId === uid) return lead;
      return null;
    }
    if (allowDemo) {
      const local = await getLeadById(id);
      if (local && !local.userId) return local;
    }
    return null;
  }

  const lead = await getLeadById(id);
  if (!lead) return null;
  if (lead.userId === uid || (allowDemo && !lead.userId)) {
    return lead;
  }
  return null;
}

export async function saveLeadForStore(lead: Lead): Promise<void> {
  await saveLead(lead);
  if (isFirebaseAdminConfigured() && lead.userId) {
    const db = getAdminDb()!;
    await db.collection('leads').doc(lead.id).set(lead, { merge: true });
  }
}

export async function updateLeadForStore(
  id: string,
  updates: Partial<Pick<Lead, 'reportStatus' | 'emailStatus' | 'pdfArchiveStatus' | 'scrapedData' | 'aiAnalysis' | 'pdfUrl' | 'driveFileId' | 'error'>>,
  userId?: string
): Promise<void> {
  await updateLeadStatus(id, updates);
  if (isFirebaseAdminConfigured() && userId) {
    const db = getAdminDb()!;
    await db.collection('leads').doc(id).set(updates, { merge: true });
  }
}
