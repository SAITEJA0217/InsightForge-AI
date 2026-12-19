import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as adminModule from '@/lib/firebase/admin';
import * as sessionModule from '@/lib/auth/session';
import {
  saveLeadForStore,
  updateLeadForStore,
  getAllLeadsForAdmin,
  getLeadByIdFromStore,
  normalizeLeadRecord,
  normalizeLeadUpdates,
} from '@/lib/db/leads';
import { migrateLocalLeadsToFirestore } from '@/lib/db/migrate-leads';
import { GET as getLeadsApi } from '@/app/api/leads/route';
import { isServerlessEnvironment, resolvePuppeteerConfig, generatePdfBuffer } from '@/lib/puppeteer';
import { generateAIAnalysisWithMeta } from '@/lib/gemini';
import { Lead } from '@/types';

const sampleLead: Lead = {
  id: 'lead-fs-1',
  userId: 'user-1',
  fullName: 'Jane Doe',
  email: 'jane@acme.com',
  companyName: 'Acme Cloud',
  websiteUrl: 'https://example.com',
  industry: 'Cloud',
  businessGoals: 'Scale enterprise pipeline',
  painPoints: 'Manual outreach',
  timestamp: '2026-12-18T10:00:00.000Z',
  reportStatus: 'completed',
  emailStatus: 'failed',
  pdfArchiveStatus: 'failed',
};

describe('Firestore Lead Storage (Mocked Admin SDK — NOT Live Firestore)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('creates and retrieves leads from Firestore when Firebase Admin is configured', async () => {
    const setMock = vi.fn().mockResolvedValue(undefined);
    const getDocMock = vi.fn().mockResolvedValue({ exists: true, data: () => sampleLead });
    const getAllMock = vi.fn().mockResolvedValue({
      docs: [{ data: () => sampleLead }, { data: () => ({ ...sampleLead, id: 'lead-fs-2', companyName: 'Beta AI' }) }],
    });

    const mockDb = {
      collection: vi.fn(() => ({
        doc: vi.fn(() => ({ set: setMock, get: getDocMock })),
        orderBy: vi.fn(() => ({ get: getAllMock })),
      })),
    };

    vi.spyOn(adminModule, 'isFirebaseAdminConfigured').mockReturnValue(true);
    vi.spyOn(adminModule, 'getAdminDb').mockReturnValue(mockDb as unknown as ReturnType<typeof adminModule.getAdminDb>);

    await saveLeadForStore(sampleLead);
    expect(setMock).toHaveBeenCalledWith(sampleLead, { merge: true });

    const fetched = await getLeadByIdFromStore('lead-fs-1');
    expect(fetched?.companyName).toBe('Acme Cloud');

    const paginated = await getAllLeadsForAdmin({ search: 'Beta', page: 1, pageSize: 10 });
    expect(paginated.leads).toHaveLength(1);
    expect(paginated.leads[0].companyName).toBe('Beta AI');
    expect(paginated.pagination.total).toBe(1);
  });

  it('propagates Firestore failures instead of silently falling back to local JSON', async () => {
    const mockDb = {
      collection: vi.fn(() => ({
        orderBy: vi.fn(() => ({
          get: vi.fn().mockRejectedValue(new Error('Firestore unavailable')),
        })),
      })),
    };

    vi.spyOn(adminModule, 'isFirebaseAdminConfigured').mockReturnValue(true);
    vi.spyOn(adminModule, 'getAdminDb').mockReturnValue(mockDb as unknown as ReturnType<typeof adminModule.getAdminDb>);

    await expect(getAllLeadsForAdmin()).rejects.toThrow('Firestore unavailable');
  });

  it('blocks local JSON fallback in production unless ALLOW_LOCAL_STORAGE=true', async () => {
    vi.spyOn(adminModule, 'isFirebaseAdminConfigured').mockReturnValue(false);
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('ALLOW_LOCAL_STORAGE', 'false');

    await expect(getAllLeadsForAdmin()).rejects.toThrow(/Firestore is not configured/i);
    vi.unstubAllEnvs();
  });

  it('prevents duplicate imports and supports dry-run reconciliation in migration', async () => {
    const setMock = vi.fn().mockResolvedValue(undefined);
    const getDocMock = vi.fn().mockResolvedValue({ exists: true });
    const getColMock = vi.fn().mockResolvedValue({ size: 2 });

    const mockDb = {
      collection: vi.fn(() => ({
        get: getColMock,
        doc: vi.fn(() => ({ get: getDocMock, set: setMock })),
      })),
    };

    vi.spyOn(adminModule, 'isFirebaseAdminConfigured').mockReturnValue(true);
    vi.spyOn(adminModule, 'getAdminDb').mockReturnValue(mockDb as unknown as ReturnType<typeof adminModule.getAdminDb>);

    const result = await migrateLocalLeadsToFirestore({ dryRun: true });
    expect(result.dryRun).toBe(true);
    expect(result.sourceCount).toBeGreaterThanOrEqual(1);
    expect(result.destinationCountBefore).toBe(2);
    expect(result.destinationCountAfter).toBe(2);
    expect(result.skipped).toBe(result.total);
    expect(result.imported).toBe(0);
    expect(setMock).not.toHaveBeenCalled();
  });
});

