import fs from 'fs/promises';
import path from 'path';
import { getAdminDb, isFirebaseAdminConfigured } from '../firebase/admin';
import { getWritableDataDir } from './paths';
import { ChatMessage } from '../../types';

async function getChatsFilePath(): Promise<string> {
  const dir = await getWritableDataDir();
  return path.join(dir, 'chats.json');
}

async function readLocalChats(): Promise<Record<string, ChatMessage[]>> {
  const filePath = await getChatsFilePath();
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(raw) as Record<string, ChatMessage[]>;
  } catch {
    return {};
  }
}

async function writeLocalChats(chats: Record<string, ChatMessage[]>): Promise<void> {
  const filePath = await getChatsFilePath();
  await fs.writeFile(filePath, JSON.stringify(chats, null, 2), 'utf-8');
}

export async function getChatHistory(uid: string): Promise<ChatMessage[]> {
  if (isFirebaseAdminConfigured()) {
    const db = getAdminDb()!;
    const doc = await db.collection('users').doc(uid).collection('chats').doc('default').get();
    if (!doc.exists) return [];
    const data = doc.data() as { messages?: ChatMessage[] } | undefined;
    return data?.messages || [];
  }

  const all = await readLocalChats();
  return all[uid] || [];
}

export async function appendChatMessages(uid: string, newMessages: ChatMessage[]): Promise<ChatMessage[]> {
  const existing = await getChatHistory(uid);
  const updated = [...existing, ...newMessages].slice(-50);

  if (isFirebaseAdminConfigured()) {
    const db = getAdminDb()!;
    await db
      .collection('users')
      .doc(uid)
      .collection('chats')
      .doc('default')
      .set({ messages: updated, updatedAt: new Date().toISOString() }, { merge: true });
    return updated;
  }

  const all = await readLocalChats();
  all[uid] = updated;
  await writeLocalChats(all);
  return updated;
}

export async function clearChatHistory(uid: string): Promise<void> {
  if (isFirebaseAdminConfigured()) {
    const db = getAdminDb()!;
    await db
      .collection('users')
      .doc(uid)
      .collection('chats')
      .doc('default')
      .set({ messages: [], updatedAt: new Date().toISOString() }, { merge: true });
    return;
  }

  const all = await readLocalChats();
  all[uid] = [];
  await writeLocalChats(all);
}
