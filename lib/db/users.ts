import fs from 'fs/promises';
import path from 'path';
import { getAdminDb, isFirebaseAdminConfigured } from '../firebase/admin';
import { getWritableDataDir } from './paths';
import { UserProfile } from '../../types';

async function getUsersFilePath(): Promise<string> {
  const dir = await getWritableDataDir();
  return path.join(dir, 'users.json');
}

async function readLocalUsers(): Promise<Record<string, UserProfile>> {
  const filePath = await getUsersFilePath();
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(raw) as Record<string, UserProfile>;
  } catch {
    return {};
  }
}

async function writeLocalUsers(users: Record<string, UserProfile>): Promise<void> {
  const filePath = await getUsersFilePath();
  await fs.writeFile(filePath, JSON.stringify(users, null, 2), 'utf-8');
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  if (isFirebaseAdminConfigured()) {
    const db = getAdminDb()!;
    const snap = await db.collection('users').doc(uid).get();
    if (!snap.exists) return null;
    return snap.data() as UserProfile;
  }

  const users = await readLocalUsers();
  return users[uid] || null;
}

export async function upsertUserProfile(
  uid: string,
  updates: Partial<Omit<UserProfile, 'uid' | 'createdAt'>> & { email?: string }
): Promise<UserProfile> {
  const now = new Date().toISOString();
  const existing = await getUserProfile(uid);

  const profile: UserProfile = {
    uid,
    email: updates.email ?? existing?.email ?? '',
    displayName: updates.displayName ?? existing?.displayName ?? 'InsightForge User',
    companyName: updates.companyName ?? existing?.companyName ?? '',
    role: updates.role ?? existing?.role ?? 'Member',
    photoURL: updates.photoURL ?? existing?.photoURL ?? '',
    plan: updates.plan ?? existing?.plan ?? 'pro',
    notificationsEnabled: updates.notificationsEnabled ?? existing?.notificationsEnabled ?? true,
    weeklyDigestEnabled: updates.weeklyDigestEnabled ?? existing?.weeklyDigestEnabled ?? true,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  if (isFirebaseAdminConfigured()) {
    const db = getAdminDb()!;
    await db.collection('users').doc(uid).set(profile, { merge: true });
    return profile;
  }

  const users = await readLocalUsers();
  users[uid] = profile;
  await writeLocalUsers(users);
  return profile;
}