describe('Admin /api/leads Authorization & Pagination', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('returns 403 for non-admin users and 200 with pagination for admin users', async () => {
    vi.spyOn(sessionModule, 'getServerSession').mockResolvedValue({
      uid: 'u1',
      email: 'user@example.com',
      displayName: 'User',
      authMode: 'demo',
      exp: Math.floor(Date.now() / 1000) + 300,
    });
    vi.spyOn(sessionModule, 'isAdminSession').mockReturnValue(false);

    const forbiddenRes = await getLeadsApi(new Request('http://localhost/api/leads'));
    expect(forbiddenRes.status).toBe(403);

    vi.spyOn(sessionModule, 'isAdminSession').mockReturnValue(true);
    vi.spyOn(adminModule, 'isFirebaseAdminConfigured').mockReturnValue(false);
    vi.stubEnv('ALLOW_LOCAL_STORAGE', 'true');

    const okRes = await getLeadsApi(new Request('http://localhost/api/leads?page=1&pageSize=5'));
    expect(okRes.status).toBe(200);
    const body = await okRes.json();
    expect(body.success).toBe(true);
    expect(Array.isArray(body.leads)).toBe(true);
    expect(body.pagination.page).toBe(1);
    vi.unstubAllEnvs();
  });
});

describe('Puppeteer Runtime Selection', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('selects local puppeteer mode when not in serverless environment', async () => {
    vi.stubEnv('VERCEL', '');
    vi.stubEnv('AWS_LAMBDA_FUNCTION_NAME', '');
    vi.stubEnv('PUPPETEER_EXECUTABLE_PATH', '');

    expect(isServerlessEnvironment()).toBe(false);
    const cfg = await resolvePuppeteerConfig();
    expect(cfg.mode).toBe('local');
  });

  it('selects serverless mode when VERCEL=1 and PUPPETEER_EXECUTABLE_PATH is set', async () => {
    vi.stubEnv('VERCEL', '1');
    vi.stubEnv('PUPPETEER_EXECUTABLE_PATH', '/usr/bin/chromium');

    expect(isServerlessEnvironment()).toBe(true);
    const cfg = await resolvePuppeteerConfig();
    expect(cfg.mode).toBe('serverless');
    expect(cfg.executablePath).toBe('/usr/bin/chromium');
  });

  it('throws explicit PDF generation failure when serverless Chromium binary does not exist', async () => {
    vi.stubEnv('VERCEL', '1');
    vi.stubEnv('PUPPETEER_EXECUTABLE_PATH', '/nonexistent/path/to/chromium');

    await expect(generatePdfBuffer('<html><body>Test</body></html>')).rejects.toThrow(
      /PDF generation failed \(serverless mode/
    );
  });
});

describe('Firestore Optional Field Normalization & Gemini Metadata', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('omits undefined optional fields such as driveFileId before Firestore write', async () => {
    const normalized = normalizeLeadRecord({
      ...sampleLead,
      driveFileId: undefined,
      pdfUrl: undefined,
      error: undefined,
    });
    expect('driveFileId' in normalized).toBe(false);
    expect('pdfUrl' in normalized).toBe(false);
    expect('error' in normalized).toBe(false);

    const normalizedUpdates = normalizeLeadUpdates({
      reportStatus: 'completed',
      emailStatus: 'skipped',
      pdfArchiveStatus: 'skipped',
      driveFileId: undefined,
    });
    expect('driveFileId' in normalizedUpdates).toBe(false);
    expect(normalizedUpdates.emailStatus).toBe('skipped');
    expect(normalizedUpdates.pdfArchiveStatus).toBe('skipped');

    const setMock = vi.fn().mockResolvedValue(undefined);
    const mockDb = {
      collection: vi.fn(() => ({
        doc: vi.fn(() => ({ set: setMock })),
      })),
    };
    vi.spyOn(adminModule, 'isFirebaseAdminConfigured').mockReturnValue(true);
    vi.spyOn(adminModule, 'getAdminDb').mockReturnValue(
      mockDb as unknown as ReturnType<typeof adminModule.getAdminDb>
    );

    await updateLeadForStore('lead-fs-1', {
      reportStatus: 'completed',
      emailStatus: 'skipped',
      pdfArchiveStatus: 'skipped',
      driveFileId: undefined,
    });

    const writtenArg = setMock.mock.calls[0][0] as Record<string, unknown>;
    expect('driveFileId' in writtenArg).toBe(false);
  });

  it('distinguishes fallback AI analysis from live Gemini output when GEMINI_API_KEY is missing', async () => {
    vi.stubEnv('GEMINI_API_KEY', '');
    const res = await generateAIAnalysisWithMeta(
      'Acme',
      'SaaS',
      'Grow pipeline',
      'Manual work',
      {
        metaTitle: 'Acme',
        metaDescription: 'Acme desc',
        headings: { h1: ['Acme'], h2: [], h3: [] },
        services: [],
        productKeywords: [],
        ctaAnalysis: [],
        seoObservations: [],
      }
    );
    expect(res.source).toBe('fallback');
    expect(res.status).toBe('missing_credentials');
    vi.unstubAllEnvs();
  });
});
