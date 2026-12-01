import { getVerifiedOctober, getVerifiedMonths } from '../import/verified-october.js';
import { getSouqTop3 } from '../import/souqs-top3.js';
import { importedData } from '../../../config/imported-data.js';
import { creativeBrands, creativeScoringMode, CREATIVE_TIMEZONE, paidMetaSource } from '../config/creative-source.config.js';
import { calculateOrganic, calculatePaidCreative } from '../calculations/creative-calculations.js';
import { parseCreativeSources } from '../import/creative-source-parser.js';
import type { CreativeAccountMetricSummary, CreativeDashboard, CreativeFilter, CreativeMonthlyKpi, CreativeOptions, CreativePostView, CreativeSourceDataset, PreparedCreativeImport } from '../types/creative.types.js';

let sourceCache: CreativeSourceDataset | null = null;

export function sourceDataset(): CreativeSourceDataset {
  return importedData('creative',()=>{sourceCache ??= parseCreativeSources();return sourceCache;});
}

export function clearCreativeSourceCache() {
  sourceCache = null;
}

export function getCreativeOptions(): CreativeOptions {
  const dataset = sourceDataset();
  const verifiedDates = getVerifiedMonths().map(r=>new Date(Date.UTC(r.year??2026,r.month??10,0)).toISOString().slice(0,10));
  const allDates = [
    ...verifiedDates,
    ...dataset.posts.map((post) => post.publishedAt.slice(0, 10)),
    ...dataset.paidPosts.map((post) => post.publishedAt.slice(0, 10)),
    ...dataset.coverage.flatMap((row) => [row.startDate, row.endDate]).filter((value): value is string => Boolean(value)),
  ].sort();
  const coverageEnd = allDates.at(-1) ?? '';
  const partialPeriodKeys = new Set(dataset.coverage.flatMap((row) => {
    if (!row.endDate) return [];
    const [year, month, day] = row.endDate.split('-').map(Number);
    if (!year || !month || !day || day >= new Date(Date.UTC(year, month, 0)).getUTCDate()) return [];
    return [`${year}-${String(month).padStart(2, '0')}`];
  }));
  const periods = new Map<number, Set<number>>();
  for (const date of allDates) {
    const [year, month] = date.slice(0, 7).split('-').map(Number);
    if (!year || !month) continue;
    if (!periods.has(year)) periods.set(year, new Set());
    periods.get(year)?.add(month);
  }
  const years = [...periods.entries()].sort(([left], [right]) => right - left).map(([year, months]) => ({
    year,
    months: [
      { month: 0, label: 'All months', partial: false, coverageEnd },
      ...[...months].sort((left, right) => left - right).map((month) => ({
        month,
        label: new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 1, 1))),
        partial: partialPeriodKeys.has(`${year}-${String(month).padStart(2, '0')}`),
        coverageEnd: latestDateInPeriod(allDates, year, month),
      })),
    ],
  }));
  const latestYear = years[0];
  const defaultMonth = latestYear?.months.filter((month) => month.month > 0 && !month.partial).at(-1)
    ?? latestYear?.months.filter((month) => month.month > 0).at(-1);
  // Publish a separate reporting-period selection for each brand. The default
  // Union Coop month must not hide Pocari's whole-export paid data or dates
  // supplied by the Souq account CSV files.
  const brandYears: NonNullable<CreativeOptions['brandYears']> = {};
  for (const brand of creativeBrands) {
    // Pocari's paid account totals cover a whole export, not individual months.
    // Offering January-October as comparable monthly values would be false.
    if (brand.id === 'pocari-sweat') {
      const year = Number(paidMetaSource.reportingPeriodStart.slice(0, 4));
      brandYears[brand.id] = [{ year, months: [{ month: 0, label: 'All months (paid export)', partial: false, coverageEnd: paidMetaSource.reportingPeriodEnd }] }];
      continue;
    }
    const brandDates = [
      ...dataset.posts.filter((post) => post.brandId === brand.id).map((post) => post.publishedAt.slice(0, 10)),
      ...dataset.accountDailyMetrics.filter((row) => row.brandId === brand.id).map((row) => row.date),
      ...(brand.id === 'union-coop' ? (dataset.preparedImport?.postMetrics.map((row) => row.publishedAtDubai.slice(0, 10)) ?? []) : []),
      ...(brand.id==='union-coop'?verifiedDates:[]),
      ...getSouqTop3().filter(r=>r.brand===brand.label).map(r=>`${r.period}-01`),
    ].filter((date) => /^20\d{2}-\d{2}-\d{2}$/.test(date)).sort();
    const yearMonths = new Map<number, Set<number>>();
    for (const date of brandDates) {
      const year = Number(date.slice(0, 4));
      const month = Number(date.slice(5, 7));
      if (month < 1 || month > 12) continue;
      if (!yearMonths.has(year)) yearMonths.set(year, new Set());
      yearMonths.get(year)?.add(month);
    }
    const optionsForBrand: CreativeOptions['years'] = [...yearMonths.entries()]
      .sort(([a], [b]) => b - a)
      .map(([year, months]) => ({
        year,
        months: [
          { month: 0, label: 'All months', partial: false, coverageEnd: brandDates.at(-1) ?? '' },
          ...[...months].sort((a, b) => a - b).map((month) => {
            const lastDate = latestDateInPeriod(brandDates, year, month);
            const day = Number(lastDate.slice(8, 10));
            // The prepared Union Coop workbook explicitly flags partial months.
            // The last published post date is not evidence that a reporting month was partial.
            const approvedBenchmark = brand.id === 'union-coop'
              ? dataset.preparedImport?.monthlyBenchmarks?.find((row) => row.year === year && row.month === month)
              : undefined;
            return {
              month,
              label: new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 1, 1))),
              partial: approvedBenchmark ? approvedBenchmark.partial : day < new Date(Date.UTC(year, month, 0)).getUTCDate(),
              coverageEnd: lastDate,
            };
          }),
        ],
      }));
    // Keep uncovered brands selectable, but do not imply that they have data.
    brandYears[brand.id] = optionsForBrand.length ? optionsForBrand : [{
      year: latestYear?.year ?? 2026,
      months: [{ month: 0, label: 'All months (no verified data)', partial: false, coverageEnd: '' }],
    }];
  }
  return {
    years,
    brandYears,
    brands: creativeBrands.map((brand) => ({
      id: brand.id,
      label: brand.label,
      clientId: brand.id.startsWith("souq-")?"souqs":brand.id,
      clientLabel: brand.id.startsWith("souq-")?"Souqs":brand.label,
      postLevelAvailable: brand.postLevelAvailable,
      paidPostLevelAvailable: brand.paidPostLevelAvailable,
      accountLevelAvailable: brand.accountLevelAvailable,
    })),
    defaultSelection: latestYear && defaultMonth ? { year: latestYear.year, month: defaultMonth.month, brand: 'union-coop' } : null,
    timezone: CREATIVE_TIMEZONE,
  };
}


