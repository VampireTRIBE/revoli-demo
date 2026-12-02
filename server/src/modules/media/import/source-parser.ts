import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import XLSX from 'xlsx';
import type {
  CampaignRecord,
  MediaDataset,
  MediaPeriod,
  OrganicRecord,
  PlatformRecord,
  SiteRecord,
} from '../types/media.types.js';
import { periodFromMonthName, parsePeriod } from '../utils/period-utils.js';
import { numberValue, optionalNumber, text, value, type SheetRow } from '../utils/value-utils.js';
import { reconcileImport } from './reconciliation.js';

interface WorkbookSource {
  path: string;
  name: string;
  workbook: XLSX.WorkBook;
}

function rows(workbook: XLSX.WorkBook, sheetName: string, range = 0): SheetRow[] {
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) return [];
  return XLSX.utils.sheet_to_json<SheetRow>(sheet, { defval: null, raw: true, range });
}

function findSource(sources: WorkbookSource[], sheetName: string): WorkbookSource | undefined {
  return sources.find((source) => source.workbook.SheetNames.includes(sheetName));
}

function sourceBatchId(paths: string[]): string {
  const hash = createHash('sha256');
  for (const path of paths.sort()) hash.update(readFileSync(path));
  return `src-${hash.digest('hex').slice(0, 16)}`;
}

export function parseMediaSources(paths: string[]): MediaDataset {
  const sources = paths.map((path) => ({ path, name: basename(path), workbook: XLSX.readFile(path, { cellDates: true }) }));
  const batchId = sourceBatchId(paths);
  const warnings: string[] = [];

  const siteSource = findSource(sources, 'Reconciliation');
  const periods = siteSource ? parsePeriods(siteSource.workbook) : [];
  for (const source of sources) for (const sheet of ['Brand x Month','Brand x Month (spend)']) for (const row of rows(source.workbook,sheet)) {
    const period = parsePeriod(text(value(row,'Month')));
    if (period && !periods.some(p=>p.periodKey===period.periodKey)) periods.push(period);
  }
  periods.sort((a,b)=>a.periodKey.localeCompare(b.periodKey));
  if (!siteSource) warnings.push('Reconciled site workbook was not detected.');
  if (periods.length === 0) warnings.push('No reporting periods were detected.');

  const site = siteSource ? parseSite(siteSource, periods, batchId) : [];
  const googleSource = findSource(sources, 'Google Campaign Map') ?? sources.find(s=>s.workbook.SheetNames.includes('Brand x Month')&&/google/i.test(s.name));
  const metaSource = findSource(sources, 'Meta Campaign Brand Map') ?? sources.find(s=>s.workbook.SheetNames.includes('Brand x Month (spend)'));
  const organicSource = sources.find((source) => source.name.toLowerCase().includes('organic-brand-demand'));
  const platforms = [
    ...(googleSource ? parseGooglePlatform(googleSource, periods, batchId) : []),
    ...(metaSource ? parseMetaPlatform(metaSource, periods, batchId) : []),
  ];
  if (!googleSource) warnings.push('Google media workbook was not detected.');
  if (!metaSource) warnings.push('Meta media workbook was not detected.');
  warnings.push('Combined Rivoli Group + Hour Choice Meta export was not received. Meta coverage is limited to the configured Rivoli Group source.');

  const campaignSource=findSource(sources,'Campaign Brand Map');
  const campaigns = [
    ...(campaignSource ? parseGoogleCampaigns(campaignSource, periods, batchId) : []),
    ...(metaSource ? parseMetaCampaigns(metaSource, periods, platforms.filter((row) => row.platform === 'Meta Ads'), batchId) : []),
  ];
  const approvedCampaigns = applyApprovedCampaignMetadata(campaigns, sources);
  const organic = organicSource ? parseOrganic(organicSource, periods, batchId) : [];
  if (!organicSource) warnings.push('Organic demand workbook was not detected.');

  const dataset: MediaDataset = {
    periods,
    platforms,
    site,
    campaigns: approvedCampaigns,
    organic,
    sourceFiles: sources.map((source) => source.name),
    warnings,
  };
  const controlWarnings = reconcileImport(paths, dataset)
    .filter((check) => !check.passed && check.severity === 'WARNING')
    .map((check) =>
      `${check.name} differs from the detailed monthly sheets by ${check.difference.toFixed(2)}.`);
  dataset.warnings = [...new Set([...dataset.warnings, ...controlWarnings])];
  return dataset;
}

