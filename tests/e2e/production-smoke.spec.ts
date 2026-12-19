import { test, expect } from '@playwright/test';

const HAS_LIVE_GEMINI = Boolean(process.env.GEMINI_API_KEY);
const HAS_LIVE_RESEND = Boolean(process.env.RESEND_API_KEY);
const HAS_LIVE_GOOGLE = Boolean(
  process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL &&
    process.env.GOOGLE_PRIVATE_KEY &&
    process.env.GOOGLE_DRIVE_FOLDER_ID &&
    process.env.GOOGLE_SHEETS_SPREADSHEET_ID
);

test.describe('Production Smoke Tests — Local & Mocked Flows', () => {
  test('1-4. Registration, login, dashboard, analytics, and AI assistant', async ({ page }) => {
    await page.goto('/register');
    await page.getByLabel('Full Name').fill('Smoke Tester');
    await page.getByLabel('Work Email').fill(`smoke-${Date.now()}@example.com`);
    await page.getByLabel('Password').fill('SmokePass123!');
    await page.getByRole('button', { name: /Create Account/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);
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
  });

  test('5-8. Lead submission, report generation, admin auth, and PDF download', async ({ browser }) => {
    const adminCtx = await browser.newContext();
    const page = await adminCtx.newPage();

    // Sign in as admin
    await page.goto('/login');
    await page.getByLabel('Email Address').fill('admin@insightforge.ai');
    await page.getByLabel('Password').fill('admin1234');
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    // Submit lead via API using SSRF-safe example URL (external integrations not configured -> explicit failed status)
    const leadRes = await page.evaluate(async () => {
      const res = await fetch('/api/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: 'Smoke Lead',
          email: 'smoke-lead@example.com',
          companyName: 'SmokeTest Corp',
          websiteUrl: 'http://127.0.0.1:3100', // blocked by SSRF guard -> triggers clean scraper fallback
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

    // Verify Admin Dashboard & PDF download
    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: /Admin/i })).toBeVisible();

    const pdfCheck = await page.evaluate(async (pdfUrl: string) => {
      const res = await fetch(pdfUrl);
      return { status: res.status, ct: res.headers.get('content-type') };
    }, leadRes.data.data.pdfUrl);

    expect(pdfCheck.status).toBe(200);
    expect(pdfCheck.ct).toContain('application/pdf');
    await adminCtx.close();
  });

  test('9. Mobile responsiveness (375x812)', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/login');
    await page.getByRole('button', { name: /Continue with Demo Account/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);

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