/** Source-backed, like-for-like monthly KPI series. No extrapolation or missing-month zeros. */
function buildPreparedMonthlyKpis(prepared: PreparedCreativeImport | null, year: number): CreativeMonthlyKpi[] {
  if (!prepared) return [];
  const periods = new Map<number, typeof prepared.postMetrics>();
  for (const post of prepared.postMetrics) {
    if (post.year !== year || post.month < 1 || post.month > 12) continue;
    periods.set(post.month, [...(periods.get(post.month) ?? []), post]);
  }
  return [...periods.entries()].sort(([a], [b]) => a - b).map(([month, posts]) => {
    const benchmark = prepared.monthlyBenchmarks.find((item) => item.year === year && item.month === month);
    const top = prepared.monthlyTopPosts.find((item) => item.year === year && item.month === month && item.rank === 1);
    const cuts = prepared.creativeCuts.filter((item) => item.year === year && item.month === month);
    const giveaway = cuts.find((item) => item.cut.toLowerCase() === 'giveaway' && item.value.toLowerCase() === 'giveaway');
    const nonGiveaway = cuts.find((item) => item.cut.toLowerCase() === 'giveaway' && item.value.toLowerCase().includes('non'));
    const reach = posts.reduce((total, post) => total + post.reach, 0);
    const views = posts.reduce((total, post) => total + post.views, 0);
    const actions = posts.reduce((total, post) => total + post.activeActions, 0);
    return {
      year, month,
      publishedOutput: benchmark?.publishedOutput ?? null,
      stories: benchmark?.stories ?? null,
      partial: benchmark?.partial ?? false,
      posts: posts.filter((post) => post.eligibleForRanking && post.postType.toLowerCase() === 'post').length,
      reels: posts.filter((post) => post.eligibleForRanking && post.postType.toLowerCase() === 'reel').length,
      reach, views, actions,
      activeEngagementRate: reach > 0 ? actions / reach : null,
      frequency: reach > 0 ? views / reach : null,
      medianEngagementRate: benchmark?.medianActiveEngagementRate ?? null,
      medianFrequency: benchmark?.medianFrequency ?? null,
      bestEngagementRate: top?.activeEngagementRate ?? null,
      giveawayShare: giveaway?.shareOfTotalActions ?? null,
      nonGiveawayMedian: nonGiveaway?.medianActiveEngagementRate ?? null,
      follows: posts.reduce((total, post) => total + post.followsFromPost, 0),
    };
  });
}

