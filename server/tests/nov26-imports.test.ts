import { describe,expect,it } from 'vitest';
import { getVerifiedOctober } from '../src/modules/creative/import/verified-october.js';
import { getSouqTop3 } from '../src/modules/creative/import/souqs-top3.js';
import { getTblReads } from '../src/modules/reads/services/reads.service.js';
import { getCreativeOptions } from '../src/modules/creative/services/creative.service.js';
import { getCompetitionDashboard } from '../src/modules/competition/services/competition.service.js';
import { matchesCompetitionHighlight } from '../src/modules/competition/services/highlight-scope.js';
import { getUnionCoopMedia } from '../src/modules/media/services/media-supplements.service.js';

describe('26 November supplied imports',()=>{
 it('publishes only explicitly signed exact-period Highlights',()=>{
  const oct=getTblReads('Rivoli','Media',2026,10);
  expect(oct.reads).toHaveLength(1);
  expect(oct.reads[0]?.bullet).toContain('3.03M');
  expect(getTblReads('Rivoli','Media',2026,7).reads).toEqual([]);
  expect(getTblReads('Union Coop','Creative',2026,0).reads).toHaveLength(2);
  expect(getTblReads('Souq Al Jubair','Creative',2026,9,true).reads).toHaveLength(2);
  expect(oct.reads[0]).not.toHaveProperty('author');
 });
 it('keeps verified five-platform aggregate data and paid line items distinct',()=>{
  const v=getVerifiedOctober(); if(!v)throw new Error('Missing October source');
  expect(new Set(v.channels.filter(r=>r.platform!=='All').map(r=>r.platform)).size).toBe(5);
  expect(v.channels.find(r=>r.platform==='Instagram'&&r.metric==='Reach')).toMatchObject({october:241487,september:158072});
  expect(v.paid.reduce((sum,r)=>sum+r.spend,0)).toBe(89204);
  expect(v.top).toHaveLength(3);
  expect(v.top.every(row=>!row.prose)).toBe(true);
  expect(v.history?.some(row=>row.year===2026&&row.month===10)).toBe(true);
  expect(v.bandAssets).toEqual([]);
  expect(getUnionCoopMedia(2026,10).bursts.reduce((sum,r)=>sum+(r.spendAed??0),0)).toBe(89204);
  expect(getCreativeOptions().brandYears?.['union-coop']?.find(r=>r.year===2026)?.months.some(r=>r.month===10&&!r.partial)).toBe(true);
  expect(getSouqTop3()).toEqual([]);
 });
 it('shows the latest capture independent of page month and loads indexed gallery',()=>{
  for(const [competitor,count] of [['carrefour-uae',57],['lulu-hypermarket',54]] as const){
   const view=getCompetitionDashboard({year:2026,month:8,competitor,channel:'Meta'});
   expect(view.capture.date).toBe('2026-11-18');
   expect(view.capture.allAvailableDates).toEqual(['2026-11-18','2026-10-01']);
   expect(view.observations).toHaveLength(count);
   expect(view.screenshots).toHaveLength(10);
   expect(view.sourceStatus).toBe("loaded");
   expect(view.galleryStatus).toBe("loaded");
  }
 });
});

describe('capture Highlights scope',()=>{
 it('does not recycle a signed line into another date or competitor',()=>{
  expect(matchesCompetitionHighlight({linkedCard:'Google capture 18 Nov'},'edit-by-ahmed-seddiqi','Google','2026-11-18')).toBe(true);
  expect(matchesCompetitionHighlight({linkedCard:'Google capture 18 Nov'},'edit-by-ahmed-seddiqi','Meta','2026-11-18')).toBe(false);
  expect(matchesCompetitionHighlight({linkedCard:'Capture 18 Nov'},'carrefour-uae','Meta','2026-11-19')).toBe(false);
  expect(matchesCompetitionHighlight({linkedCard:'Future',competitorScope:'carrefour-uae',captureDate:'2026-12-01',channel:'Meta'},'lulu-hypermarket','Meta','2026-12-01')).toBe(false);
 });
});