function parsePeriods(workbook: XLSX.WorkBook): MediaPeriod[] {
  const result: MediaPeriod[] = [];
  for (const sheetName of workbook.SheetNames) {
    if (!/^[A-Z][a-z]{2} 20\d{2}$/.test(sheetName)) continue;
    const firstRows = rows(workbook, sheetName).slice(0, 3);
    const note = firstRows.map((row) => Object.values(row).map(text).join(' ')).join(' ');
    const period = parsePeriod(sheetName, /partial/i.test(note));
    if (period) result.push(period);
  }
  return result.sort((a, b) => a.periodKey.localeCompare(b.periodKey));
}

function parseSite(source: WorkbookSource, periods: MediaPeriod[], batchId: string): SiteRecord[] {
  const result: SiteRecord[] = [];
  for (const period of periods) {
    const data = rows(source.workbook, `${period.monthLabel.slice(0, 3)} ${period.year}`, 4);
    data.forEach((row, index) => {
      const brand = text(value(row, 'Final canonical brand'));
      if (!brand || brand === 'TOTAL') return;
      result.push({
        ...period,
        batchId,
        sourceFile: source.name,
        sourceSheet: `${period.monthLabel.slice(0, 3)} ${period.year}`,
        sourceRow: index + 6,
        brand,
        segment: text(value(row, 'Final segment')),
        mappingStatus: text(value(row, 'Mapping status')),
        itemsViewed: numberValue(value(row, 'Items viewed')),
        itemsAddedToCart: numberValue(value(row, 'Items added to cart')),
        itemsPurchased: numberValue(value(row, 'Items purchased')),
        revenue: numberValue(value(row, 'Item revenue (AED)')),
      });
    });
  }
  return result;
}

function parseGooglePlatform(source: WorkbookSource, periods: MediaPeriod[], batchId: string): PlatformRecord[] {
  const result = rows(source.workbook, 'Brand x Month').flatMap((row, index) => {
    const period = parsePeriod(text(value(row, 'Month')), /^(yes|true|partial)$/i.test(text(value(row,'Partial','Is partial period'))));
    if (!period || !periods.some((item) => item.periodKey === period.periodKey)) return [];
    const known = period.isPartialPeriod?period:periods.find((item) => item.periodKey === period.periodKey) ?? period;
    return [{
      ...known,
      batchId,
      sourceFile: source.name,
      sourceSheet: 'Brand x Month',
      sourceRow: index + 2,
      platform: 'Google Ads' as const,
      account: 'Google' as const,
      fullMonthVerified: !known.isPartialPeriod && /^yes$/i.test(text(value(row,'Full month verified'))),
      brand: text(value(row, 'Brand / rollup')),
      segment: text(value(row, 'Segment')),
      spend: numberValue(value(row, 'Spend (AED)')),
      claims: numberValue(value(row, 'Conversions')),
      impressions: numberValue(value(row, 'Impressions')),
      interactions: numberValue(value(row, 'Interactions')),
    }];
  });
  return [...result, ...parseZeroActivityPeriods(source, 'Stage x Month (AED)', periods, result, 'Google Ads', batchId)];

}

