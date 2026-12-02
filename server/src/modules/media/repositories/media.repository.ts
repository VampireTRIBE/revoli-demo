import type { ClientSession, FilterQuery } from 'mongoose';
import { databaseReady } from '../../../config/database.js';
import { parsePeriod, monthName } from '../utils/period-utils.js';
import type { CampaignRecord, MediaDataset, MediaFilter, OrganicRecord, PlatformRecord, SiteRecord } from '../types/media.types.js';
import { MediaImportBatchModel } from '../models/media-import-batch.model.js';
import { MediaCampaignModel, MediaOrganicModel, MediaPlatformModel, MediaSiteModel } from '../models/media-record.models.js';

function periodQuery(filter: MediaFilter): FilterQuery<unknown> {
  return {
    ...(filter.year ? { year: filter.year } : {}),
    ...(filter.month ? { month: filter.month } : {}),
  };
}

export async function readDataset(filter: MediaFilter): Promise<MediaDataset | null> {
  if (!databaseReady()) return null;
  const query = periodQuery(filter);
  const [platforms, site, organic, campaigns, batches] = await Promise.all([
    MediaPlatformModel.find(query).lean<PlatformRecord[]>(),
    MediaSiteModel.find(query).lean<SiteRecord[]>(),
    MediaOrganicModel.find(query).lean<OrganicRecord[]>(),
    MediaCampaignModel.find(query).lean<CampaignRecord[]>(),
    MediaImportBatchModel.find({ status: { $in: ['COMPLETED', 'COMPLETED_WITH_WARNINGS'] } }).lean(),
  ]);
  if (platforms.length + site.length + organic.length + campaigns.length === 0) return null;
  const periodMap = new Map([...site,...organic,...platforms].map((record) => [record.periodKey, {
    year: record.year,
    month: record.month,
    monthLabel: record.monthLabel,
    periodKey: record.periodKey,
    periodStart: record.periodStart,
    periodEnd: record.periodEnd,
    isPartialPeriod: record.isPartialPeriod,
    sourcePeriodLabel: record.sourcePeriodLabel,
  }]));
  for (const row of campaigns) {
    if (!row.year || !row.month || !row.periodKey || periodMap.has(row.periodKey)) continue;
    const period = parsePeriod(`${monthName(row.month)} ${row.year}`, true);
    if (period) periodMap.set(row.periodKey, period);
  }
  return {
    periods: [...periodMap.values()].sort((a, b) => a.periodKey.localeCompare(b.periodKey)),
    platforms,
    site,
    campaigns,
    organic,
    sourceFiles: batches.flatMap((batch) => batch.files.map((file) => file.originalName)),
    warnings: batches.flatMap((batch) => batch.warnings),
  };
}

export async function persistDataset(dataset: MediaDataset, batch: Record<string, unknown>, session: ClientSession) {
  await MediaImportBatchModel.create([batch], { session });
  if (dataset.platforms.length) await MediaPlatformModel.insertMany(dataset.platforms, { session });
  if (dataset.site.length) await MediaSiteModel.insertMany(dataset.site, { session });
  if (dataset.campaigns.length) await MediaCampaignModel.insertMany(dataset.campaigns, { session });
  if (dataset.organic.length) await MediaOrganicModel.insertMany(dataset.organic, { session });
}

export async function removePeriods(periodKeys: string[], session: ClientSession,dataset:MediaDataset) {
  const included=new Set(periodKeys);
  // Replace only supplied dataset scopes. Keep unrelated site, organic and
  // paid records and keep previous batch audit manifests. No parallel work in a transaction.
  const paidScopes=new Map(dataset.platforms.filter(r=>included.has(r.periodKey)).map(r=>[`${r.periodKey}|${r.platform}`,{periodKey:r.periodKey,platform:r.platform}]));
  for(const query of paidScopes.values())await MediaPlatformModel.deleteMany(query,{session});
  const siteKeys=[...new Set(dataset.site.filter(r=>included.has(r.periodKey)).map(r=>r.periodKey))];
  if(siteKeys.length)await MediaSiteModel.deleteMany({periodKey:{$in:siteKeys}},{session});
  const organicKeys=[...new Set(dataset.organic.filter(r=>included.has(r.periodKey)).map(r=>r.periodKey))];
  if(organicKeys.length)await MediaOrganicModel.deleteMany({periodKey:{$in:organicKeys}},{session});
  const campaignScopes=new Map(dataset.campaigns.filter(r=>r.periodKey&&included.has(r.periodKey)).map(r=>[`${r.periodKey}|${r.platform}`,{periodKey:r.periodKey,platform:r.platform}]));
  for(const query of campaignScopes.values())await MediaCampaignModel.deleteMany(query,{session});
  for(const row of dataset.campaigns.filter(r=>!r.periodKey))await MediaCampaignModel.deleteMany({platform:row.platform,year:row.year,periodKey:{$exists:false},campaign:row.campaign},{session});
}

export async function findDuplicatePeriods(periodKeys: string[]): Promise<string[]> {
  if (!databaseReady()) return [];
  const found = await MediaImportBatchModel.distinct('periodKeys', {
    periodKeys: { $in: periodKeys },
    status: { $in: ['COMPLETED', 'COMPLETED_WITH_WARNINGS'] },
  });
  return found.filter((key): key is string => typeof key === 'string' && periodKeys.includes(key));
}

export async function listImports() {
  return MediaImportBatchModel.find().sort({ importedAt: -1 }).lean();
}

export async function getImport(batchId: string) {
  return MediaImportBatchModel.findOne({ batchId }).lean();
}
