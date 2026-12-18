import fs from 'fs/promises';
import path from 'path';
import { getAdminDb, isFirebaseAdminConfigured } from '../firebase/admin';
import { Lead } from '../../types';

export interface MigrationResult {
  total: number;
  imported: number;
  skipped: number;
  errors: string[];
}

/**
 * Idempotently migrates existing leads from local data/leads.json into Firestore.
 * Existing document IDs in Firestore are skipped to prevent duplicate imports.
 */
export async function migrateLocalLeadsToFirestore(
  jsonPath = path.join(process.cwd(), 'data', 'leads.json')
): Promise<MigrationResult> {
  if (!isFirebaseAdminConfigured()) {
    throw new Error('Firebase Admin SDK must be configured before migrating leads to Firestore.');
  }

  const raw = await fs.readFile(jsonPath, 'utf-8');
  const leads = JSON.parse(raw) as Lead[];
  const db = getAdminDb()!;

  let imported = 0;
  let skipped = 0;
  const errors: string[] = [];

  for (const lead of leads) {
    if (!lead?.id) {
      errors.push('Skipped record missing id');
      continue;
    }

    try {
      const docRef = db.collection('leads').doc(lead.id);
      const existing = await docRef.get();
      if (existing.exists) {
        skipped += 1;
        continue;
      }
      await docRef.set(lead);
      imported += 1;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      errors.push(`Lead ${lead.id}: ${msg}`);
    }
  }

  return {
    total: leads.length,
    imported,
    skipped,
    errors,
  };
}
