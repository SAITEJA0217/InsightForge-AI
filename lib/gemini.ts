import { GoogleGenerativeAI } from '@google/generative-ai';
import { AIAnalysis, ScrapedData } from '../types';
import { logger } from '../utils/logger';
import { classifyIntegrationError, IntegrationStatus } from './integrations/status';

export interface AIAnalysisResult {
  analysis: AIAnalysis;
  source: 'gemini' | 'fallback';
  status: IntegrationStatus;
  error?: string;
}

/**
 * Advanced AI Prompt Engineering & Gemini Integration (with explicit source & status)
 */
export async function generateAIAnalysisWithMeta(
  companyName: string,
  industry: string,
  businessGoals: string,
  painPoints: string,
  scrapedData: ScrapedData
): Promise<AIAnalysisResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  const normalizedGoals = businessGoals.trim();
  const normalizedPainPoints = painPoints.trim();
  const goalsText = normalizedGoals || 'Not submitted by user';
  const painPointsText = normalizedPainPoints || 'Not submitted by user';

  const prompt = `
You are an AI & Digital Transformation Consultant working for InsightForge AI.
Analyze the following business and generate a grounded, factual Business Audit & AI Growth Report.
STRICT GROUNDING RULES:
1. Only cite products, services, headings, or capabilities that appear in the SCRAPED WEBSITE DATA or COMPANY CONTEXT below. Do NOT invent products, business models, or capabilities.
2. If businessGoals or painPoints is "Not submitted by user", explicitly state that no objective/pain point was submitted — do NOT claim the user submitted one.
3. For auditScores, derive integer scores (0-100) from the actual scraped website evidence and explain every score in scoreExplanations. If website evidence is missing for a dimension, mark its explanation as "Not assessed (insufficient website evidence)".

---
### COMPANY CONTEXT
- **Company Name:** ${companyName}
- **Industry:** ${industry}
- **Primary Business Goals:** ${goalsText}
- **Stated Pain Points:** ${painPointsText}

### SCRAPED WEBSITE DATA
- **Meta Title:** ${scrapedData.metaTitle}
- **Meta Description:** ${scrapedData.metaDescription}
- **Key Headings:** ${JSON.stringify(scrapedData.headings)}
- **Identified Services:** ${scrapedData.services.join(', ')}
- **Product Keywords:** ${scrapedData.productKeywords.join(', ')}
- **Calls to Action (CTAs):** ${scrapedData.ctaAnalysis.join(', ')}
- **Initial SEO Observations:** ${scrapedData.seoObservations.join(', ')}
---

### REQUIRED OUTPUT FORMAT (JSON ONLY)
Respond strictly with a valid JSON object matching the exact structure below (no markdown fences):

{
  "companyOverview": "Factual overview of ${companyName} in ${industry}, grounded strictly in scraped metadata and headings.",
  "industryUnderstanding": "Digital transformation and AI adoption context specific to ${industry}.",
  "websiteAudit": "Critique grounded in the scraped metaTitle, metaDescription, headings, and CTAs.",
  "uxAnalysis": "Evaluation of CTA clarity and user journey friction based on detected CTAs.",
  "seoObservations": "Technical SEO critique grounded in scraped SEO observations.",
  "aiAutomationOpportunities": [
    {
      "title": "AI Automation Opportunity 1",
      "description": "Concrete workflow improvement aligned with submitted context (${painPointsText}).",
      "impact": "High",
      "effort": "Low"
    },
    {
      "title": "AI Automation Opportunity 2",
      "description": "Concrete workflow improvement aligned with submitted context (${goalsText}).",
      "impact": "High",
      "effort": "Medium"
    },
    {
      "title": "AI Automation Opportunity 3",
      "description": "Operational efficiency or customer onboarding automation.",
      "impact": "Medium",
      "effort": "Low"
    }
  ],
  "growthRecommendations": [
    "Recommendation 1 grounded in observed website gaps",
    "Recommendation 2",
    "Recommendation 3",
    "Recommendation 4"
  ],
  "personalizedInsights": "Concluding synthesis distinguishing observed website facts from AI-generated recommendations.",
  "leadNurturingSuggestions": [
    "Day 1-3 follow-up strategy",
    "Day 5-7 value-add strategy",
    "Day 10+ executive outreach strategy"
  ],
  "aiImplementationRoadmap": [
    {
      "phase": "Phase 1: Discovery & Ingestion",
      "title": "Infrastructure & Workflow Mapping",
      "description": "Connect intake forms and data pipelines for ${companyName}.",
      "duration": "2 Weeks"
    },
    {
      "phase": "Phase 2: Intelligent Automation",
      "title": "AI Workflow Deployment",
      "description": "Deploy automated qualification and routing tailored to ${industry}.",
      "duration": "4 Weeks"
    },
    {
      "phase": "Phase 3: Scale & Optimization",
      "title": "Continuous Measurement",
      "description": "Track conversion lift and refine automated workflows.",
      "duration": "3 Weeks"
    }
  ],
  "auditScores": {
    "overall": 0,
    "seo": 0,
    "ux": 0,
    "aiReadiness": 0,
    "messaging": 0
  },
  "scoreExplanations": {
    "criteria": "Scores reflect scraped on-page metadata, heading hierarchy, CTA presence, and submitted workflow context.",
    "overall": "Natural 1-2 sentence synthesis of the assessed dimensions and overall score.",
    "seo": "Natural 1-2 sentence rationale referencing observed metaTitle, metaDescription, H1 count, and alt text checks.",
    "ux": "Natural 1-2 sentence rationale referencing detected CTAs and navigation clarity.",
    "aiReadiness": "Natural 1-2 sentence rationale referencing automation opportunities and submitted goals/pain points.",
    "messaging": "Natural 1-2 sentence rationale referencing H1 and meta description clarity."
  }
}
`;

  if (!apiKey) {
    logger.warn('No GEMINI_API_KEY provided in environment. Using local fallback generator.');
    return {
      analysis: generateFallbackAIAnalysis(companyName, industry, businessGoals, painPoints, scrapedData),
      source: 'fallback',
      status: 'missing_credentials',
    };
  }

  try {
    logger.info(`Sending prompt to Gemini API for ${companyName}...`);
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const result = await model.generateContent(prompt);
    const text = result.response.text();

    const cleanedText = text.replace(/```json/g, '').replace(/```/g, '').trim();

    const parsed = JSON.parse(cleanedText) as AIAnalysis;
    logger.success(`Successfully generated AI analysis for ${companyName} via Gemini API.`);
    return {
      analysis: parsed,
      source: 'gemini',
      status: 'real_success',
    };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`Gemini API call failed for ${companyName}: ${msg}. Falling back to local generator.`);
    return {
      analysis: generateFallbackAIAnalysis(companyName, industry, businessGoals, painPoints, scrapedData),
      source: 'fallback',
      status: classifyIntegrationError(error),
      error: msg,
    };
  }
}

