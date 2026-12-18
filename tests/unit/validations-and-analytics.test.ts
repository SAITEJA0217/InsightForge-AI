import { describe, it, expect } from 'vitest';
import {
  leadFormSchema,
  loginSchema,
  registerSchema,
  profileUpdateSchema,
  assistantMessageSchema,
  analyticsQuerySchema,
} from '@/lib/validations';
import { buildAnalyticsSnapshot } from '@/lib/analytics/data';
import { generateAssistantResponse } from '@/lib/gemini-assistant';

describe('Zod Validations', () => {
  it('validates login and register schemas', () => {
    expect(loginSchema.safeParse({ email: 'a@b.com', password: 'password1' }).success).toBe(true);
    expect(loginSchema.safeParse({ email: 'bad', password: '123' }).success).toBe(false);

    expect(
      registerSchema.safeParse({
        displayName: 'Alex Mercer',
        email: 'alex@acme.com',
        password: 'password1',
      }).success
    ).toBe(true);
  });

  it('validates profile, assistant, analytics, and lead schemas', () => {
    expect(profileUpdateSchema.safeParse({ displayName: 'A' }).success).toBe(false);
    expect(profileUpdateSchema.safeParse({ displayName: 'Alex Mercer', role: 'Admin' }).success).toBe(true);

    expect(assistantMessageSchema.safeParse({ message: '' }).success).toBe(false);
    expect(assistantMessageSchema.safeParse({ message: 'Summarize audits' }).success).toBe(true);

    expect(analyticsQuerySchema.safeParse({ range: '7d' }).success).toBe(true);
    expect(analyticsQuerySchema.safeParse({ range: 'invalid' }).success).toBe(false);

    expect(
      leadFormSchema.safeParse({
        fullName: 'Alex Mercer',
        email: 'alex@acme.com',
        companyName: 'Acme AI',
        websiteUrl: 'ftp://acme.com',
        industry: 'AI',
        businessGoals: 'Grow revenue by 40% this quarter',
        painPoints: 'Manual lead qualification takes too long',
      }).success
    ).toBe(false);
  });
});

describe('Analytics Snapshot Builder', () => {
  it('labels demo data and filters by range, channel, and search', () => {
    const snap7d = buildAnalyticsSnapshot('7d', [], '', 'all');
    const snap90d = buildAnalyticsSnapshot('90d', [], '', 'all');
    expect(snap7d.isDemo).toBe(true);
    expect(snap7d.kpis.mrr).not.toBe(snap90d.kpis.mrr);

    const filteredChannel = buildAnalyticsSnapshot('30d', [], '', 'AI Audit Funnel');
    expect(filteredChannel.channelBreakdown).toHaveLength(1);
    expect(filteredChannel.channelBreakdown[0].channel).toBe('AI Audit Funnel');

    const filteredSearch = buildAnalyticsSnapshot('30d', [], 'Cyberdyne', 'all');
    expect(filteredSearch.recentActivity.every((a) => a.actor.includes('Cyberdyne'))).toBe(true);
  });
});

describe('Gemini Assistant Fallback Differentiation', () => {
  it('returns clearly labeled fallback source when GEMINI_API_KEY is unset', async () => {
    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;

    const snapshot = buildAnalyticsSnapshot('30d', []);
    const result = await generateAssistantResponse({
      message: 'Which channel has the highest conversion rate?',
      includeContext: true,
      context: {
        userName: 'Tester',
        leads: [],
        analytics: snapshot,
        history: [],
      },
    });

    expect(result.source).toBe('fallback');
    expect(result.content).toContain('Local Fallback Mode');

    if (prevKey) process.env.GEMINI_API_KEY = prevKey;
  });
});
