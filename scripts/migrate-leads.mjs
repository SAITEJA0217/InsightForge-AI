import fs from 'fs/promises';
import path from 'path';
import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const dryRun = process.argv.includes('--dry-run');
const jsonPath = path.join(process.cwd(), 'data', 'leads.json');

const projectId = process.env.FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

if (!projectId || !clientEmail || !privateKey) {
  console.error(
    'BLOCKED: Missing FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, or FIREBASE_PRIVATE_KEY. Migration not executed.'
  );
  process.exit(1);
}

const app =
  getApps().length > 0
    ? getApps()[0]
    : initializeApp({
        credential: cert({ projectId, clientEmail, privateKey }),
      });

const db = getFirestore(app);
const raw = await fs.readFile(jsonPath, 'utf-8');
const leads = JSON.parse(raw);

const beforeSnap = await db.collection('leads').get();
const destinationCountBefore = beforeSnap.size;

let imported = 0;
let wouldImport = 0;
let skipped = 0;
const errors = [];

for (const lead of leads) {
  if (!lead?.id) {
    errors.push('Skipped record missing id');
    continue;
  }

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
}

const destinationCountAfter = dryRun
  ? destinationCountBefore
  : destinationCountBefore + imported;

console.log(
  JSON.stringify(
    {
      dryRun,
      projectId,
      sourceCount: leads.length,
      destinationCountBefore,
      destinationCountAfter,
      imported,
      wouldImport,
      skipped,
      errors,
    },
    null,
    2
  )
);
