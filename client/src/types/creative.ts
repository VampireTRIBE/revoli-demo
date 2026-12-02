export type CreativeScoringMode = 'disabled' | 'html-reference';

export interface CreativeOptions {
  years: Array<{ year: number; months: Array<{ month: number; label: string; partial: boolean; coverageEnd: string }> }>;
  brandYears?: Record<string, Array<{ year: number; months: Array<{ month: number; label: string; partial: boolean; coverageEnd: string }> }>>;
  brands: Array<{ id: string; label: string; clientId?: string; clientLabel?: string; postLevelAvailable: boolean; paidPostLevelAvailable: boolean; accountLevelAvailable: boolean }>;
  defaultSelection: { year: number; month: number; brand: string } | null;
  timezone: string;
}

export type CreativeAccountMetricKey = 'views' | 'viewers' | 'reach' | 'contentInteractions' | 'follows' | 'visits' | 'linkClicks' | 'followersTotal';

export interface CreativeAccountMetricSummary {
  platform: 'instagram' | 'facebook' | 'tiktok' | 'unknown';
  metric: CreativeAccountMetricKey;
  label: string;
  aggregation: 'sum' | 'daily-average-and-peak' | 'last-observation';
  value: number | null;
  peak: number | null;
  observedDays: number;
  periodStart: string | null;
  periodEnd: string | null;
  sourceFiles: string[];
  note: string;
}

export interface CreativeAccountSummarySection {
  brandId: string;
  brand: string;
  platform: 'instagram' | 'facebook' | 'tiktok' | 'unknown';
  title: string;
  columns: string[];
  rows: Array<{ label: string; values: Array<number | null> }>;
  sourceFile: string;
  reportingScope: string;
}

export interface CreativeAccountSourceAudit {
  mappedFiles: Array<{ sourceFile: string; brandId: string; platform: 'instagram' | 'facebook' | 'tiktok' | 'unknown'; identityRule: string }>;
  flaggedFiles: Array<{ sourceFile: string; reason: string }>;
  malformedDailyRows: number;
}

export interface PaidCreativePost {
  brandId: string;
  brand: string;
  account: string | null;
  platform: 'meta';
  postId: string;
  publishedAt: string;
  year: number;
  month: number;
  postType: 'Video' | 'Static' | 'Unknown';
  caption: string | null;
  postUrl: string | null;
  imageUrl: string | null;
  paidReach: number | null;
  paidImpressions: number | null;
  paidClicks: number | null;
  paidComments: number | null;
  spendAed: number | null;
  currency: 'AED';
  sourceFile: string;
  sourceKind: 'paid-post-detail';
  reportingPeriodStart: string;
  reportingPeriodEnd: string;
}

export interface PaidCreativeAccountSummary {
  paidPostCount: number | null;
  paidImpressions: number | null;
  paidReach: number | null;
  paidLikes: number | null;
  paidComments: number | null;
  suppliedEngagementRatePercent: number | null;
  frequency: number | null;
  measuredCommentRate: number | null;
  passiveLikeRate: number | null;
  averageLikesPerPaidPost: number | null;
  averageCommentsPerPaidPost: number | null;
  performancePaidReachControl: number | null;
  paidReachConflict: boolean;
}

export interface CreativePost {
  brandId: string;
  brand: string;
  account: string;
  platform: string;
  postId: string;
  publishedAt: string;
  year: number;
  month: number;
  postType: string;
  caption: string | null;
  postUrl: string | null;
  imageUrl: string | null;
  reach: number | null;
  views: number | null;
  shares: number | null;
  saves: number | null;
  comments: number | null;
  reactions: number | null;
  averageWatchTimeSeconds: number | null;
  storyExits: number | null;
  storyTapsBack: number | null;
  storyTapsForward: number | null;
  sourceFile: string;
  sourceKind: string;
  reportingPeriodStart: string | null;
  reportingPeriodEnd: string | null;
  activeActions: number;
  activeEngagementRate: number;
  frequency: number | null;
  attentionBasis: 'watch-time' | 'frequency' | null;
  attentionValue: number | null;
  giveaway: boolean | null;
  language: string | null;
  day: string | null;
  timeSlot: string | null;
  theme: string | null;
  eligibleForRanking: boolean | null;
  band: 'Top' | 'Core' | 'Low' | null;
}

export interface PreparedCreativeBenchmark {
  year: number;
  month: number;
  publishedOutput: number;
  stories: number;
  partial: boolean;
  eligiblePosts: number;
  rankingEligiblePosts: number;
  medianActiveEngagementRate: number;
  meanActiveEngagementRate: number;
  medianFrequency: number;
  giveawayPosts: number;
  giveawayActionShare: number;
  sourceFile: string;
  sourceSheet: 'Monthly Benchmarks';
}

export interface PreparedCreativeCut {
  year: number;
  month: number;
  cut: string;
  value: string;
  posts: number | null;
  medianActiveEngagementRate: number | null;
  shareOfTotalActions: number | null;
  note: string | null;
  sourceFile: string;
  sourceSheet: 'Creative Cuts (import)';
}

