export interface CompetitionConfig {
  id: string;
  clientId: string;
  clientLabel: string;
  label: string;
  metaPage: string;
  website: string | null;
  workbookPattern: RegExp;
  formatGroups: Record<string, string>;
  themePrefixes: Array<{ prefix: string; group: string }>;
  comparisonLabel?: string;
}

export interface CompetitionScreenshot {
  ref: string;
  assetFile: string;
  assetUrl: string;
  libraryIds: string[];
  multiAd: boolean;
  associationVerified: boolean;
}

export interface CompetitionGalleryEntry {
  row: number;
  title: string;
  slot: number;
  libraryId: string;
  caption: string;
  metaLine: string;
  chip: string;
  thumbnailFile: string;
  assetUrl: string;
  startDate: string;
  daysRunning: number;
}

export interface CompetitionObservation {
  competitorId: string;
  competitor: string;
  clientId: string;
  clientLabel: string;
  metaPage: string;
  libraryId: string;
  libraryIdAvailable?: boolean;
  captureDate: string;
  startDate: string;
  suppliedDaysRunning: number | null;
  calculatedDaysRunning: number;
  daysRunningDiscrepancy: boolean;
  status: string;
  platforms: string;
  format: string;
  formatGroup: string;
  theme: string | null;
  themeGroup: string | null;
  featuredBrandProduct: string | null;
  adText: string | null;
  clickDestination: string | null;
  language: string | null;
  screenshotRef: string | null;
  screenshot: CompetitionScreenshot | null;
  campaignPlatform?: string | null;
  newSincePreviousCapture?: boolean;
  newCaptureState?: "Yes" | "No-survivor" | null;
  adsInCluster?: number | null;
  capturedStartDate?: string | null;
  offerCode?: string | null;
  celebrity?: string | null;
  channel?: 'Meta' | 'Google';
  startDateAvailable?: boolean;
  payerVerified?: string | null;
  sourceFile: string;
  sourceSheet: string;
  sourceRow: number;
}

export interface CompetitionCapture {
  competitorId: string;
  competitor: string;
  clientId: string;
  clientLabel: string;
  metaPage: string;
  captureDate: string;
  channel?: 'Meta' | 'Google';
  reportedPopulation?: number | null;
  sampleSize?: number;
  highlights?: string[];
  sourceFile: string;
  observations: CompetitionObservation[];
  screenshots: CompetitionScreenshot[];
  gallery?: CompetitionGalleryEntry[];
  importedThemeMix?: MixRow[];
  launchesSincePreviousCapture?: number;
  captureDeltaNote?: string;
  captureComparison?: {readableIds:number;unreadableIds:number;survivors:number|null;previousReadableIds:number|null};
  audit: {
    sourceRows: number;
    acceptedRows: number;
    malformedRows: number;
    duplicateRows: number;
    conflictingDuplicateRows: number;
    daysRunningDiscrepancies: number;
    verifiedScreenshotAssociations: number;
    unverifiedScreenshotAssociations: number;
  };
}

export interface CompetitionSourceDataset {
  captures: CompetitionCapture[];
  suppliedFiles?: string[];
}

export interface CompetitionFilter {
  year?: number;
  month?: number;
  competitor?: string;
  captureDate?: string;
  channel?: 'Meta' | 'Google';
}

export interface MixRow {
  label: string;
  count: number;
  percentage: number;
}

export interface CompetitionOptions {
  years: Array<{ year: number; months: Array<{ month: number; label: string; captureDates: string[]; captureDatesByCompetitor: Record<string, string[]> }> }>;
  competitors: Array<{
    id: string;
    clientId: string;
    label: string;
    clientLabel: string;
    metaPage: string;
    dataReceived: boolean;
  }>;
  defaultSelection: { year: number; month: number; competitor: string; captureDate: string } | null;
}

export interface CompetitionDashboard {
  available: boolean;
  availabilityMessage: 'Data not received' | null;
  sourceStatus?: 'loaded'|'not supplied'|'supplied, not loaded'|'unverified';
  galleryStatus?: 'loaded'|'not supplied'|'supplied, not loaded'|'unverified';
  sourceLabel: string;
  channel: 'Meta' | 'Google';
  sample: { logged: number; reported: number | null; sampleOnly: boolean } | null;
  signedHighlights: string[];
  filter: { year: number; month: number; competitor: string; captureDate: string | null };
  competitor: {
    id: string;
    label: string;
    clientId: string;
    clientLabel: string;
    metaPage: string;
    website: string | null;
  };
  capture: {
    date: string | null;
    availableDates: string[];
    allAvailableDates: string[];
    matchesReportingPeriod: boolean;
    sourceFile: string | null;
    firstCapture: boolean;
  };
  activity: {
    activeAds: number | null;
    averageDaysRunning: number | null;
    historicalTrend: Array<{ captureDate: string; activeAds: number }> | null;
    firstObservedAds: number | null;
    noLongerObservedAds: number | null;
    netActiveChange: number | null;
  };
  launches: {
    startedInSelectedMonth: number | null;
    startedOnSeptember28Or29: number | null;
    firstObservedAds: number | null;
    sincePreviousCapture: number | null;
    groups: Array<{ startDate: string; count: number }>;
  };
  longestRunning: CompetitionObservation[];
  gallery: CompetitionGalleryEntry[];
  campaignPlatformMix: MixRow[];
  formatMix: MixRow[];
  languageMix: MixRow[];
  themeMix: MixRow[];
  observations: CompetitionObservation[];
  screenshots: CompetitionScreenshot[];
  audit: CompetitionCapture['audit'] | null;
  historyNote: string;
  captureDeltaNote?: string;
  captureComparison?: {readableIds:number;unreadableIds:number;survivors:number|null;previousReadableIds:number|null};
}