function parseMetaPlatform(source: WorkbookSource, periods: MediaPeriod[], batchId: string): PlatformRecord[] {
  const result = rows(source.workbook, 'Brand x Month (spend)').flatMap((row, index) => {
    const period = parsePeriod(text(value(row, 'Month')), /^(yes|true|partial)$/i.test(text(value(row,'Partial','Is partial period'))));
    if (!period || !periods.some((item) => item.periodKey === period.periodKey)) return [];
    const known = period.isPartialPeriod?period:periods.find((item) => item.periodKey === period.periodKey) ?? period;
    return [{
      ...known,
      batchId,
      sourceFile: source.name,
      sourceSheet: 'Brand x Month (spend)',
      sourceRow: index + 2,
      platform: 'Meta Ads' as const,
      account: text(value(row,'Account'))==='Hour Choice' ? 'Hour Choice' as const : text(value(row,'Account'))==='Rivoli Group' ? 'Rivoli Group' as const : undefined,
      fullMonthVerified: !known.isPartialPeriod && /^yes$/i.test(text(value(row,'Full month verified'))),
      brand: text(value(row, 'Brand')),
      segment: text(value(row, 'Segment')),
      spend: numberValue(value(row, 'Spend (AED)')),
      claims: numberValue(value(row, 'Platform-claimed purchases')),
      impressions: numberValue(value(row, 'Impressions')),
      clicks: numberValue(value(row, 'Link clicks')),
    }];
  });
  return [...result, ...parseZeroActivityPeriods(source, 'Stage x Month (spend AED)', periods, result, 'Meta Ads', batchId)];
}
function parseZeroActivityPeriods(
  source: WorkbookSource,
  stageSheetName: string,
  periods: MediaPeriod[],
  parsedRows: PlatformRecord[],
  platform: PlatformRecord['platform'],
  batchId: string,
): PlatformRecord[] {
  const stageRows = rows(source.workbook, stageSheetName);

  return periods.flatMap((period) => {
    if (parsedRows.some((row) => row.periodKey === period.periodKey)) return [];

    const monthColumn = `${period.monthLabel.slice(0, 3)} ${period.year}`;
    const sourceValues = stageRows
      .map((row) => value(row, monthColumn))
      .filter((entry) => entry !== undefined && entry !== null && text(entry) !== '');

    if (!sourceValues.length) return [];

    const spend = sourceValues.reduce<number>((total, entry) => total + numberValue(entry), 0);
    if (spend !== 0) return [];

    return [{
      ...period,
      batchId,
      sourceFile: source.name,
      sourceSheet: stageSheetName,
      sourceRow: 2,
      platform,
      brand: '',
      segment: '',
      spend: 0,
      claims: 0,
      impressions: 0,
      interactions: 0,
      clicks: 0,
    }];
  });
}


/** Only serve approved image filenames that physically exist inside the media asset root. */
function approvedCampaignImage(raw:unknown):string|null {
  const image=text(raw);
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_.-]*\.(png|jpe?g|webp)$/i.test(image)) return null;
  const roots=[resolve(process.cwd(),'server/data/media-campaign-assets'),resolve(process.cwd(),'data/media-campaign-assets')];
  return roots.some((root)=>existsSync(resolve(root,image))) ? image : null;
}