export function getCreativeDashboard(filter: CreativeFilter): CreativeDashboard {
  const options = getCreativeOptions();
  const defaults = options.defaultSelection;
  if (!defaults) throw new Error('No dated Creative source data is available.');
  const selected = {
    year: filter.year ?? defaults.year,
    month: filter.month ?? defaults.month,
    brand: filter.brand ?? defaults.brand,
  };
  const brand = creativeBrands.find((candidate) => candidate.id === selected.brand) ?? creativeBrands[0];
  const dataset = sourceDataset();
  const brandPeriods = options.brandYears?.[selected.brand] ?? options.years;
  const period = brandPeriods.find((entry) => entry.year === selected.year)?.months.find((month) => month.month === selected.month);
  const filteredPosts = dataset.posts.filter((post) =>
    post.brandId === brand.id && post.year === selected.year && (selected.month === 0 || post.month === selected.month));
  const organic = calculateOrganic(filteredPosts);
  const prepared = brand.id === 'union-coop' ? dataset.preparedImport : null;
  const preparedById = new Map(prepared?.postMetrics.map((row) => [row.postId, row]) ?? []);
  const joinedPosts = organic.posts.map((post) => {
    const supplied = preparedById.get(post.postId);
    return supplied ? {
      ...post,
      giveaway: supplied.giveaway,
      language: supplied.language,
      day: supplied.day,
      timeSlot: supplied.timeSlot,
      theme: supplied.theme,
      eligibleForRanking: supplied.eligibleForRanking,
      band: supplied.band,
    } : post;
  });
  const preparedPeriodPosts: CreativePostView[] = (prepared?.postMetrics.filter((row) => row.year === selected.year && (selected.month === 0 || row.month === selected.month)) ?? []).map((row) => ({
    brandId: 'union-coop', brand: 'Union Coop', account: 'Union Coop Instagram', platform: 'instagram', postId: row.postId,
    publishedAt: row.publishedAtDubai.replace(' ', 'T'), year: row.year, month: row.month, postType: row.postType,
    caption: row.caption, postUrl: row.postUrl, imageUrl: row.thumbnail ?? null, reach: row.reach, views: row.views,
    shares: null, saves: null, comments: null, reactions: null, averageWatchTimeSeconds: null,
    storyExits: null, storyTapsBack: null, storyTapsForward: null, sourceFile: row.sourceFile,
    sourceKind: 'selected-post-extract', reportingPeriodStart: '2026-01-01', reportingPeriodEnd: '2026-09-22',
    activeActions: row.activeActions, activeEngagementRate: row.activeEngagementRate, frequency: row.frequency,
    attentionBasis: 'frequency', attentionValue: row.frequency, giveaway: row.giveaway, language: row.language,
    day: row.day, timeSlot: row.timeSlot, theme: row.theme, eligibleForRanking: row.eligibleForRanking, band: row.band,
  }));
  const rankedPosts = (prepared ? preparedPeriodPosts : joinedPosts)
    .filter((post) => prepared ? post.eligibleForRanking === true : true)
    .sort((left, right) => right.activeEngagementRate - left.activeEngagementRate);
  const filteredAccountRows = dataset.accountDailyMetrics.filter((row) =>
    row.brandId === brand.id && row.year === selected.year && (selected.month === 0 || row.month === selected.month));
  const accountDailyMetrics = summarizeAccountMetrics(filteredAccountRows);
  const accountSummaries = dataset.accountSummarySections.filter((section) => section.brandId === brand.id);
  const accountLevelAvailable = brand.accountLevelAvailable && (accountDailyMetrics.length > 0 || accountSummaries.length > 0);
  const available = brand.postLevelAvailable && (organic.eligiblePostCount > 0 || preparedPeriodPosts.length > 0);
  // Keep the label available even when the literal brand union is exhaustively narrowed.
  const brandLabel = brand.label;
  const unavailableMessage = brand.postLevelAvailable
    ? `No eligible Instagram Posts or Reels were published for ${brand.label} in the selected period.`
    : brand.accountLevelAvailable
      ? `${brand.label} supplies daily account observations only. Post-level reach, shares, saves, comments, captions, and links are required for this gallery and its calculations.`
      : brand.id === 'souq-al-haraj' || brand.id === 'souq-al-jubail'
        ? `AWAITING · No Creative export identified as ${brand.label} is supplied. Existing Souq CSVs are labelled Souq Al Bahar and Souq Al Jubair. These sources cannot be reassigned to ${brand.label} without approved identity confirmation.`
        : `${brandLabel}: no approved post-level import supplied. Source identity must be verified before publishing metrics.`;
  const paidScopeSupported = brand.paidPostLevelAvailable
    && selected.year === Number(paidMetaSource.reportingPeriodStart.slice(0, 4))
    && selected.month === 0;
  const paidRecords = paidScopeSupported ? dataset.paidPosts.filter((post) => post.brandId === brand.id) : [];
  const paid = calculatePaidCreative(paidRecords);
  const paidAvailable = paidScopeSupported && paid.detailRecordCount > 0;
  const paidMessage = paidAvailable
    ? `Five paid post records are available for the whole ${paidMetaSource.reportingPeriodStart} to ${paidMetaSource.reportingPeriodEnd} export. The account summary reports ${dataset.paidAudit.accountPaidPostCount ?? 'N/A'} paid posts, so this is a subset.`
    : brand.paidPostLevelAvailable
      ? `Paid detail is available only for the whole ${paidMetaSource.reportingPeriodStart} to ${paidMetaSource.reportingPeriodEnd} export. Select All months; cumulative paid metrics are not assigned to publication months.`
      : `Data not available. No paid post-detail export is configured for ${brand.label}.`;
  const periodLabel = selected.month === 0
    ? `All months ${selected.year}`
    : `${new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(selected.year, selected.month - 1, 1)))} ${selected.year}`;
  const selectedBenchmark = prepared?.monthlyBenchmarks.find((row) => row.year === selected.year && row.month === selected.month) ?? null;
  const selectedTopPosts = prepared?.monthlyTopPosts.filter((row) => row.year === selected.year && row.month === selected.month).sort((left, right) => left.rank - right.rank) ?? [];
  const selectedCuts = prepared?.creativeCuts.filter((row) => row.year === selected.year && row.month === selected.month) ?? [];
  const rawById = new Map(dataset.posts.filter((post) => post.brandId === brand.id).map((post) => [post.postId, post]));
  const topPostViews = selectedTopPosts.map((post) => {
    const raw = rawById.get(post.postId);
    const supplied = preparedById.get(post.postId);
    return {
      ...post,
      postUrl: supplied?.postUrl ?? raw?.postUrl ?? null,
      imageUrl: post.thumbnail ?? supplied?.thumbnail ?? raw?.imageUrl ?? null,
      matchedPost: Boolean(raw || supplied),
    };
  });
  const preparedAvailable = Boolean(prepared && selectedBenchmark && (selected.month === 0 || topPostViews.length));

  return {
    filter: selected,
    verifiedOctober: brand.id==='union-coop'&&selected.month?getVerifiedOctober(selected.year,selected.month):null,
    souqTop3:getSouqTop3().filter(r=>r.brand===brand.label&&r.period===`${selected.year}-${String(selected.month).padStart(2,'0')}`),
    periodLabel,
    partial: period?.partial ?? (prepared?.monthlyBenchmarks.some((row) => row.year === selected.year && row.month === selected.month && row.partial) ?? false),
    timezone: CREATIVE_TIMEZONE,
    sourceLabel: prepared ? 'Uploaded Buffer and Meta exports plus prepared Union Coop Creative workbook' : 'Uploaded Buffer and Meta CSV exports',
    scoringMode: creativeScoringMode,
    creativeScore: null,
    brand: {
      id: brand.id,
      label: brand.label,
      clientId: brand.id.startsWith("souq-")?"souqs":brand.id,
      clientLabel: brand.id.startsWith("souq-")?"Souqs":brand.label,
      account: brand.account,
      postLevelAvailable: brand.postLevelAvailable,
      paidPostLevelAvailable: brand.paidPostLevelAvailable,
      accountLevelAvailable: brand.accountLevelAvailable,
    },
    accountLevel: {
      available: accountLevelAvailable,
      message: accountLevelAvailable
        ? null
        : brand.accountLevelAvailable
          ? `No account-level observations are available for ${brand.label} in the selected period.`
          : `No separate account-level summary export is configured for ${brand.label}.`,
      dailyMetrics: accountDailyMetrics,
      monthlyMetrics: Array.from({length:12},(_,i)=>i+1).flatMap(month=>
        summarizeAccountMetrics(dataset.accountDailyMetrics.filter(row=>row.brandId===brand.id&&row.year===selected.year&&row.month===month))
          .map(metric=>({...metric,month,complete:metric.observedDays===new Date(Date.UTC(selected.year,month,0)).getUTCDate()}))),
      wholePeriodSummaries: accountSummaries,
      audit: dataset.accountAudit,
    },
    organic: {
      available,
      availabilityMessage: available ? null : unavailableMessage,
      label: 'Organic + boosted combined',
      eligiblePostCount: available ? organic.eligiblePostCount : 0,
      summedPostReach: available ? organic.summedPostReach : null,
      totalViews: available ? organic.totalViews : null,
      activeActions: available ? organic.activeActions : null,
      activeEngagementRate: available ? organic.activeEngagementRate : null,
      frequency: available ? organic.frequency : null,
      watchTimeCoverage: available ? organic.watchTimeCoverage : { populatedReels: 0, totalReels: 0 },
      score: {
        overall: null,
        attention: null,
        activeEngagement: null,
        provisional: false,
      },
      posts: available ? rankedPosts : [],
      preparedInsights: {
        available: preparedAvailable,
        message: preparedAvailable
          ? null
          : brand.id !== 'union-coop'
            ? 'Data not available. Prepared monthly benchmarks and Why it worked analysis are supplied only for Union Coop.'
            : 'Data not available for the selected period in the prepared Union Coop workbook.',
        sourceFile: prepared?.sourceFile ?? null,
        typical: selectedBenchmark,
        best: topPostViews[0] ?? null,
        topPosts: topPostViews,
        trend: prepared?.monthlyBenchmarks.filter((row) => row.year === selected.year).sort((left, right) => left.month - right.month) ?? [],
        monthlyKpis: buildPreparedMonthlyKpis(prepared, selected.year),
        cuts: selectedCuts,
        unmatchedPostIds: topPostViews.filter((row) => !row.matchedPost).map((row) => row.postId),
        rankingFloor: 'reach >= 500',
      },
    },
    paid: {
      available: paidAvailable,
      message: paidMessage,
      meta: {
        available: paidAvailable,
        message: paidMessage,
        reportingPeriodStart: paidAvailable ? paidMetaSource.reportingPeriodStart : null,
        reportingPeriodEnd: paidAvailable ? paidMetaSource.reportingPeriodEnd : null,
        reportingPeriodLabel: paidAvailable ? '1 January to 1 October 2026 (whole export)' : null,
        detailRecordCount: paid.detailRecordCount,
        accountPaidPostCount: dataset.paidAudit.accountPaidPostCount,
        coverageLabel: paidAvailable
          ? `${paid.detailRecordCount} detailed records of ${dataset.paidAudit.accountPaidPostCount ?? 'N/A'} paid posts in the account summary`
          : null,
        accountSummary: dataset.paidSummary,
        totalPaidClicks: paid.totalPaidClicks,
        totalPaidImpressions: paid.totalPaidImpressions,
        totalPaidReach: paid.totalPaidReach,
        totalPaidComments: paid.totalPaidComments,
        totalSpendAed: paid.totalSpendAed,
        paidCtr: paid.paidCtr,
        score: {
          overall: null,
          attention: null,
          activeEngagement: null,
          provisional: false,
        },
        records: paid.records,
        videos: paid.videos,
        statics: paid.statics,
        audit: dataset.paidAudit,
      },
      googleShopping: { available: false, message: 'Data not available. Product ID, image, clicks, and impressions are required.' },
    },
    sourceAudit: dataset.audit,
  };
}