export async function generateAIAnalysis(
  companyName: string,
  industry: string,
  businessGoals: string,
  painPoints: string,
  scrapedData: ScrapedData
): Promise<AIAnalysis> {
  const res = await generateAIAnalysisWithMeta(
    companyName,
    industry,
    businessGoals,
    painPoints,
    scrapedData
  );
  return res.analysis;
}

function generateFallbackAIAnalysis(
  companyName: string,
  industry: string,
  businessGoals: string,
  painPoints: string,
  scrapedData: ScrapedData
): AIAnalysis {
  const hasGoals = Boolean(businessGoals.trim());
  const hasPainPoints = Boolean(painPoints.trim());
  const hasMetaTitle = Boolean(scrapedData.metaTitle?.trim());
  const hasMetaDesc = Boolean(scrapedData.metaDescription?.trim());
  const hasH1 = Boolean(scrapedData.headings?.h1?.length);
  const hasCtas = Boolean(scrapedData.ctaAnalysis?.length);

  const seoScore = (hasMetaTitle ? 30 : 10) + (hasMetaDesc ? 25 : 10) + (hasH1 ? 25 : 10);
  const uxScore = hasCtas ? 75 : 50;
  const messagingScore = (hasH1 ? 40 : 20) + (hasMetaDesc ? 35 : 15);
  const aiReadinessScore = (hasGoals ? 40 : 20) + (hasPainPoints ? 40 : 20);
  const overallScore = Math.round((seoScore + uxScore + messagingScore + aiReadinessScore) / 4);

  const goalsPhrase = hasGoals
    ? `your submitted objective ("${businessGoals.trim()}")`
    : 'general growth efficiency (no business objectives were submitted)';
  const painPhrase = hasPainPoints
    ? `your submitted pain point ("${painPoints.trim()}")`
    : 'manual workflow bottlenecks (no pain points were submitted)';

  return {
    companyOverview: `${companyName} operates in the ${industry} sector. Based on scraped metadata (${scrapedData.metaTitle || 'Meta title not assessed'}), this report summarizes observed website signals alongside AI-generated recommendations.`,
    industryUnderstanding: `Organizations in ${industry} increasingly use automated lead qualification and structured analytics to reduce manual discovery overhead.`,
    websiteAudit: `Scraped page title: "${scrapedData.metaTitle || 'Not assessed'}". Primary heading: "${scrapedData.headings.h1[0] || 'Not assessed'}".`,
    uxAnalysis: hasCtas
      ? `Detected ${scrapedData.ctaAnalysis.length} call-to-action element(s) (${scrapedData.ctaAnalysis.slice(0, 3).join(', ')}).`
      : 'No explicit call-to-action elements were detected in the scraped HTML; UX conversion readiness is partially assessed.',
    seoObservations: scrapedData.seoObservations.length
      ? scrapedData.seoObservations.join('; ')
      : 'Basic on-page SEO tags were checked; advanced schema markup was not assessed.',
    aiAutomationOpportunities: [
      {
        title: 'Automated Lead Enrichment & Scoring',
        description: `Addresses ${painPhrase} by automating inbound lead data extraction and prioritization.`,
        impact: 'High',
        effort: 'Low',
      },
      {
        title: 'Interactive Qualification Workflow',
        description: `Supports ${goalsPhrase} through structured prospect intake and automated audit delivery.`,
        impact: 'High',
        effort: 'Medium',
      },
      {
        title: 'Automated Client Onboarding Workflows',
        description: `Reduces manual handoff overhead between lead capture and initial consultation.`,
        impact: 'Medium',
        effort: 'Low',
      },
    ],
    growthRecommendations: [
      `Align primary H1 and meta description with ${industry} buyer intent.`,
      `Replace generic "${scrapedData.ctaAnalysis[0] || 'Contact Us'}" CTAs with structured audit intake.`,
      `Add schema markup and clear service-page internal linking.`,
    ],
    personalizedInsights: `This fallback synthesis separates observed website signals from AI-generated recommendations. ${hasGoals ? '' : 'Note: No business objectives were submitted. '}${hasPainPoints ? '' : 'Note: No pain points were submitted.'}`.trim(),
    leadNurturingSuggestions: [
      `Day 1: Share the executive audit summary with key stakeholders.`,
      `Day 3: Follow up with a tailored ${industry} implementation checklist.`,
      `Day 7: Schedule a discovery call to prioritize Phase 1 automation.`,
    ],
    aiImplementationRoadmap: [
      {
        phase: 'Phase 1: Discovery & Ingestion',
        title: 'Infrastructure & Workflow Mapping',
        description: `Audit intake forms and configure automated lead enrichment for ${companyName}.`,
        duration: '2 Weeks',
      },
      {
        phase: 'Phase 2: Intelligent Automation',
        title: 'Workflow Automation Deployment',
        description: `Implement automated qualification and reporting workflows aligned with ${industry}.`,
        duration: '3 Weeks',
      },
      {
        phase: 'Phase 3: Scale & Optimization',
        title: 'Measurement & Iteration',
        description: `Review conversion metrics and refine lead nurturing sequences.`,
        duration: '2 Weeks',
      },
    ],
    auditScores: {
      overall: overallScore,
      seo: seoScore,
      ux: uxScore,
      aiReadiness: aiReadinessScore,
      messaging: messagingScore,
    },
    scoreExplanations: {
      criteria:
        'Scores (0-100) are calculated from scraped on-page metadata, H1 presence, detected CTAs, and submitted business context.',
      overall: `Average of SEO (${seoScore}), UX (${uxScore}), Messaging (${messagingScore}), and AI Readiness (${aiReadinessScore}).`,
      seo: `Based on meta title (${hasMetaTitle ? 'present' : 'missing'}), meta description (${hasMetaDesc ? 'present' : 'missing'}), and H1 (${hasH1 ? 'present' : 'missing'}).`,
      ux: hasCtas
        ? `Based on ${scrapedData.ctaAnalysis.length} detected CTA(s) in scraped HTML.`
        : 'Not fully assessed (no CTAs detected in scraped HTML).',
      aiReadiness: `Based on submitted context (goals: ${hasGoals ? 'provided' : 'not submitted'}, pain points: ${hasPainPoints ? 'provided' : 'not submitted'}).`,
      messaging: `Based on primary H1 and meta description clarity.`,
    },
  };
}