function parseGoogleCampaigns(source: WorkbookSource, periods: MediaPeriod[], batchId: string): CampaignRecord[] {
  return rows(source.workbook, 'Campaign Brand Map', 4).flatMap((row, index) => {
    const period = periodFromMonthName(text(value(row, 'Month')), periods);
    const campaign = text(value(row, 'Campaign'));
    if (!period || !campaign) return [];
    return [{
      batchId,
      sourceFile: source.name,
      sourceSheet: 'Campaign Brand Map',
      sourceRow: index + 6,
      year: period.year,
      month: period.month,
      periodKey: period.periodKey,
      platform: 'Google Ads' as const,
      campaign,
      brand: text(value(row, 'Canonical brand(s) for tech')),
      brandScope: text(value(row, 'Brand scope')),
      segment: text(value(row, 'Final segment(s)')),
      stage: text(value(row, 'Campaign type')),
      campaignType: text(value(row, 'Campaign type')),
      objective: verifiedObjective(value(row, 'Objective')),
      objectiveSource: verifiedObjective(value(row, 'Objective')) ? `${source.name} / Campaign Brand Map / Objective` : null,
      shortName: text(value(row,'Short name','Short campaign name'))||null,
      thumbnailFile: approvedCampaignImage(value(row,'Thumbnail file','Thumbnail filename')),
      mappingSource: text(value(row, 'Validation')),
      confidence: text(value(row, 'Mapping confidence')),
      spend: numberValue(value(row, 'Cost (AED)')),
      claims: optionalNumber(value(row, 'Conversions')) ?? undefined,
      impressions: optionalNumber(value(row, 'Impressions')) ?? undefined,
      interactions: optionalNumber(value(row, 'Interactions')) ?? undefined,
      clicks: optionalNumber(value(row, 'Clicks')) ?? undefined,
      views: optionalNumber(value(row, 'Video views', 'Views')) ?? undefined,
    }];
  });
}

function parseMetaCampaigns(source: WorkbookSource, _periods: MediaPeriod[], _platformRows: PlatformRecord[], batchId: string): CampaignRecord[] {
  const templates = rows(source.workbook, 'Meta Campaign Brand Map').flatMap((row, index) => {
    const campaign = text(value(row, 'Campaign'));
    const nineMonthSpend = optionalNumber(value(row, 'Spend 9-mo (AED)'));
    // Loader spec explicitly retains zero-spend (ended) campaigns. Missing spend is not zero.
    if (!campaign || nineMonthSpend === null || nineMonthSpend < 0) return [];
    return [{
      batchId,
      sourceFile: source.name,
      sourceSheet: 'Meta Campaign Brand Map',
      sourceRow: index + 2,
      platform: 'Meta Ads' as const,
      campaign,
      brand: text(value(row, 'Canonical brand')),
      brandScope: text(value(row, 'Brand scope')),
      segment: text(value(row, 'Final segment')),
      stage: text(value(row, 'Stage')),
      campaignType: text(value(row, 'Stage')),
      objective: verifiedObjective(value(row, 'Objective')) ?? metaStageObjective(value(row, 'Stage')),
      objectiveSource: verifiedObjective(value(row, 'Objective')) ? `${source.name} / Meta Campaign Brand Map / Objective` : metaStageObjective(value(row, 'Stage')) ? `${source.name} / Meta Campaign Brand Map / Stage (loader spec)` : null,
      shortName: text(value(row,'Short name','Short campaign name'))||null,
      thumbnailFile: approvedCampaignImage(value(row,'Thumbnail file','Thumbnail filename')),
      mappingSource: text(value(row, 'Note')) || 'T31N naming map',
      confidence: text(value(row, 'Confidence')),
      spend: nineMonthSpend,
      claims: optionalNumber(value(row, 'Conversions', 'Purchases')) ?? undefined,
      impressions: optionalNumber(value(row, 'Impressions')) ?? undefined,
      clicks: optionalNumber(value(row, 'Link clicks')) ?? undefined,
      views: optionalNumber(value(row, 'Video views', 'Views')) ?? undefined,
    }];
  });

  return templates.map((template) => ({
    ...template,
    year: 2026,
    calculationBasis: 'Supplied nine-month Meta campaign spend only. No monthly campaign activity, impressions, clicks, conversions, or conversion value is assigned.',
  }));
}

