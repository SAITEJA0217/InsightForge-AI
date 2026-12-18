import fs from 'fs/promises';
import os from 'os';
import path from 'path';

let cachedDataDir: string | null = null;

/**
 * Resolves a writable data directory. Uses `<cwd>/data` when writable,
 * and falls back to `<os.tmpdir()>/insightforge-data` on read-only serverless filesystems.
 */
export async function getWritableDataDir(): Promise<string> {
  if (cachedDataDir) return cachedDataDir;

  const localDir = path.join(process.cwd(), 'data');
  try {
    await fs.mkdir(localDir, { recursive: true });
    const probe = path.join(localDir, '.write-probe');
    await fs.writeFile(probe, 'ok', 'utf-8');
    await fs.unlink(probe);
    cachedDataDir = localDir;
    return localDir;
  } catch {
    const tmpDir = path.join(os.tmpdir(), 'insightforge-data');
    await fs.mkdir(tmpDir, { recursive: true });
    cachedDataDir = tmpDir;
    return tmpDir;
  }
}
