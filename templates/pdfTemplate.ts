import { AIAnalysis, LeadFormData, ScrapedData } from '../types';
import { hasScrapedWebsiteEvidence, normalizeContactName } from '../lib/utils/lead-normalize';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getPdfHtmlTemplate(
  lead: LeadFormData,
  scrapedData: ScrapedData,
  analysis: AIAnalysis,
  aiSource: 'gemini' | 'fallback' = 'fallback'
): string {
  const currentDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const normalizedContact = escapeHtml(normalizeContactName(lead.fullName) || 'Not provided');
  const companyName = escapeHtml(lead.companyName.trim() || 'Not provided');
  const industry = escapeHtml(lead.industry.trim() || 'Not specified');
  const websiteUrl = escapeHtml(lead.websiteUrl.trim() || 'Not provided');
  const email = escapeHtml(lead.email.trim() || 'Not provided');
  const goalsDisplay = lead.businessGoals?.trim()
    ? escapeHtml(lead.businessGoals.trim())
    : 'Not submitted by user';
  const painDisplay = lead.painPoints?.trim()
    ? escapeHtml(lead.painPoints.trim())
    : 'Not submitted by user';

  const hasEvidence = hasScrapedWebsiteEvidence(scrapedData);
  const engineLabel =
    aiSource === 'gemini'
      ? 'Gemini 2.5 Flash (Verified AI Output)'
      : 'Local Fallback Generator (Non-Gemini)';

  const explanations = analysis.scoreExplanations || {
    criteria:
      'Scores reflect available on-page metadata, heading hierarchy, CTA presence, and submitted workflow context.',
    overall: hasEvidence
      ? 'Composite summary across SEO, UX, AI readiness, and messaging.'
      : 'Not fully assessed (limited website evidence).',
    seo: hasEvidence
      ? 'Assessed from scraped title, meta description, H1 structure, and image alt checks.'
      : 'Not assessed (website metadata unavailable).',
    ux: scrapedData.ctaAnalysis?.length
      ? `Assessed from ${scrapedData.ctaAnalysis.length} detected CTA element(s).`
      : 'Not assessed (no CTA elements detected).',
    aiReadiness:
      'Assessed from submitted business objectives, pain points, and automation fit.',
    messaging: hasEvidence
      ? 'Assessed from primary H1 and meta description clarity.'
      : 'Not assessed (primary messaging unavailable).',
  };

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>AI Growth Audit Report - ${companyName}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Outfit:wght@600;700;800&display=swap');

    :root {
      --bg-main: #0b0f19;
      --bg-card: #131b2e;
      --bg-subtle: #0f1626;
      --text-main: #f1f5f9;
      --text-muted: #94a3b8;
      --accent: #38bdf8;
      --indigo: #818cf8;
      --border: #1e293b;
      --gradient-brand: linear-gradient(135deg, #38bdf8 0%, #818cf8 100%);
    }

    @page {
      size: A4;
      margin: 16mm 16mm 20mm 16mm;
    }

    @page :first {
      margin: 0;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    html, body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
      background-color: var(--bg-main);
      color: var(--text-main);
      line-height: 1.55;
      font-size: 13px;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    h1, h2, h3, h4 {
      font-family: 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif;
      font-weight: 700;
      letter-spacing: -0.02em;
      break-after: avoid;
      page-break-after: avoid;
    }

    .text-gradient {
      background: var(--gradient-brand);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }

    /* Cover Page */
    .cover-page {
      width: 210mm;
      height: 297mm;
      padding: 22mm 20mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      position: relative;
      overflow: hidden;
      background-color: var(--bg-main);
      page-break-after: always;
      break-after: page;
    }

    .glow-circle-1 {
      position: absolute;
      top: -90px;
      right: -90px;
      width: 360px;
      height: 360px;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(56,189,248,0.16) 0%, rgba(11,15,25,0) 70%);
      pointer-events: none;
    }

    .glow-circle-2 {
      position: absolute;
      bottom: -90px;
      left: -90px;
      width: 360px;
      height: 360px;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(129,140,248,0.16) 0%, rgba(11,15,25,0) 70%);
      pointer-events: none;
    }

    .header-brand {
      display: flex;
      align-items: center;
      gap: 10px;
      position: relative;
      z-index: 2;
    }

    .brand-logo {
      width: 34px;
      height: 34px;
      background: var(--gradient-brand);
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: 'Outfit', sans-serif;
      font-weight: 800;
      font-size: 16px;
      color: #0b0f19;
    }

    .brand-name {
      font-size: 22px;
      font-weight: 800;
      letter-spacing: -0.03em;
    }

    .cover-title-container {
      position: relative;
      z-index: 2;
      margin: 24px 0;
    }

    .cover-subtitle {
      font-size: 13px;
      text-transform: uppercase;
      letter-spacing: 0.18em;
      color: var(--accent);
      margin-bottom: 12px;
      font-weight: 600;
    }

    .cover-title {
      font-size: 44px;
      line-height: 1.12;
      margin-bottom: 18px;
    }

    .cover-company {
      font-size: 24px;
      color: var(--text-muted);
      font-weight: 500;
    }

    .meta-box {
      position: relative;
      z-index: 2;
      background-color: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 24px;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .meta-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px 24px;
    }

    .meta-item {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .meta-label {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--text-muted);
      font-weight: 600;
    }

    .meta-val {
      font-size: 14px;
      font-weight: 600;
      color: var(--text-main);
      word-break: break-word;
    }

    .cover-note {
      position: relative;
      z-index: 2;
      font-size: 11px;
      color: var(--text-muted);
      text-align: center;
    }

    /* Flowing Content Section */
    .report-body {
      background-color: var(--bg-main);
    }

    .section-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid var(--border);
      padding-bottom: 10px;
      margin-bottom: 18px;
      break-after: avoid;
      page-break-after: avoid;
    }

    .section-kicker {
      font-size: 11px;
      font-weight: 700;
      color: var(--accent);
      text-transform: uppercase;
      letter-spacing: 0.12em;
    }

    .section-title {
      font-size: 22px;
      margin: 0 0 14px 0;
      color: var(--text-main);
    }

    .engine-pill {
      font-size: 11px;
      font-weight: 600;
      padding: 4px 10px;
      border-radius: 999px;
      background-color: rgba(56, 189, 248, 0.12);
      border: 1px solid rgba(56, 189, 248, 0.3);
      color: var(--accent);
    }

    /* Score Grid */
    .score-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 14px;
      margin-bottom: 18px;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .score-card {
      background-color: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 16px;
      position: relative;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .score-val {
      font-size: 32px;
      font-weight: 800;
      font-family: 'Outfit', sans-serif;
      margin-bottom: 4px;
    }

    .score-label {
      font-size: 12px;
      color: var(--text-main);
      font-weight: 600;
      margin-bottom: 6px;
    }

    .score-rationale {
      font-size: 11px;
      color: var(--text-muted);
      line-height: 1.45;
      margin-top: 8px;
    }

    .progress-container {
      width: 100%;
      background-color: var(--border);
      height: 6px;
      border-radius: 3px;
      overflow: hidden;
    }

    .progress-bar {
      height: 100%;
      background: var(--gradient-brand);
      border-radius: 3px;
    }

    /* Cards */
    .card {
      background-color: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 18px 20px;
      margin-bottom: 16px;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .card-title {
      font-size: 16px;
      margin-bottom: 10px;
      color: var(--accent);
    }

    .card-text {
      color: var(--text-muted);
      margin-bottom: 10px;
      line-height: 1.6;
      font-size: 12.5px;
    }

    .card-text:last-child {
      margin-bottom: 0;
    }

    .evidence-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px 18px;
      margin-top: 8px;
    }

    .evidence-item {
      background-color: var(--bg-subtle);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 10px 12px;
    }

    /* AI Opportunities */
    .opportunity-card {
      background-color: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 16px 20px;
      margin-bottom: 14px;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .opp-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      margin-bottom: 8px;
    }

    .opp-badge-container {
      display: flex;
      gap: 8px;
      flex-shrink: 0;
    }

    .badge {
      font-size: 10px;
      font-weight: 700;
      padding: 3px 9px;
      border-radius: 999px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .badge-impact {
      background-color: rgba(56, 189, 248, 0.15);
      color: var(--accent);
      border: 1px solid rgba(56, 189, 248, 0.3);
    }

    .badge-effort {
      background-color: rgba(148, 163, 184, 0.15);
      color: var(--text-muted);
      border: 1px solid rgba(148, 163, 184, 0.3);
    }

    /* Roadmap */
    .roadmap-item {
      background-color: var(--bg-card);
      border-left: 3px solid var(--accent);
      border-top: 1px solid var(--border);
      border-right: 1px solid var(--border);
      border-bottom: 1px solid var(--border);
      border-radius: 10px;
      padding: 14px 18px;
      margin-bottom: 12px;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .roadmap-phase {
      font-size: 11px;
      font-weight: 700;
      color: var(--accent);
      text-transform: uppercase;
      letter-spacing: 0.08em;
      margin-bottom: 4px;
    }

    .roadmap-title {
      font-size: 15px;
      font-weight: 700;
      margin-bottom: 6px;
      color: var(--text-main);
    }

    .roadmap-desc {
      color: var(--text-muted);
      font-size: 12.5px;
      line-height: 1.55;
    }

    ul.rec-list {
      padding-left: 18px;
      color: var(--text-muted);
      font-size: 12.5px;
      line-height: 1.65;
    }

    ul.rec-list li {
      margin-bottom: 6px;
    }
  </style>
</head>
<body>

  <!-- COVER PAGE -->
  <section class="cover-page">
    <div class="glow-circle-1"></div>
    <div class="glow-circle-2"></div>

    <div class="header-brand">
      <div class="brand-logo">IF</div>
      <div class="brand-name">InsightForge <span class="text-gradient">AI</span></div>
    </div>

    <div class="cover-title-container">
      <div class="cover-subtitle">Executive Business Audit &amp; AI Growth Strategy</div>
      <h1 class="cover-title">Digital Transformation &amp; AI Readiness Report</h1>
      <div class="cover-company">Prepared for: <span class="text-gradient">${companyName}</span></div>
    </div>

    <div class="meta-box">
      <div class="meta-grid">
        <div class="meta-item">
          <div class="meta-label">Primary Contact</div>
          <div class="meta-val">${normalizedContact}</div>
        </div>
        <div class="meta-item">
          <div class="meta-label">Email Address</div>
          <div class="meta-val">${email}</div>
        </div>
        <div class="meta-item">
          <div class="meta-label">Industry</div>
          <div class="meta-val">${industry}</div>
        </div>
        <div class="meta-item">
          <div class="meta-label">Website Audited</div>
          <div class="meta-val">${websiteUrl}</div>
        </div>
        <div class="meta-item">
          <div class="meta-label">Analysis Engine</div>
          <div class="meta-val">${engineLabel}</div>
        </div>
        <div class="meta-item">
          <div class="meta-label">Date Generated</div>
          <div class="meta-val">${currentDate}</div>
        </div>
      </div>
    </div>

    <div class="cover-note">
      CONFIDENTIAL &amp; PROPRIETARY &bull; INSIGHTFORGE AI CONSULTING
    </div>
  </section>

  <!-- FLOWING REPORT CONTENT (Managed @page margins + native Puppeteer footer) -->
  <main class="report-body">

    <div class="section-header">
      <span class="section-kicker">Section 1 &bull; Audit Scorecards &amp; Criteria</span>
      <span class="engine-pill">${engineLabel}</span>
    </div>

    <div class="score-grid">
      <div class="score-card">
        <div class="score-val text-gradient">${analysis.auditScores.overall}%</div>
        <div class="score-label">Overall AI Readiness</div>
        <div class="progress-container"><div class="progress-bar" style="width: ${analysis.auditScores.overall}%"></div></div>
        <p class="score-rationale">${escapeHtml(explanations.overall)}</p>
      </div>
      <div class="score-card">
        <div class="score-val text-gradient">${analysis.auditScores.seo}%</div>
        <div class="score-label">SEO &amp; Discoverability</div>
        <div class="progress-container"><div class="progress-bar" style="width: ${analysis.auditScores.seo}%"></div></div>
        <p class="score-rationale">${escapeHtml(explanations.seo)}</p>
      </div>
      <div class="score-card">
        <div class="score-val text-gradient">${analysis.auditScores.ux}%</div>
        <div class="score-label">UX &amp; Conversion Funnel</div>
        <div class="progress-container"><div class="progress-bar" style="width: ${analysis.auditScores.ux}%"></div></div>
        <p class="score-rationale">${escapeHtml(explanations.ux)}</p>
      </div>
    </div>

    <div class="card">
      <h3 class="card-title">Scoring Criteria &amp; Additional Dimensions</h3>
      <p class="card-text"><strong>Methodology:</strong> ${escapeHtml(explanations.criteria || 'Evidence-based evaluation.')}</p>
      <p class="card-text"><strong>AI Readiness (${analysis.auditScores.aiReadiness}%):</strong> ${escapeHtml(explanations.aiReadiness)}</p>
      <p class="card-text"><strong>Messaging Clarity (${analysis.auditScores.messaging}%):</strong> ${escapeHtml(explanations.messaging)}</p>
    </div>

    <div class="card">
      <h3 class="card-title">Submitted Business Context</h3>
      <p class="card-text"><strong>Industry:</strong> ${industry}</p>
      <p class="card-text"><strong>Submitted Business Objectives:</strong> ${goalsDisplay}</p>
      <p class="card-text"><strong>Submitted Pain Points:</strong> ${painDisplay}</p>
    </div>

    <div class="card">
      <h3 class="card-title">Observed Website Evidence (Scraped Data)</h3>
      ${
        hasEvidence
          ? `<div class="evidence-grid">
              <div class="evidence-item">
                <div class="meta-label">Meta Title</div>
                <div class="card-text">${escapeHtml(scrapedData.metaTitle || 'Not assessed')}</div>
              </div>
              <div class="evidence-item">
                <div class="meta-label">Primary H1 Heading</div>
                <div class="card-text">${escapeHtml(scrapedData.headings?.h1?.[0] || 'Not assessed')}</div>
              </div>
              <div class="evidence-item">
                <div class="meta-label">Detected CTAs</div>
                <div class="card-text">${escapeHtml(scrapedData.ctaAnalysis?.join(', ') || 'None detected')}</div>
              </div>
              <div class="evidence-item">
                <div class="meta-label">Technical SEO Checks</div>
                <div class="card-text">${escapeHtml(scrapedData.seoObservations?.join('; ') || 'Not assessed')}</div>
              </div>
            </div>`
          : `<p class="card-text">Website evidence unavailable or could not be scraped; technical observations are marked as not assessed.</p>`
      }
    </div>

    <div class="section-header" style="margin-top: 22px;">
      <span class="section-kicker">Section 2 &bull; AI-Generated Analysis &amp; Recommendations</span>
      <span class="engine-pill">${aiSource === 'gemini' ? 'Gemini AI' : 'Fallback'}</span>
    </div>

    <div class="card">
      <h3 class="card-title">Company Overview &amp; Industry Context</h3>
      <p class="card-text">${escapeHtml(analysis.companyOverview)}</p>
      <p class="card-text">${escapeHtml(analysis.industryUnderstanding)}</p>
    </div>

    <div class="card">
      <h3 class="card-title">Website, UX &amp; SEO Assessment</h3>
      <p class="card-text"><strong>Website Audit:</strong> ${escapeHtml(analysis.websiteAudit)}</p>
      <p class="card-text"><strong>UX Critique:</strong> ${escapeHtml(analysis.uxAnalysis)}</p>
      <p class="card-text"><strong>SEO Observations:</strong> ${escapeHtml(analysis.seoObservations)}</p>
    </div>

    <h2 class="section-title">AI Automation Opportunities</h2>
    ${analysis.aiAutomationOpportunities
      .map(
        (opp) => `
      <div class="opportunity-card">
        <div class="opp-header">
          <h3 class="card-title" style="color: var(--text-main); margin: 0;">${escapeHtml(opp.title)}</h3>
          <div class="opp-badge-container">
            <span class="badge badge-impact">Impact: ${escapeHtml(opp.impact)}</span>
            <span class="badge badge-effort">Effort: ${escapeHtml(opp.effort)}</span>
          </div>
        </div>
        <p class="card-text">${escapeHtml(opp.description)}</p>
      </div>
    `
      )
      .join('')}

    <div class="card">
      <h3 class="card-title">Strategic Growth Recommendations (AI-Generated)</h3>
      <ul class="rec-list">
        ${analysis.growthRecommendations.map((rec) => `<li>${escapeHtml(rec)}</li>`).join('')}
      </ul>
    </div>

    <h2 class="section-title">AI Implementation Roadmap</h2>
    ${analysis.aiImplementationRoadmap
      .map(
        (item) => `
      <div class="roadmap-item">
        <div class="roadmap-phase">${escapeHtml(item.phase)} (${escapeHtml(item.duration)})</div>
        <div class="roadmap-title">${escapeHtml(item.title)}</div>
        <div class="roadmap-desc">${escapeHtml(item.description)}</div>
      </div>
    `
      )
      .join('')}

    <div class="card" style="border-color: var(--accent);">
      <h3 class="card-title">Executive Synthesis</h3>
      <p class="card-text" style="color: var(--text-main);">${escapeHtml(analysis.personalizedInsights)}</p>
    </div>

  </main>

</body>
</html>
`;
}