function parseOrganic(source: WorkbookSource, periods: MediaPeriod[], batchId: string): OrganicRecord[] {
  const brandRows: OrganicRecord[] = rows(source.workbook, 'Brand x Month').flatMap((row, index) => {
    const period = parsePeriod(text(value(row, 'Month')));
    if (!period) return [];
    const known = periods.find((item) => item.periodKey === period.periodKey);
    if (!known) return [];
    return [{
      ...known,
      batchId,
      sourceFile: source.name,
      sourceSheet: 'Brand x Month',
      sourceRow: index + 2,
      brand: text(value(row, 'Brand')),
      segment: text(value(row, 'Segment')),
      organicClicks: numberValue(value(row, 'Organic clicks')),
      organicImpressions: numberValue(value(row, 'Impressions')),
      averagePosition: optionalNumber(value(row, 'Avg position (impr-weighted)')),
    }];
  });
  const marketRows = rows(source.workbook, 'Market x Month (clicks)');
  const byMarket: OrganicRecord[] = [];
  marketRows.forEach((row, index) => {
    const market = text(value(row, 'Market'));
    if (!market || market.startsWith('Note:')) return;
    for (const period of periods) {
      const monthKey = `${period.monthLabel.slice(0, 3)} ${period.year}`;
      const clicks = value(row, monthKey);
      if (clicks === undefined) continue;
      byMarket.push({
        ...period,
        batchId,
        sourceFile: source.name,
        sourceSheet: 'Market x Month (clicks)',
        sourceRow: index + 2,
        brand: 'All site',
        segment: 'All segments',
        market,
        organicClicks: numberValue(clicks),
        organicImpressions: 0,
        averagePosition: null,
      });
    }
  });
  return [...brandRows, ...byMarket];
}

/** The optional Campaign Metadata sheet must explicitly match source platform and full name. */
function applyApprovedCampaignMetadata(campaigns: CampaignRecord[], sources: WorkbookSource[]): CampaignRecord[] {
  const metadataSource = sources.find((source)=>source.workbook.SheetNames.includes('Campaign Metadata'));
  if (!metadataSource) return campaigns;
  const byIdentity = new Map<string, {objective: CampaignRecord['objective']; shortName:string|null; thumbnailFile:string|null}>();
  for (const row of rows(metadataSource.workbook,'Campaign Metadata')) {
    const campaign=text(value(row,'Campaign','Full campaign name'));
    const rawPlatform=text(value(row,'Platform')).toLowerCase();
    const platform=['google ads','google'].includes(rawPlatform)?'Google Ads':
      ['meta ads','meta'].includes(rawPlatform)?'Meta Ads':'';
    const objective=verifiedObjective(value(row,'Objective'));
    const name=text(value(row,'Short name','Short Name'));
    const image=value(row,'Thumbnail file','Thumbnail filename');
    if (!campaign || !['Google Ads','Meta Ads'].includes(platform)) continue;
    // Original source imagery only. Never substitute stock assets or external URLs.
    const safeImage=approvedCampaignImage(image);
    byIdentity.set(`${platform}\n${campaign}`, {objective,shortName:name||null,thumbnailFile:safeImage});
  }
  return campaigns.map((campaign)=>{
    const verified=byIdentity.get(`${campaign.platform}\n${campaign.campaign}`);
    return verified ? {...campaign, objective:verified.objective??campaign.objective, shortName:verified.shortName??campaign.shortName,
      thumbnailFile:verified.thumbnailFile??campaign.thumbnailFile, objectiveSource:verified.objective ? `${metadataSource.name} / Campaign Metadata / Objective` : campaign.objectiveSource, mappingSource: verified.objective ? `${metadataSource.name} / Campaign Metadata` : campaign.mappingSource} : campaign;
  });
}

/** Exact Meta stage mapping authorized by the source workbook loader spec. */
function metaStageObjective(raw:unknown): CampaignRecord['objective'] {
  const stage=String(raw??'').trim().toLowerCase();
  if(stage==='drive to site (traffic)')return 'Traffic';
  if(stage==='build (reach/awareness)')return 'Awareness';
  return null;
}
function verifiedObjective(raw: unknown): CampaignRecord['objective'] {
  const label = String(raw ?? '').trim().toLowerCase();
  if (label === 'conversion') return 'Conversion';
  if (label === 'traffic') return 'Traffic';
  if (label === 'awareness') return 'Awareness';
  return null;
}
