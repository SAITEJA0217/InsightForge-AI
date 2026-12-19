import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { ToastProvider } from '@/components/ToastContext';
import { AuthProvider } from '@/components/auth/AuthContext';
import LoginPage from '@/app/login/page';
import ReportsListClient from '@/components/saas/ReportsListClient';
import DashboardShell from '@/components/saas/DashboardShell';
import Navbar from '@/components/Navbar';

describe('SaaS UI Components', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders LoginPage with email, password, and demo account button', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ authenticated: false, user: null }),
    }) as unknown as typeof fetch;

    render(
      <ToastProvider>
        <AuthProvider>
          <LoginPage />
        </AuthProvider>
      </ToastProvider>
    );

    expect(screen.getByRole('heading', { name: /Sign in to InsightForge AI/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/Email Address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Continue with Demo Account/i })).toBeInTheDocument();
  });

  it('renders ReportsListClient with fetched reports and search controls', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        reports: [
          {
            id: 'rep-1',
            fullName: 'Alex Mercer',
            email: 'alex@acme.com',
            companyName: 'Acme AI Solutions',
            websiteUrl: 'https://vercel.com',
            industry: 'Artificial Intelligence',
            businessGoals: 'Scale outbound',
            painPoints: 'Manual research',
            timestamp: '2026-05-17T06:59:53.304Z',
            reportStatus: 'completed',
            emailStatus: 'sent',
            pdfArchiveStatus: 'archived',
            pdfUrl: '/api/pdf/rep-1',
            aiAnalysis: {
              auditScores: { overall: 91, seo: 88, ux: 90, aiReadiness: 95, messaging: 89 },
            },
          },
        ],
        pagination: { page: 1, pageSize: 6, total: 1, totalPages: 1 },
      }),
    }) as unknown as typeof fetch;

    render(<ReportsListClient />);

    await waitFor(() => {
      expect(screen.getByText('Acme AI Solutions')).toBeInTheDocument();
    });
    expect(screen.getByText(/AI Score: 91%/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Search reports/i)).toBeInTheDocument();
  });

  it('prefers Firestore profile displayName over stale initialUser displayName in DashboardShell', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        authenticated: true,
        user: {
          uid: 'u-1',
          email: 'ksrsaiteja@gmail.com',
          displayName: 'SAITEJA REDDY KARKA',
          authMode: 'demo',
        },
        profile: {
          uid: 'u-1',
          email: 'ksrsaiteja@gmail.com',
          displayName: 'SAITEJA REDDY KARKA',
          role: 'Member',
          createdAt: '2026-12-18T00:00:00.000Z',
          updatedAt: '2026-12-18T00:00:00.000Z',
        },
      }),
    }) as unknown as typeof fetch;

    render(
      <ToastProvider>
        <AuthProvider>
          <DashboardShell
            initialUser={{
              uid: 'u-1',
              email: 'ksrsaiteja@gmail.com',
              displayName: 'ksrsaiteja',
              authMode: 'demo',
            }}
          >
            <div>Workspace Content</div>
          </DashboardShell>
        </AuthProvider>
      </ToastProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('SAITEJA REDDY KARKA')).toBeInTheDocument();
    });
    expect(screen.queryByText('ksrsaiteja')).not.toBeInTheDocument();
  });

  it('shows authenticated user name and Sign Out instead of Sign In in Navbar', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        authenticated: true,
        user: {
          uid: 'u-1',
          email: 'ksrsaiteja@gmail.com',
          displayName: 'SAITEJA REDDY KARKA',
          authMode: 'demo',
        },
        profile: {
          uid: 'u-1',
          email: 'ksrsaiteja@gmail.com',
          displayName: 'SAITEJA REDDY KARKA',
          role: 'Member',
          createdAt: '2026-12-18T00:00:00.000Z',
          updatedAt: '2026-12-18T00:00:00.000Z',
        },
      }),
    }) as unknown as typeof fetch;

    render(
      <ToastProvider>
        <AuthProvider>
          <Navbar />
        </AuthProvider>
      </ToastProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('SAITEJA REDDY KARKA')).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /Sign Out/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Sign In' })).not.toBeInTheDocument();
  });
});
