import fs from 'fs/promises';
import path from 'path';
import { getAdminDb, isFirebaseAdminConfigured } from '../firebase/admin';
import { Lead } from '../../types';

export interface MigrationOptions {
  jsonPath?: string;
  dryRun?: boolean;
}

export interface MigrationResult {
  dryRun: boolean;
  total: number;
  sourceCount: number;
  destinationCountBefore: number;
  destinationCountAfter: number;
  imported: number;
  wouldImport: number;
  skipped: number;
  errors: string[];
}

/**
 * Idempotently migrates existing leads from local data/leads.json into Firestore.
 * Supports dry-run mode and source/destination record count reconciliation.
 * Existing document IDs in Firestore are skipped to prevent duplicate imports.
 */
export async function migrateLocalLeadsToFirestore(
  options: MigrationOptions | string = {}
): Promise<MigrationResult> {
  const opts: MigrationOptions =
    typeof options === 'string' ? { jsonPath: options } : options;
  const jsonPath = opts.jsonPath || path.join(process.cwd(), 'data', 'leads.json');
  const dryRun = Boolean(opts.dryRun);

  if (!isFirebaseAdminConfigured()) {
    throw new Error('Firebase Admin SDK must be configured before migrating leads to Firestore.');
  }

  const raw = await fs.readFile(jsonPath, 'utf-8');
  const leads = JSON.parse(raw) as Lead[];
  const db = getAdminDb()!;

  const beforeSnap = await db.collection('leads').get();
  const destinationCountBefore = beforeSnap.size ?? 0;

  let imported = 0;
  let wouldImport = 0;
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

      if (dryRun) {
        wouldImport += 1;
      } else {
        await docRef.set(lead);
        imported += 1;
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      errors.push(`Lead ${lead.id}: ${msg}`);
    }
  }

  const destinationCountAfter = dryRun
    ? destinationCountBefore
    : destinationCountBefore + imported;

  return {
    dryRun,
    total: leads.length,
    sourceCount: leads.length,
    destinationCountBefore,
    destinationCountAfter,
    imported,
    wouldImport,
    skipped,
    errors,
  };
}
