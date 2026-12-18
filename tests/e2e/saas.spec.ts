import { test, expect } from '@playwright/test';

test.describe('InsightForge AI SaaS E2E', () => {
  test('enforces authentication on protected routes and APIs', async ({ page, request }) => {
    const apiRes = await request.get('/api/analytics');
    expect(apiRes.status()).toBe(401);

    const profileRes = await request.get('/api/profile');
    expect(profileRes.status()).toBe(401);

    const assistantRes = await request.get('/api/assistant');
    expect(assistantRes.status()).toBe(401);

    const reportsRes = await request.get('/api/reports');
    expect(reportsRes.status()).toBe(401);

    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login/);
  });

  test('completes full SaaS user journey from demo login through analytics, AI assistant, reports, and profile', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Continue with Demo Account/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole('heading', { name: /Welcome back/i })).toBeVisible();

    // Navigate to Analytics and switch date filter
    await page.getByRole('link', { name: 'Analytics', exact: true }).click();
    await expect(page).toHaveURL(/\/analytics/);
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

    // Sign out and confirm protected route redirects again
    await page.getByRole('button', { name: /Sign Out/i }).click();
    await expect(page).toHaveURL(/\/login/);
    await page.goto('/analytics');
    await expect(page).toHaveURL(/\/login/);
  });

  test('verifies registration, user isolation, existing lead/admin/PDF routes, and responsive mobile layout', async ({
    browser,
    request,
  }) => {
    // Existing PDF route returns valid PDF
    const pdfRes = await request.get('/api/pdf/lead-1779001193304-wplvm');
    expect(pdfRes.status()).toBe(200);
    expect(pdfRes.headers()['content-type']).toContain('application/pdf');

    // Existing /lead and /admin pages render
    const ctxA = await browser.newContext({ viewport: { width: 375, height: 812 } });
    const pageA = await ctxA.newPage();
    await pageA.goto('/lead');
    await expect(pageA.getByRole('heading', { level: 1 })).toBeVisible();
    await pageA.goto('/admin');
    await expect(pageA.getByRole('heading', { name: /Admin/i })).toBeVisible();

    // Register User A and verify mobile drawer
    await pageA.goto('/register');
    await pageA.getByLabel('Full Name').fill('Alice Isolation');
    await pageA.getByLabel('Work Email').fill(`alice-${Date.now()}@example.com`);
    await pageA.getByLabel('Password').fill('Secret123!');
    await pageA.getByRole('button', { name: /Create Account/i }).click();
    await expect(pageA).toHaveURL(/\/dashboard/);

    await pageA.getByRole('button', { name: /Open navigation menu/i }).click();
    await expect(pageA.getByRole('link', { name: 'Settings', exact: true })).toBeVisible();
    await ctxA.close();

    // Register User B in a separate context and verify User B does not see User A's profile
    const ctxB = await browser.newContext();
    const pageB = await ctxB.newPage();
    await pageB.goto('/register');
    await pageB.getByLabel('Full Name').fill('Bob Isolation');
    await pageB.getByLabel('Work Email').fill(`bob-${Date.now()}@example.com`);
    await pageB.getByLabel('Password').fill('Secret123!');
    await pageB.getByRole('button', { name: /Create Account/i }).click();
    await expect(pageB).toHaveURL(/\/dashboard/);

    const profileB = await pageB.evaluate(async () => {
      const res = await fetch('/api/profile');
      return res.json();
    });
    expect(profileB.profile.displayName).toBe('Bob Isolation');
    await ctxB.close();
  });
});
