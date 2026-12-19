import fs from 'fs';
import path from 'path';

export function hasConfiguredEnvVar(name: string): boolean {
  if (process.env[name]) {
    return true;
  }
  try {
    const envPath = path.join(process.cwd(), '.env.local');
    const content = fs.readFileSync(envPath, 'utf8');
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const match = content.match(new RegExp(`^${escaped}=(.+)$`, 'm'));
    return Boolean(match && match[1].trim().replace(/^["']|["']$/g, '').length > 0);
  } catch {
    return false;
  }
}

export function isFirebaseBuildConfigured(): boolean {
  return hasConfiguredEnvVar('NEXT_PUBLIC_FIREBASE_API_KEY');
}
