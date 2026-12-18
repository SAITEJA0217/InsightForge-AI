import { GoogleGenerativeAI } from '@google/generative-ai';
import { AnalyticsSnapshot, ChatMessage, Lead } from '@/types';
import { logger } from '@/utils/logger';

export interface AssistantContext {
  userName: string;
  leads: Lead[];
  analytics: AnalyticsSnapshot;
  history: ChatMessage[];
}

function buildSystemPrompt(context: AssistantContext, includeContext: boolean): string {
  if (!includeContext) {
    return `You are InsightForge AI Assistant, an executive SaaS growth and AI automation strategist. Provide concise, actionable, structured advice.`;
  }

  const leadSummary = context.leads
    .slice(0, 5)
    .map(
      (l) =>
        `- ${l.companyName} (${l.industry}): status=${l.reportStatus}, overallScore=${l.aiAnalysis?.auditScores?.overall ?? 'N/A'}`
    )
    .join('\n');

  return `You are InsightForge AI Assistant, an executive SaaS growth and AI automation strategist for ${context.userName}.
Current Dashboard Context (Note: SaaS revenue/user benchmarks are demo data; lead audits are workspace records):
- MRR (Demo): $${context.analytics.kpis.mrr.toLocaleString()} (+${context.analytics.kpis.mrrChange}%)
- Active Users (Demo): ${context.analytics.kpis.activeUsers.toLocaleString()}
- Conversion Rate (Demo): ${context.analytics.kpis.conversionRate}%
- Total Workspace Lead Audits: ${context.leads.length}
Recent Audits:
${leadSummary || '- No audits recorded yet.'}

Answer the user's question clearly, referencing relevant context when helpful.`;
}

export function generateFallbackAssistantReply(
  message: string,
  context: AssistantContext,
  includeContext: boolean
): string {
  const lower = message.toLowerCase();
  const topLead = context.leads[0];

  if (lower.includes('channel') || lower.includes('conversion') || lower.includes('revenue')) {
    const topChannel = [...context.analytics.channelBreakdown].sort(
      (a, b) => b.conversionRate - a.conversionRate
    )[0];
    return [
      `[Local Fallback Mode — GEMINI_API_KEY not configured or unavailable]`,
      ``,
      `Based on your ${includeContext ? 'current dashboard metrics' : 'workspace benchmarks'}:`,
      `• **Highest-converting channel:** ${topChannel?.channel || 'AI Audit Funnel'} (${topChannel?.conversionRate ?? 12.8}% conversion rate, $${(topChannel?.revenue ?? 44900).toLocaleString()} demo revenue).`,
      `• **Current Demo MRR:** $${context.analytics.kpis.mrr.toLocaleString()} (+${context.analytics.kpis.mrrChange}% vs prior period).`,
      `• **Recommendation:** Route more organic traffic into your interactive \`/lead\` AI audit funnel to capture higher-intent prospects.`,
    ].join('\n');
  }

  if (lower.includes('audit') || lower.includes('lead') || lower.includes('report')) {
    if (topLead) {
      return [
        `[Local Fallback Mode — GEMINI_API_KEY not configured or unavailable]`,
        ``,
        `You currently have **${context.leads.length}** lead audit(s) in your workspace.`,
        `• **Most recent:** ${topLead.companyName} (${topLead.industry}) — Overall AI Readiness Score: **${topLead.aiAnalysis?.auditScores?.overall ?? 'Pending'}%**.`,
        `• **Key pain point:** ${topLead.painPoints}`,
        `• **Next step:** Open \`/reports/${topLead.id}\` to review the full roadmap or download the Puppeteer PDF.`,
      ].join('\n');
    }
    return `[Local Fallback Mode] You have 0 lead audits in your workspace. Submit a company on \`/lead\` to generate your first AI Growth Audit.`;
  }

  return [
    `[Local Fallback Mode — GEMINI_API_KEY not configured or unavailable]`,
    ``,
    `Here is a structured strategic response for: "${message}"`,
    `1. **Prioritize High-Intent Funnels:** Combine automated website audits with personalized PDF follow-ups.`,
    `2. **Leverage Workspace Context:** ${context.leads.length} audit(s) tracked; Demo Conversion Rate is ${context.analytics.kpis.conversionRate}%.`,
    `3. **Action Item:** Configure \`GEMINI_API_KEY\` on the server to enable live Gemini 2.5 Flash reasoning and streaming.`,
  ].join('\n');
}

export async function generateAssistantResponse(params: {
  message: string;
  context: AssistantContext;
  includeContext: boolean;
}): Promise<{ content: string; source: 'gemini' | 'fallback' }> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return {
      content: generateFallbackAssistantReply(params.message, params.context, params.includeContext),
      source: 'fallback',
    };
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const historyText = params.context.history
      .slice(-6)
      .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
      .join('\n');

    const prompt = `${buildSystemPrompt(params.context, params.includeContext)}

Recent Conversation:
${historyText || '(none)'}

User: ${params.message}
Assistant:`;

    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    if (!text) {
      throw new Error('Empty Gemini response');
    }
    return { content: text, source: 'gemini' };
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : 'Unknown error';
    logger.warn(`Gemini assistant fallback triggered: ${errMsg}`);
    return {
      content: generateFallbackAssistantReply(params.message, params.context, params.includeContext),
      source: 'fallback',
    };
  }
}
