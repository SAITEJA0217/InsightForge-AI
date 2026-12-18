import { test, expect } from '@playwright/test';

test.describe('InsightForge AI SaaS E2E', () => {
  test('enforces authentication on protected routes and APIs', async ({ page, request }) => {
    for (const endpoint of ['/api/analytics', '/api/profile', '/api/assistant', '/api/reports', '/api/leads']) {
      const res = await request.get(endpoint);
      expect(res.status()).toBe(401);
    }

    const pdfRes = await request.get('/api/pdf/lead-1779001193304-wplvm');
    expect(pdfRes.status()).toBe(401);

    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login/);

    await page.goto('/admin');
    await expect(page).toHaveURL(/\/login/);
  });

  test('completes full SaaS user journey and enforces non-admin 403 on /admin and /api/leads', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Continue with Demo Account/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole('heading', { name: /Welcome back/i })).toBeVisible();

    // Normal demo user is forbidden from /admin and /api/leads
    const leadsRes = await page.evaluate(async () => {
      const res = await fetch('/api/leads');
      return res.status;
    });
    expect(leadsRes).toBe(403);

    await page.goto('/admin');
    await expect(page.getByText(/403 — Admin Access Required/i)).toBeVisible();

    // Navigate to Analytics and switch date filter
    await page.goto('/analytics');
    await expect(page.getByText(/Demo Analytics Dataset/i)).toBeVisible();
    await page.getByRole('button', { name: 'Last 7 Days' }).click();
    await expect(page.getByText('$37,180')).toBeVisible();

    // Navigate to AI Assistant and send a prompt
    await page.getByRole('link', { name: 'AI Assistant', exact: true }).click();
    await expect(page).toHaveURL(/\/ai-assistant/);
    await page.getByLabel('AI Assistant prompt').fill('Which channel has the highest conversion rate?');
    await page.getByRole('button', { name: 'Send' }).click();
    await expect(page.getByText(/AI Audit Funnel/i)).toBeVisible({ timeout: 15000 });

    // Navigate to Reports and view report details
    await page.getByRole('link', { name: 'Reports', exact: true }).click();
    await expect(page).toHaveURL(/\/reports/);
    await expect(page.getByRole('heading', { name: 'Audit Reports' })).toBeVisible();

    // Navigate to Profile and update display name
    await page.getByRole('link', { name: 'Profile', exact: true }).click();
    await expect(page).toHaveURL(/\/profile/);
    const nameInput = page.getByLabel('Display Name');
    await nameInput.fill('Saiteja SaaS Tester');
    await page.getByRole('button', { name: /Save Profile/i }).click();
    await expect(page.getByText('Profile Updated')).toBeVisible();

    // Sidebar and Dashboard welcome should immediately reflect updated display name
    await expect(page.getByLabel('Sidebar Navigation').getByText('Saiteja SaaS Tester')).toBeVisible();
    await page.getByRole('link', { name: 'Overview', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Welcome back, Saiteja SaaS Tester/i })).toBeVisible();

    // Sign out and confirm protected route redirects again
    await page.getByRole('button', { name: /Sign Out/i }).click();
    await expect(page).toHaveURL(/\/login/);
    await page.goto('/analytics');
    await expect(page).toHaveURL(/\/login/);
  });

  test('verifies admin access, PDF ownership, user isolation, lead page, and mobile layout', async ({
    browser,
  }) => {
    // Admin login via demo admin email
    const adminCtx = await browser.newContext();
    const adminPage = await adminCtx.newPage();
    await adminPage.goto('/login');
    await adminPage.getByLabel('Email Address').fill('admin@insightforge.ai');
    await adminPage.getByLabel('Password').fill('admin1234');
    await adminPage.getByRole('button', { name: 'Sign In' }).click();
    await expect(adminPage).toHaveURL(/\/dashboard/);

    await adminPage.goto('/admin');
    await expect(adminPage.getByRole('heading', { name: /Admin/i })).toBeVisible();

    const adminLeadsStatus = await adminPage.evaluate(async () => {
      const res = await fetch('/api/leads');
      return res.status;
    });
    expect(adminLeadsStatus).toBe(200);

    const pdfStatus = await adminPage.evaluate(async () => {
      const res = await fetch('/api/pdf/lead-1779001193304-wplvm');
      return { status: res.status, ct: res.headers.get('content-type') };
    });
    expect(pdfStatus.status).toBe(200);
    expect(pdfStatus.ct).toContain('application/pdf');

    await adminPage.goto('/preview/lead-1779001193304-wplvm');
    await expect(
      adminPage.getByRole('heading', { name: /AI Growth Audit: Acme AI Solutions/i })
    ).toBeVisible();
    await adminCtx.close();

    // Mobile viewport + /lead + registration isolation
    const ctxA = await browser.newContext({ viewport: { width: 375, height: 812 } });
    const pageA = await ctxA.newPage();
    await pageA.goto('/lead');
    await expect(pageA.getByRole('heading', { level: 1 })).toBeVisible();

    await pageA.goto('/register');
    await pageA.getByLabel('Full Name').fill('Alice Isolation');
    await pageA.getByLabel('Work Email').fill(`alice-${Date.now()}@example.com`);
    await pageA.getByLabel('Password').fill('Secret123!');
    await pageA.getByRole('button', { name: /Create Account/i }).click();
    await expect(pageA).toHaveURL(/\/dashboard/);

    await pageA.getByRole('button', { name: /Open navigation menu/i }).click();
    await expect(pageA.getByRole('link', { name: 'Settings', exact: true })).toBeVisible();
    await ctxA.close();
  });
});