function summarizeAccountMetrics(rows: CreativeSourceDataset['accountDailyMetrics']): CreativeAccountMetricSummary[] {
  const groups = new Map<string, typeof rows>();
  for (const row of rows) {
    const key = `${row.platform}:${row.metric}`;
    const current = groups.get(key) ?? [];
    current.push(row);
    groups.set(key, current);
  }
  const nonAdditive = new Set(['reach', 'viewers']);
  const metricOrder = ['views', 'viewers', 'reach', 'contentInteractions', 'follows', 'followersTotal', 'visits', 'linkClicks'];
  return [...groups.values()].map((group) => {
    const first = group[0];
    if (!first) throw new Error('Account metric group was unexpectedly empty.');
    const dates = group.map((row) => row.date).sort();
    const useAverage = nonAdditive.has(first.metric);
    const stock = first.metric === 'followersTotal';
    // A daily follower total is a stock; use the latest observed value.
    const latest = [...group].sort((a,b)=>a.date.localeCompare(b.date)).at(-1);
    const total = group.reduce((sum, row) => sum + row.value, 0);
    return {
      platform: first.platform,
      metric: first.metric,
      label: useAverage ? `Average daily ${first.metricLabel.toLowerCase()}` : first.metricLabel,
      aggregation: stock ? 'last-observation' : useAverage ? 'daily-average-and-peak' : 'sum',
      value: stock ? (latest?.value ?? null) : useAverage ? total / group.length : total,
      peak: useAverage ? Math.max(...group.map((row) => row.value)) : null,
      observedDays: new Set(dates).size,
      periodStart: dates[0] ?? null,
      periodEnd: dates.at(-1) ?? null,
      sourceFiles: [...new Set(group.map((row) => row.sourceFile))],
      note: stock ? "Latest observed follower stock, not the sum of daily follower totals." : useAverage
        ? `${first.metricLabel} is shown as a daily average and peak. Daily values are not summed or labelled as unique monthly audience.`
        : `Sum of supplied daily ${first.metricLabel.toLowerCase()} observations. Missing dates are not converted to zero.`,
    } satisfies CreativeAccountMetricSummary;
  }).sort((left, right) => left.platform.localeCompare(right.platform) || metricOrder.indexOf(left.metric) - metricOrder.indexOf(right.metric));
}

function latestDateInPeriod(dates: string[], year: number, month: number): string {
  const prefix = `${year}-${String(month).padStart(2, '0')}`;
  return dates.filter((date) => date.startsWith(prefix)).at(-1) ?? '';
}
