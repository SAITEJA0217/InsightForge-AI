import { describe, it, expect, vi } from 'vitest';
import crypto from 'crypto';
import { verifySignedSessionToken, isAdminSession } from '@/lib/auth/session';
import { saveLeadForStore, getLeadsForUser, getLeadByIdForUser } from '@/lib/db/leads';
import { upsertUserProfile, getUserProfile } from '@/lib/db/users';
import { sendAuditEmail } from '@/lib/resend';
import { uploadPdfToDrive } from '@/lib/drive';
import { appendLeadToSheet } from '@/lib/sheets';
import { classifyIntegrationError } from '@/lib/integrations/status';
import { GET as getPdfRoute } from '@/app/api/pdf/[id]/route';
import { GET as getLeadsRoute } from '@/app/api/leads/route';
import { Lead } from '@/types';

describe('Session Expiration, Admin Authorization & User Isolation', () => {
  it('rejects expired session tokens', () => {
    const expiredPayload = {
      uid: 'user-exp',
      email: 'exp@example.com',
      displayName: 'Expired',
      authMode: 'demo',
      exp: Math.floor(Date.now() / 1000) - 60,
    };
    const secret = 'insightforge-dev-session-secret-change-in-prod';
    const encoded = Buffer.from(JSON.stringify(expiredPayload)).toString('base64url');
    const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
    expect(verifySignedSessionToken(`${encoded}.${sig}`)).toBeNull();
  });

  it('enforces admin role checks via isAdminSession', () => {
    expect(isAdminSession(null)).toBe(false);
    expect(
      isAdminSession({
        uid: 'u1',
        email: 'member@example.com',
        displayName: 'Member',
        authMode: 'demo',
        exp: Math.floor(Date.now() / 1000) + 300,
      })
    ).toBe(false);

    expect(
      isAdminSession({
        uid: 'u2',
        email: 'admin@insightforge.ai',
        displayName: 'Admin',
        authMode: 'demo',
        exp: Math.floor(Date.now() / 1000) + 300,
      })
    ).toBe(true);
  });

  it('returns 401 on /api/leads when unauthenticated', async () => {
    vi.mock('next/headers', () => ({
      cookies: async () => ({
        get: () => undefined,
      }),
    }));

    const res = await getLeadsRoute(new Request('http://localhost/api/leads'));
    expect(res.status).toBe(401);
  });

  it('isolates leads and profiles by userId', async () => {
    const uidA = `test-user-a-${Date.now()}`;
    const uidB = `test-user-b-${Date.now()}`;

    await upsertUserProfile(uidA, { email: 'a@test.com', displayName: 'User A' });
    await upsertUserProfile(uidB, { email: 'b@test.com', displayName: 'User B' });

    const profileA = await getUserProfile(uidA);
    const profileB = await getUserProfile(uidB);
    expect(profileA?.displayName).toBe('User A');
    expect(profileB?.displayName).toBe('User B');

    const leadA: Lead = {
      id: `lead-iso-${Date.now()}`,
      userId: uidA,
      fullName: 'Alice',
      email: 'alice@a.com',
      companyName: 'Alpha Corp',
      websiteUrl: 'https://example.com',
      industry: 'SaaS',
      businessGoals: 'Grow revenue by 25%',
      painPoints: 'Slow manual qualification',
      timestamp: new Date().toISOString(),
      reportStatus: 'completed',
      emailStatus: 'failed',
      pdfArchiveStatus: 'failed',
    };

    await saveLeadForStore(leadA);

    const leadsForA = await getLeadsForUser(uidA, false);
    const leadsForB = await getLeadsForUser(uidB, false);
    expect(leadsForA.some((l) => l.id === leadA.id)).toBe(true);
    expect(leadsForB.some((l) => l.id === leadA.id)).toBe(false);

    expect(await getLeadByIdForUser(leadA.id, uidA, false)).not.toBeNull();
    expect(await getLeadByIdForUser(leadA.id, uidB, false)).toBeNull();
  });
});

describe('External Integrations Failure Handling & Classification', () => {
  it('returns success: false and missing_credentials when Resend, Drive, or Sheets credentials are missing', async () => {
    const prevResend = process.env.RESEND_API_KEY;
    const prevEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
    delete process.env.RESEND_API_KEY;
    delete process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;

    const emailRes = await sendAuditEmail('a@b.com', 'Alex', 'Acme', '<p>hi</p>', Buffer.from('pdf'));
    expect(emailRes.success).toBe(false);
    expect(emailRes.status).toBe('missing_credentials');

    const driveRes = await uploadPdfToDrive('test.pdf', Buffer.from('pdf'));
    expect(driveRes.success).toBe(false);
    expect(driveRes.status).toBe('missing_credentials');

    const sheetRes = await appendLeadToSheet({
      id: '1',
      fullName: 'Alex',
      email: 'a@b.com',
      companyName: 'Acme',
      websiteUrl: 'https://example.com',
      industry: 'AI',
      businessGoals: 'Grow fast',
      painPoints: 'Manual work',
      timestamp: new Date().toISOString(),
      reportStatus: 'completed',
      emailStatus: 'failed',
      pdfArchiveStatus: 'failed',
    });
    expect(sheetRes.success).toBe(false);
    expect(sheetRes.status).toBe('missing_credentials');

    if (prevResend) process.env.RESEND_API_KEY = prevResend;
    if (prevEmail) process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL = prevEmail;
  });

  it('classifies auth_failure vs network_api_failure', () => {
    expect(classifyIntegrationError(new Error('401 Unauthorized: Invalid API key'))).toBe('auth_failure');
    expect(classifyIntegrationError(new Error('ECONNREFUSED network timeout'))).toBe('network_api_failure');
  });
});

describe('PDF Route Auth & Path Traversal Guard', () => {
  it('returns 401 when unauthenticated on /api/pdf/[id]', async () => {
    const res = await getPdfRoute(new Request('http://localhost/api/pdf/lead-1'), {
      params: Promise.resolve({ id: 'lead-1' }),
    });
    expect(res.status).toBe(401);
  });
});

describe('Firebase Admin CJS/ESM & Auth Route Regression', () => {
  it('loads jwks-rsa and firebase-admin via CommonJS require without ERR_REQUIRE_ESM', async () => {
    const { createRequire } = await import('module');
    const req = createRequire(import.meta.url);
    const jwks = req('jwks-rsa');
    const fbAdminAuth = req('firebase-admin/auth');
    expect(jwks).toBeDefined();
    expect(typeof fbAdminAuth.getAuth).toBe('function');
  });
});