export interface PreparedCreativeTopPost {
  prose?: string | null;
  year: number;
  month: number;
  rank: number;
  postId: string;
  date: string;
  postType: string;
  language: string;
  day: string;
  timeSlot: string;
  giveaway: boolean;
  reach: number;
  activeActions: number;
  activeEngagementRate: number;
  frequency: number;
  theme: string;
  caption: string | null;
  sourceFile: string;
  sourceSheet: 'Why It Worked - Monthly Top 3';
  postUrl: string | null;
  imageUrl: string | null;
  matchedPost: boolean;
}

export interface CreativeDashboard {
  verifiedOctober?: {sourceFile:string;year?:number;month?:number;bandAssets?:Array<{platform:string;format:string;band:"Top"|"Core"|"Low";caption:string;thumbnail:string}>;history?:Array<{year:number;month:number;channels:Array<{platform:string;metric:string;october:string|number;september:string|number|null;delta:string|null;note:string|null}>}>;channels:Array<{platform:string;metric:string;october:string|number;september:string|number|null;delta:string|null;note:string|null}>;bands:Array<{platform:string;format:string;top:number;core:number;low:number;median:number|null;note:string|null}>;top:Array<{rank:number;platform:string;date:string;format:string;description:string;interactions:number|null;delivery:string;factors:string;thumbnail?:string|null;prose?:string|null}>;paid:Array<{name:string;spend:number;delivery:string;cost:string;note:string|null}>;contest:Array<{measure:string;value:string|number;note:string|null}>} | null;
  souqTop3?: Array<{brand:string;period:string;rank:number;date:string;platform:string;format:string;caption:string;views:number|null;interactions:number|null;reach:string;factors:string;prose:string;thumbnail:string|null}>;
  filter: { year: number; month: number; brand: string };
  periodLabel: string;
  partial: boolean;
  timezone: string;
  sourceLabel: string;
  scoringMode: CreativeScoringMode;
  creativeScore: null;
  brand: { id: string; label: string; clientId?: string; clientLabel?: string; account: string | null; postLevelAvailable: boolean; paidPostLevelAvailable: boolean; accountLevelAvailable: boolean };
  accountLevel: {
    available: boolean;
    message: string | null;
    dailyMetrics: CreativeAccountMetricSummary[];
    monthlyMetrics?: Array<CreativeAccountMetricSummary & {month: number; complete: boolean}>;
    wholePeriodSummaries: CreativeAccountSummarySection[];
    audit: CreativeAccountSourceAudit;
  };
  organic: {
    available: boolean;
    availabilityMessage: string | null;
    label: 'Organic + boosted combined';
    eligiblePostCount: number;
    summedPostReach: number | null;
    totalViews: number | null;
    activeActions: number | null;
    activeEngagementRate: number | null;
    frequency: number | null;
    watchTimeCoverage: { populatedReels: number; totalReels: number };
    score: { overall: number | null; attention: number | null; activeEngagement: number | null; provisional: boolean };
    posts: CreativePost[];
    preparedInsights: {
      available: boolean;
      message: string | null;
      sourceFile: string | null;
      typical: PreparedCreativeBenchmark | null;
      best: PreparedCreativeTopPost | null;
      topPosts: PreparedCreativeTopPost[];
      trend: PreparedCreativeBenchmark[];
      monthlyKpis: CreativeMonthlyKpi[];
      cuts: PreparedCreativeCut[];
      unmatchedPostIds: string[];
      rankingFloor: 'reach >= 500';
    };
  };
  paid: {
    available: boolean;
    message: string;
    meta: {
      available: boolean;
      message: string;
      reportingPeriodStart: string | null;
      reportingPeriodEnd: string | null;
      reportingPeriodLabel: string | null;
      detailRecordCount: number;
      accountPaidPostCount: number | null;
      coverageLabel: string | null;
      accountSummary: PaidCreativeAccountSummary;
      totalPaidClicks: number | null;
      totalPaidImpressions: number | null;
      totalPaidReach: number | null;
      totalPaidComments: number | null;
      totalSpendAed: number | null;
      paidCtr: number | null;
      score: { overall: null; attention: number | null; activeEngagement: null; provisional: boolean };
      records: PaidCreativePost[];
      videos: PaidCreativePost[];
      statics: PaidCreativePost[];
      audit: {
        detailSource: string;
        summarySource: string;
        identityRule: string;
        sourceRows: number;
        acceptedRows: number;
        malformedRows: number;
        accountPaidPostCount: number | null;
      };
    };
    googleShopping: { available: false; message: string };
  };
  sourceAudit: {
    selectedSource: string;
    ignoredDuplicateSource: string;
    sourceSelectionRule: string;
    selectedRecordCount: number;
    duplicateRecordCount: number;
    conflictingPostCount: number;
    conflictFieldCounts: Record<string, number>;
  };
}


/** Monthly values calculated solely from the approved prepared post-level import. */
export interface CreativeMonthlyKpi {
  year: number;
  month: number;
  publishedOutput: number | null;
  stories: number | null;
  partial: boolean;
  posts: number;
  reels: number;
  reach: number;
  views: number;
  actions: number;
  activeEngagementRate: number | null;
  frequency: number | null;
  medianEngagementRate: number | null;
  medianFrequency: number | null;
  bestEngagementRate: number | null;
  giveawayShare: number | null;
  nonGiveawayMedian: number | null;
  follows: number;
}
