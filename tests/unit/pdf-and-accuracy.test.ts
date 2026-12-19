import { describe, it, expect, vi } from 'vitest';
import { normalizeContactName, hasScrapedWebsiteEvidence } from '@/lib/utils/lead-normalize';
import { generateAIAnalysisWithMeta } from '@/lib/gemini';
import { getPdfHtmlTemplate } from '@/templates/pdfTemplate';
import { ScrapedData } from '@/types';

const emptyScraped: ScrapedData = {
  metaTitle: '',
  metaDescription: '',
  headings: { h1: [], h2: [], h3: [] },
  services: [],
  productKeywords: [],
  ctaAnalysis: [],
  seoObservations: [],
};

describe('Contact Name Normalization & Evidence Detection', () => {
  it('removes consecutive duplicate surname tokens case-insensitively', () => {
    expect(normalizeContactName('SAITEJA REDDY Reddy')).toBe('SAITEJA REDDY');
    expect(normalizeContactName('  Jane   Doe  doe ')).toBe('Jane Doe');
    expect(normalizeContactName('Alex Mercer')).toBe('Alex Mercer');
  });

  it('detects missing vs present scraped website evidence', () => {
    expect(hasScrapedWebsiteEvidence(emptyScraped)).toBe(false);
    expect(
      hasScrapedWebsiteEvidence({
        ...emptyScraped,
        metaTitle: 'Example Site',
      })
    ).toBe(true);
  });
});

describe('Fallback Data Accuracy, Explainable Scores & PDF Layout', () => {
  it('handles missing objectives/pain points and missing website evidence without fabricating claims', async () => {
    vi.stubEnv('GEMINI_API_KEY', '');
    const res = await generateAIAnalysisWithMeta(
      'Test Co',
      'Other Technology',
      '',
      '',
      emptyScraped
    );

    expect(res.source).toBe('fallback');
    expect(res.status).toBe('missing_credentials');
    expect(res.analysis.personalizedInsights).toContain('No business objectives were submitted');
    expect(res.analysis.personalizedInsights).toContain('No pain points were submitted');
    expect(res.analysis.scoreExplanations?.criteria).toBeTruthy();
    expect(res.analysis.scoreExplanations?.ux).toContain('Not fully assessed');

    const htmlFallback = getPdfHtmlTemplate(
      {
        fullName: 'SAITEJA REDDY Reddy',
        email: 'test@example.com',
        companyName: 'Test Co',
        websiteUrl: 'https://example.com',
        industry: 'Other Technology',
        businessGoals: '',
        painPoints: '',
      },
      emptyScraped,
      res.analysis,
      'fallback'
    );

    expect(htmlFallback).toContain('SAITEJA REDDY');
    expect(htmlFallback).not.toContain('SAITEJA REDDY Reddy');
    expect(htmlFallback).toContain('Not submitted by user');
    expect(htmlFallback).toContain('Website evidence unavailable');
    expect(htmlFallback).toContain('Local Fallback Generator (Non-Gemini)');
    expect(htmlFallback).not.toContain('Gemini 2.5 Flash (Verified AI Output)');

    vi.unstubAllEnvs();
  });

  it('uses @page margins, break-inside: avoid, and accurate Gemini label when source is gemini', async () => {
    vi.stubEnv('GEMINI_API_KEY', '');
    const res = await generateAIAnalysisWithMeta(
      'Acme',
      'SaaS',
      'Grow pipeline',
      'Manual triage',
      {
        ...emptyScraped,
        metaTitle: 'Acme SaaS',
        headings: { h1: ['Acme Platform'], h2: [], h3: [] },
        ctaAnalysis: ['Get Demo'],
      }
    );

    const htmlGemini = getPdfHtmlTemplate(
      {
        fullName: 'Alex Mercer',
        email: 'alex@acme.com',
        companyName: 'Acme',
        websiteUrl: 'https://acme.com',
        industry: 'SaaS',
        businessGoals: 'Grow pipeline',
        painPoints: 'Manual triage',
      },
      {
        ...emptyScraped,
        metaTitle: 'Acme SaaS',
        headings: { h1: ['Acme Platform'], h2: [], h3: [] },
        ctaAnalysis: ['Get Demo'],
      },
      res.analysis,
      'gemini'
    );

    expect(htmlGemini).toContain('Gemini 2.5 Flash (Verified AI Output)');
    expect(htmlGemini).toContain('@page');
    expect(htmlGemini).toContain('break-inside: avoid');
    expect(htmlGemini).not.toContain('class="page-footer"');
    vi.unstubAllEnvs();
  });
});
