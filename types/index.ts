export interface LeadFormData {
  fullName: string;
  email: string;
  companyName: string;
  websiteUrl: string;
  industry: string;
  businessGoals: string;
  painPoints: string;
}

export interface ScrapedData {
  metaTitle: string;
  metaDescription: string;
  headings: {
    h1: string[];
    h2: string[];
    h3: string[];
  };
  services: string[];
  productKeywords: string[];
  ctaAnalysis: string[];
  seoObservations: string[];
}

export interface AIAnalysis {
  companyOverview: string;
  industryUnderstanding: string;
  websiteAudit: string;
  uxAnalysis: string;
  seoObservations: string;
  aiAutomationOpportunities: {
    title: string;
    description: string;
    impact: 'High' | 'Medium' | 'Low';
    effort: 'High' | 'Medium' | 'Low';
  }[];
  growthRecommendations: string[];
  personalizedInsights: string;
  leadNurturingSuggestions: string[];
  aiImplementationRoadmap: {
    phase: string;
    title: string;
    description: string;
    duration: string;
  }[];
  auditScores: {
    overall: number;
    seo: number;
    ux: number;
    aiReadiness: number;
    messaging: number;
  };
  scoreExplanations?: {
    criteria?: string;
    overall: string;
    seo: string;
    ux: string;
    aiReadiness: string;
    messaging: string;
  };
}

export interface Lead {
  id: string;
  userId?: string;
  fullName: string;
  email: string;
  companyName: string;
  websiteUrl: string;
  industry: string;
  businessGoals: string;
  painPoints: string;
  timestamp: string;
  reportStatus: 'pending' | 'scraping' | 'analyzing' | 'generating_pdf' | 'completed' | 'failed';
  emailStatus: 'pending' | 'sent' | 'skipped' | 'failed';
  pdfArchiveStatus: 'pending' | 'archived' | 'skipped' | 'failed';
  aiSource?: 'gemini' | 'fallback';
  aiStatus?: 'real_success' | 'missing_credentials' | 'auth_failure' | 'network_api_failure' | 'local_fallback';
  sheetsStatus?: 'real_success' | 'missing_credentials' | 'auth_failure' | 'network_api_failure' | 'local_fallback';
  scrapedData?: ScrapedData;
  aiAnalysis?: AIAnalysis;
  pdfUrl?: string;
  driveFileId?: string;
  error?: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  companyName?: string;
  role?: string;
  photoURL?: string;
  plan?: 'starter' | 'pro' | 'enterprise';
  notificationsEnabled?: boolean;
  weeklyDigestEnabled?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  source?: 'gemini' | 'fallback';
}

export interface AnalyticsSnapshot {
  isDemo: boolean;
  range: '7d' | '30d' | '90d' | '12m';
  kpis: {
    mrr: number;
    mrrChange: number;
    activeUsers: number;
    activeUsersChange: number;
    conversionRate: number;
    conversionRateChange: number;
    transactions: number;
    transactionsChange: number;
  };
  revenueSeries: {
    label: string;
    revenue: number;
    users: number;
    conversions: number;
  }[];
  channelBreakdown: {
    channel: string;
    leads: number;
    conversionRate: number;
    revenue: number;
  }[];
  recentActivity: {
    id: string;
    actor: string;
    action: string;
    target: string;
    amount?: number;
    status: 'completed' | 'pending' | 'warning';
    timestamp: string;
  }[];
}
