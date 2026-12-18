import { AnalyticsSnapshot, Lead } from '@/types';

const SERIES_BY_RANGE: Record<
  AnalyticsSnapshot['range'],
  { label: string; revenue: number; users: number; conversions: number }[]
> = {
  '7d': [
    { label: 'Mon', revenue: 4200, users: 310, conversions: 24 },
    { label: 'Tue', revenue: 4850, users: 342, conversions: 29 },
    { label: 'Wed', revenue: 5120, users: 378, conversions: 31 },
    { label: 'Thu', revenue: 4980, users: 365, conversions: 28 },
    { label: 'Fri', revenue: 6150, users: 420, conversions: 38 },
    { label: 'Sat', revenue: 5400, users: 390, conversions: 33 },
    { label: 'Sun', revenue: 6480, users: 445, conversions: 41 },
  ],
  '30d': [
    { label: 'Week 1', revenue: 18400, users: 1120, conversions: 84 },
    { label: 'Week 2', revenue: 21600, users: 1290, conversions: 98 },
    { label: 'Week 3', revenue: 24900, users: 1460, conversions: 116 },
    { label: 'Week 4', revenue: 28750, users: 1680, conversions: 134 },
  ],
  '90d': [
    { label: 'Month 1', revenue: 68200, users: 3420, conversions: 268 },
    { label: 'Month 2', revenue: 79400, users: 4150, conversions: 325 },
    { label: 'Month 3', revenue: 93650, users: 4890, conversions: 412 },
  ],
  '12m': [
    { label: 'Q1', revenue: 142000, users: 6800, conversions: 520 },
    { label: 'Q2', revenue: 178500, users: 8400, conversions: 690 },
    { label: 'Q3', revenue: 215000, users: 10200, conversions: 845 },
    { label: 'Q4', revenue: 241250, users: 12460, conversions: 1005 },
  ],
};

const KPIS_BY_RANGE: Record<AnalyticsSnapshot['range'], AnalyticsSnapshot['kpis']> = {
  '7d': {
    mrr: 37180,
    mrrChange: 12.4,
    activeUsers: 445,
    activeUsersChange: 9.8,
    conversionRate: 8.6,
    conversionRateChange: 1.4,
    transactions: 224,
    transactionsChange: 15.2,
  },
  '30d': {
    mrr: 93650,
    mrrChange: 18.7,
    activeUsers: 1680,
    activeUsersChange: 14.3,
    conversionRate: 7.9,
    conversionRateChange: 2.1,
    transactions: 432,
    transactionsChange: 19.5,
  },
  '90d': {
    mrr: 241250,
    mrrChange: 24.1,
    activeUsers: 4890,
    activeUsersChange: 21.6,
    conversionRate: 8.2,
    conversionRateChange: 2.8,
    transactions: 1005,
    transactionsChange: 26.4,
  },
  '12m': {
    mrr: 776750,
    mrrChange: 38.5,
    activeUsers: 12460,
    activeUsersChange: 42.0,
    conversionRate: 8.1,
    conversionRateChange: 3.2,
    transactions: 3060,
    transactionsChange: 34.8,
  },
};

const DEMO_CHANNELS: AnalyticsSnapshot['channelBreakdown'] = [
  { channel: 'Organic Search', leads: 482, conversionRate: 9.4, revenue: 38200 },
  { channel: 'AI Audit Funnel', leads: 365, conversionRate: 12.8, revenue: 44900 },
  { channel: 'Partner Referrals', leads: 214, conversionRate: 7.2, revenue: 21400 },
  { channel: 'Outbound Email', leads: 189, conversionRate: 5.9, revenue: 15800 },
];

const DEMO_ACTIVITY: AnalyticsSnapshot['recentActivity'] = [
  {
    id: 'act-1',
    actor: 'Acme AI Solutions',
    action: 'Upgraded to Enterprise Plan',
    target: 'Annual Billing',
    amount: 2400,
    status: 'completed',
    timestamp: new Date(Date.now() - 1000 * 60 * 25).toISOString(),
  },
  {
    id: 'act-2',
    actor: 'Cyberdyne Defense',
    action: 'Completed AI Website Audit',
    target: 'PDF + Email Dispatched',
    amount: 499,
    status: 'completed',
    timestamp: new Date(Date.now() - 1000 * 60 * 95).toISOString(),
  },
  {
    id: 'act-3',
    actor: 'Northstar FinTech',
    action: 'Subscription Renewal',
    target: 'Pro Workspace',
    amount: 299,
    status: 'completed',
    timestamp: new Date(Date.now() - 1000 * 60 * 210).toISOString(),
  },
  {
    id: 'act-4',
    actor: 'Vertex BioLabs',
    action: 'Lead Enrichment Queued',
    target: 'Scraper + Gemini 2.5',
    status: 'pending',
    timestamp: new Date(Date.now() - 1000 * 60 * 320).toISOString(),
  },
  {
    id: 'act-5',
    actor: 'Stratos Cloud',
    action: 'Payment Retry Scheduled',
    target: 'Pro Workspace',
    amount: 299,
    status: 'warning',
    timestamp: new Date(Date.now() - 1000 * 60 * 480).toISOString(),
  },
];

export function buildAnalyticsSnapshot(
  range: AnalyticsSnapshot['range'],
  leads: Lead[],
  search = '',
  channel = 'all'
): AnalyticsSnapshot {
  const leadActivity: AnalyticsSnapshot['recentActivity'] = leads.slice(0, 5).map((lead) => ({
    id: `lead-${lead.id}`,
    actor: lead.companyName,
    action: 'AI Lead Audit Generated',
    target: lead.industry,
    status: lead.reportStatus === 'completed' ? 'completed' : lead.reportStatus === 'failed' ? 'warning' : 'pending',
    timestamp: lead.timestamp,
  }));

  const combinedActivity = [...leadActivity, ...DEMO_ACTIVITY];
  const normalizedSearch = search.trim().toLowerCase();

  const filteredActivity = normalizedSearch
    ? combinedActivity.filter(
        (item) =>
          item.actor.toLowerCase().includes(normalizedSearch) ||
          item.action.toLowerCase().includes(normalizedSearch) ||
          item.target.toLowerCase().includes(normalizedSearch)
      )
    : combinedActivity;

  const filteredChannels =
    channel && channel !== 'all'
      ? DEMO_CHANNELS.filter((c) => c.channel.toLowerCase() === channel.toLowerCase())
      : DEMO_CHANNELS;

  return {
    isDemo: true,
    range,
    kpis: KPIS_BY_RANGE[range],
    revenueSeries: SERIES_BY_RANGE[range],
    channelBreakdown: filteredChannels,
    recentActivity: filteredActivity,
  };
}
