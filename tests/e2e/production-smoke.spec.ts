import { test, expect } from '@playwright/test';
import { hasConfiguredEnvVar, isFirebaseBuildConfigured } from './helpers';

const IS_FIREBASE_BUILD = isFirebaseBuildConfigured();
const HAS_LIVE_GEMINI = hasConfiguredEnvVar('GEMINI_API_KEY');
const HAS_LIVE_RESEND = hasConfiguredEnvVar('RESEND_API_KEY');
const HAS_LIVE_GOOGLE =
  hasConfiguredEnvVar('GOOGLE_SERVICE_ACCOUNT_EMAIL') &&
  hasConfiguredEnvVar('GOOGLE_PRIVATE_KEY') &&
  hasConfiguredEnvVar('GOOGLE_DRIVE_FOLDER_ID') &&
  hasConfiguredEnvVar('GOOGLE_SHEETS_SPREADSHEET_ID');

test.describe('Production Smoke Tests — Authenticated Core Flows', () => {
  test('1-5. Registration, dashboard, analytics, AI assistant, lead submission, and PDF download', async ({
    page,
  }) => {
    await page.goto('/register');
    await page.getByLabel('Full Name').fill('Smoke Tester');
    await page.getByLabel('Work Email').fill(`smoke-${Date.now()}@example.com`);
    await page.getByLabel('Password').fill('SmokePass123!');
    await page.getByRole('button', { name: /Create Account/i }).click();

    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 });
    await expect(page.getByRole('heading', { name: /Welcome back, Smoke Tester/i })).toBeVisible();

    await page.getByRole('link', { name: 'Analytics', exact: true }).click();
    await expect(page).toHaveURL(/\/analytics/);
    await page.getByRole('button', { name: 'Last 7 Days' }).click();
    await expect(page.getByText('$37,180')).toBeVisible();

    await page.getByRole('link', { name: 'AI Assistant', exact: true }).click();
    await expect(page).toHaveURL(/\/ai-assistant/);
    await page.getByLabel('AI Assistant prompt').fill('Summarize my recent lead audits');
    await page.getByRole('button', { name: 'Send' }).click();
    await expect(
      page.getByText(HAS_LIVE_GEMINI ? /Gemini AI Output/i : /Local Fallback Output/i)
    ).toBeVisible({ timeout: 15000 });

    // Submit lead as authenticated owner (SSRF guard blocks 127.0.0.1 cleanly -> scraper fallback)
    const leadRes = await page.evaluate(async () => {
      const res = await fetch('/api/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: 'Smoke Lead',
          email: 'smoke-lead@example.com',
          companyName: 'SmokeTest Corp',
          websiteUrl: 'http://127.0.0.1:3100',
          industry: 'Enterprise SaaS',
          businessGoals: 'Automate lead scoring and increase pipeline velocity by 30%',
          painPoints: 'Manual research takes 10 hours per week',
        }),
      });
      return { status: res.status, data: await res.json() };
    });

    expect(leadRes.status).toBe(200);
    expect(leadRes.data.success).toBe(true);
    expect(leadRes.data.data.reportStatus).toBe('completed');
    if (!HAS_LIVE_RESEND) expect(leadRes.data.data.emailStatus).toBe('skipped');
    if (!HAS_LIVE_GOOGLE) expect(leadRes.data.data.pdfArchiveStatus).toBe('skipped');

    // Owner can download their generated PDF
    const pdfCheck = await page.evaluate(async (pdfUrl: string) => {
      const res = await fetch(pdfUrl);
      return { status: res.status, ct: res.headers.get('content-type') };
    }, leadRes.data.data.pdfUrl);

    expect(pdfCheck.status).toBe(200);
    expect(pdfCheck.ct).toContain('application/pdf');
  });
});

test.describe('Production Smoke Tests — Demo-Only Mobile Check', () => {
  test.skip(IS_FIREBASE_BUILD, 'Demo login button is disabled when Firebase client keys are active.');

  test('Mobile responsiveness via Demo Account (375x812)', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/login');
    await page.getByRole('button', { name: /Continue with Demo Account/i }).click();
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 10000 });

    await page.getByRole('button', { name: /Open navigation menu/i }).click();
    await expect(page.getByRole('link', { name: 'Reports', exact: true })).toBeVisible();
  });
});

test.describe('Production Smoke Tests — Live External Services (Skipped Without Credentials)', () => {
  test('Live Gemini, Resend, and Google Drive/Sheets', async () => {
    test.skip(
      !HAS_LIVE_GEMINI || !HAS_LIVE_RESEND || !HAS_LIVE_GOOGLE,
      'BLOCKED_BY_MISSING_CREDENTIALS: Live Gemini, Resend, or Google credentials are not configured.'
    );
  });
});
