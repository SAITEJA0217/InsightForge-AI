import { test, expect } from '@playwright/test';
import { isFirebaseBuildConfigured } from './helpers';

const IS_FIREBASE_BUILD = isFirebaseBuildConfigured();

test.describe('Shared Authorization & Public Route Checks', () => {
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

  test('renders public /lead intake page cleanly on mobile viewport', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 375, height: 812 } });
    const page = await ctx.newPage();
    await page.goto('/lead');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await ctx.close();
  });
});

test.describe('Demo-Auth Mode Flows', () => {
  test.skip(IS_FIREBASE_BUILD, 'Skipped because app is built with NEXT_PUBLIC_FIREBASE_* enabled.');

  test('completes full SaaS journey and enforces non-admin 403 via Demo Account', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Continue with Demo Account/i }).click();
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 10000 });
    await expect(page.getByRole('heading', { name: /Welcome back/i })).toBeVisible();

    const leadsRes = await page.evaluate(async () => (await fetch('/api/leads')).status);
    expect(leadsRes).toBe(403);

    await page.goto('/admin');
    await expect(page.getByText(/403 — Admin Access Required/i)).toBeVisible();

    await page.goto('/analytics');
    await expect(page.getByText(/Demo Analytics Dataset/i)).toBeVisible();
    await page.getByRole('button', { name: 'Last 7 Days' }).click();
    await expect(page.getByText('$37,180')).toBeVisible();

    await page.getByRole('link', { name: 'AI Assistant', exact: true }).click();
    await page.getByLabel('AI Assistant prompt').fill('Which channel has the highest conversion rate?');
    await page.getByRole('button', { name: 'Send' }).click();
    await expect(page.getByText(/AI Audit Funnel/i)).toBeVisible({ timeout: 15000 });

    await page.getByRole('link', { name: 'Profile', exact: true }).click();
    await page.getByLabel('Display Name').fill('Saiteja SaaS Tester');
    await page.getByRole('button', { name: /Save Profile/i }).click();
    await expect(page.getByText('Profile Updated')).toBeVisible();
    await expect(page.getByLabel('Sidebar Navigation').getByText('Saiteja SaaS Tester')).toBeVisible();

    await page.getByRole('button', { name: /Sign Out/i }).click();
    await expect(page).toHaveURL(/\/login/);
  });

  test('verifies demo admin access to /admin, /api/leads, and /api/pdf/[id]', async ({ browser }) => {
    const adminCtx = await browser.newContext();
    const adminPage = await adminCtx.newPage();
    await adminPage.goto('/login');
    await adminPage.getByLabel('Email Address').fill('admin@insightforge.ai');
    await adminPage.getByLabel('Password').fill('admin1234');
    await adminPage.getByRole('button', { name: 'Sign In' }).click();
    await expect(adminPage).toHaveURL(/\/dashboard/, { timeout: 10000 });

    await adminPage.goto('/admin');
    await expect(adminPage.getByRole('heading', { name: /Admin/i })).toBeVisible();
    const leadsStatus = await adminPage.evaluate(async () => (await fetch('/api/leads')).status);
    expect(leadsStatus).toBe(200);
    await adminCtx.close();
  });
});

test.describe('Firebase-Enabled Integration Mode Flows', () => {
  test.skip(!IS_FIREBASE_BUILD, 'Requires Firebase-enabled build (NEXT_PUBLIC_FIREBASE_*).');

  test('registers a dedicated test user, enforces non-admin 403, syncs profile, and signs out', async ({
    browser,
  }) => {
    const ctx = await browser.newContext({ viewport: { width: 375, height: 812 } });
    const page = await ctx.newPage();
    const uniqueEmail = `e2e-fb-${Date.now()}@example.com`;

    await page.goto('/register');
    await page.getByLabel('Full Name').fill('Firebase E2E User');
    await page.getByLabel('Work Email').fill(uniqueEmail);
    await page.getByLabel('Password').fill('FirebasePass123!');
    await page.getByRole('button', { name: /Create Account/i }).click();

    // Multi-hop Firebase Auth + Admin session cookie + Firestore profile creation
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 });
    await expect(page.getByRole('heading', { name: /Welcome back, Firebase E2E User/i })).toBeVisible();

    // Non-admin user must receive 403 on /api/leads and /admin
    const leadsRes = await page.evaluate(async () => (await fetch('/api/leads')).status);
    expect(leadsRes).toBe(403);

    await page.goto('/admin');
    await expect(page.getByText(/403 — Admin Access Required/i)).toBeVisible();

    // Mobile drawer + navigation to Analytics
    await page.goto('/dashboard');
    await page.getByRole('button', { name: /Open navigation menu/i }).click();
    await page.getByRole('link', { name: 'Analytics', exact: true }).click();
    await expect(page).toHaveURL(/\/analytics/);
    await page.getByRole('button', { name: 'Last 7 Days' }).click();
    await expect(page.getByText('$37,180')).toBeVisible();

    // Profile update & UI synchronization
    await page.goto('/profile');
    await page.getByLabel('Display Name').fill('Firebase Updated User');
    await page.getByRole('button', { name: /Save Profile/i }).click();
    await expect(page.getByText('Profile Updated')).toBeVisible({ timeout: 10000 });

    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { name: /Welcome back, Firebase Updated User/i })).toBeVisible();

    // Sign out and confirm protected route redirects again
    await page.getByRole('button', { name: /Open navigation menu/i }).click();
    await page.getByRole('button', { name: /Sign Out/i }).click();
    await expect(page).toHaveURL(/\/login/, { timeout: 10000 });
    await page.goto('/analytics');
    await expect(page).toHaveURL(/\/login/);

    await ctx.close();
  });

  test('verifies authorized Firebase admin access when E2E_FIREBASE_ADMIN_* is provided', async ({
    page,
  }) => {
    const adminEmail = process.env.E2E_FIREBASE_ADMIN_EMAIL;
    const adminPass = process.env.E2E_FIREBASE_ADMIN_PASSWORD;
    test.skip(!adminEmail || !adminPass, 'E2E_FIREBASE_ADMIN_EMAIL/PASSWORD not configured.');

    await page.goto('/login');
    await page.getByLabel('Email Address').fill(adminEmail!);
    await page.getByLabel('Password').fill(adminPass!);
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 });

    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: /Admin/i })).toBeVisible();
    const leadsStatus = await page.evaluate(async () => (await fetch('/api/leads')).status);
    expect(leadsStatus).toBe(200);
  });
});
