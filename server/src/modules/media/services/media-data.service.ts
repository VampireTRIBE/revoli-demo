import { importedData } from '../../../config/imported-data.js';
import { existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseMediaSources } from '../import/source-parser.js';
import { readDataset } from '../repositories/media.repository.js';
import type { MediaDataset, MediaFilter } from '../types/media.types.js';

let sourceCache: MediaDataset | null = null;

function sourceDirectory(): string {
  const candidates = [
    resolve(process.cwd(), 'spreadsheets data/media/rivoli'),
    resolve(process.cwd(), '../spreadsheets data/media/rivoli'),
  ];
  const found = candidates.find((candidate) => existsSync(candidate));
  if (!found) throw new Error(`Source data directory not found. Checked: ${candidates.join(', ')}`);
  return found;
}

export function sourceDataset(): MediaDataset {
  return importedData('media',parseBundledMedia);
}

function parseBundledMedia(): MediaDataset {
  if (sourceCache) return sourceCache;
  const directory = sourceDirectory();
  const paths = readdirSync(directory)
    .filter((name) => !name.startsWith('~$') && name.toLowerCase().endsWith('.xlsx'))
    .map((name) => resolve(directory, name));
  sourceCache = parseMediaSources(paths);
  console.info(`[media] loaded ${paths.length} source workbooks (${sourceCache.periods.length} periods)`);
  return sourceCache;
}

export async function mediaDataset(filter: MediaFilter = {}): Promise<MediaDataset> {
  const periodFilter: MediaFilter = { year: filter.year, month: filter.month };
  const databaseDataset = await readDataset(periodFilter);
  if (databaseDataset) {
    const source = filterDataset(sourceDataset(), periodFilter);
    // Uploaded periods take precedence, while untouched imported snapshot periods survive.
    const replaced=new Set(databaseDataset.periods.map(row=>row.periodKey));
    const platformPeriods=new Set(databaseDataset.platforms.map(row=>`${row.periodKey}|${row.platform}`));
    const sitePeriods=new Set(databaseDataset.site.map(row=>row.periodKey));
    const organicPeriods=new Set(databaseDataset.organic.map(row=>row.periodKey));
    const enriched=enrichLegacyCampaignMetrics(databaseDataset,source);
    return filterDataset({...enriched,periods:[...source.periods.filter(row=>!replaced.has(row.periodKey)),...databaseDataset.periods],platforms:[...source.platforms.filter(row=>!platformPeriods.has(`${row.periodKey}|${row.platform}`)),...databaseDataset.platforms],site:[...source.site.filter(row=>!sitePeriods.has(row.periodKey)),...databaseDataset.site],organic:[...source.organic.filter(row=>!organicPeriods.has(row.periodKey)),...databaseDataset.organic],sourceFiles:[...new Set([...source.sourceFiles,...databaseDataset.sourceFiles])]},filter);
  }
  return filterDataset(sourceDataset(), filter);
}

export function clearSourceCache() {
  sourceCache = null;
}

function filterDataset(dataset: MediaDataset, filter: MediaFilter): MediaDataset {
  const matchesPeriod = (record: { year?: number; month?: number }) =>
    (!filter.year || record.year === filter.year) && (!filter.month || record.month === filter.month);
  const matchesDimensions = (record: { segment?: string; brand?: string }) =>
    matchesSelection(filter.segment, record.segment) && matchesSelection(filter.brand, record.brand);
  const matches = (record: { year?: number; month?: number; segment?: string; brand?: string }) =>
    matchesPeriod(record) && matchesDimensions(record);
  const selectedPeriod = filter.month ? dataset.periods.find(matchesPeriod) : undefined;
  const warnings = selectedPeriod
    ? dataset.warnings.filter((warning) => !/^[A-Z][a-z]{2} 20\d{2}/.test(warning) || warning.startsWith(`${selectedPeriod.sourcePeriodLabel} `))
    : dataset.warnings;
  return {
    ...dataset,
    periods: dataset.periods.filter(matchesPeriod),
    platforms: dataset.platforms.filter(matches),
    site: dataset.site.filter(matches),
    organic: dataset.organic.filter(matches),
    campaigns: dataset.campaigns.filter((record) => {
      const periodMatches = filter.month
        ? record.year === filter.year && record.month === filter.month
        : filter.year
          ? record.year === filter.year || record.year === undefined
          : true;
      return periodMatches && matchesDimensions(record);
    }),
    warnings,
  };
}

function matchesSelection(selection: string[] | undefined, value: string | undefined): boolean {
  return !selection?.length || (value !== undefined && selection.includes(value));
}

function enrichLegacyCampaignMetrics(databaseDataset: MediaDataset, source: MediaDataset): MediaDataset {
  const sourceCampaigns = new Map(source.campaigns.map((row) => [campaignKey(row), row]));
  const databaseCampaigns = databaseDataset.campaigns;
  const databaseKeys = new Set(databaseCampaigns.map(campaignKey));
  const replacedScopes = new Set(databaseCampaigns.map(row=>`${row.platform}|${row.periodKey??"all"}`));
  const enriched = databaseCampaigns.map((row) => {
    const match = sourceCampaigns.get(campaignKey(row));
    if (!match) return row;
    return {
      ...row,
      objective: row.objective ?? match.objective ?? null,
      objectiveSource: row.objective ? row.objectiveSource : match.objectiveSource,
      shortName: row.shortName ?? match.shortName,
      thumbnailFile: row.thumbnailFile ?? match.thumbnailFile,
    };
  });
  return {
    ...databaseDataset,
    campaigns: [
      ...enriched,
      ...source.campaigns.filter((row) => !databaseKeys.has(campaignKey(row)) && !replacedScopes.has(`${row.platform}|${row.periodKey??"all"}`)),
    ],
  };
}

function campaignKey(record: MediaDataset['campaigns'][number]): string {
  return [record.platform, record.periodKey ?? 'all', record.campaign, record.brand, record.segment].join('|');
}
