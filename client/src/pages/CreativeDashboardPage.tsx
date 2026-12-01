import { ApprovedTopContent } from '../features/creative/components/ApprovedTopContent';
import { VerifiedOctoberPanel } from '../features/creative/components/VerifiedOctoberPanel';
import { useEffect, useMemo, useState } from 'react';
import { isAxiosError } from 'axios';
import type { ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CreativeFilters } from '../features/creative/components/CreativeFilters';
import { CreativeGalleryBands } from '../features/creative/components/CreativeGallery';
import { CreativeMetricCard } from '../features/creative/components/CreativeMetricCard';
import { PaidCreativeGallery } from '../features/creative/components/PaidCreativeGallery';
import { UnavailableCreativeSection } from '../features/creative/components/UnavailableCreativeSection';
import { useCreativeDashboard, useCreativeOptions } from '../features/creative/hooks/use-creative-data';
import { CompetitionDropdown, ContextualCompetitionPanel, useContextualCompetition } from '../features/competition/components/ContextualCompetition';
import { TblReadsStrip } from '../features/reads/TblReadsStrip';
import { AwaitingLine, DeltaLine, SectionAnatomy, SparkBars } from '../components/v2/Reporting';
import { CountUpValue } from '../components/v2/CountUpValue';
import { CleoMarketPanel } from '../features/creative/cleo/CleoMarketPanel';
import type { CreativeDashboard, CreativeMonthlyKpi, CreativeAccountMetricSummary } from '../types/creative';
import '../styles/reference-creative.css';

type MainTab = 'organic' | 'paid';

export function CreativeDashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const options = useCreativeOptions();
  const [mainTab, setMainTab] = useState<MainTab>('organic');
  const filter = useMemo(() => ({
    year: numberParam(searchParams.get('year')),
    month: numberParam(searchParams.get('month')),
    brand: searchParams.get('brand') || undefined,
  }), [searchParams]);
  // Only Union Coop has approved Creative competitors. Other Creative brands
  // must never inherit the Carrefour/LuLu selector or stale capture results.
  const creativeCompetitionEnabled = filter.brand === 'union-coop';
  const competitionContext = useContextualCompetition(
    creativeCompetitionEnabled ? 'union-coop' : 'no-approved-creative-competitors',
    filter.year, filter.month,
    creativeCompetitionEnabled ? searchParams.get('competition') || undefined : undefined,
  );

  useEffect(() => {
    const defaults = options.data?.defaultSelection;
    if (!defaults) return;
    const selectedBrand = options.data?.brands.some((brand) => brand.id === filter.brand) ? filter.brand! : defaults.brand;
    const brandYears = options.data?.brandYears?.[selectedBrand] ?? options.data?.years ?? [];
    const year = brandYears.some((item) => item.year === filter.year) ? filter.year! : (brandYears[0]?.year ?? defaults.year);
    const availableMonths = brandYears.find((entry) => entry.year === year)?.months ?? [];
    const month = availableMonths.some((entry) => entry.month === filter.month)
      ? filter.month!
      : selectedBrand === 'pocari-sweat' ? 0
        : availableMonths.filter((entry) => entry.month > 0 && !entry.partial).at(-1)?.month
        ?? availableMonths.at(-1)?.month ?? 0;
    if (filter.year !== year || filter.month !== month || filter.brand !== selectedBrand) {
      setSearchParams({ year: String(year), month: String(month), brand: selectedBrand }, { replace: true });
    }
  }, [filter.brand, filter.month, filter.year, options.data, setSearchParams]);

  useEffect(() => {
    // Pocari only has a whole-export paid source. Make that available evidence
    // visible on selection instead of opening the empty Organic tab.
    setMainTab(filter.brand === 'pocari-sweat' ? 'paid' : 'organic');
  }, [filter.brand]);

  const dashboard = useCreativeDashboard(filter);
  const onFilterChange = (next: { year?: number; month?: number; brand?: string }) => {
    const nextBrand = next.brand ?? filter.brand ?? options.data?.defaultSelection?.brand ?? 'union-coop';
    const brandYears = options.data?.brandYears?.[nextBrand] ?? options.data?.years ?? [];
    const year = next.year && brandYears.some((entry) => entry.year === next.year)
      ? next.year : brandYears.some((entry) => entry.year === filter.year)
        ? filter.year! : (brandYears[0]?.year ?? 2026);
    const availableMonths = brandYears.find((entry) => entry.year === year)?.months ?? [];
    const brandChanged = nextBrand !== filter.brand;
    const requestedMonth = next.month ?? (brandChanged && nextBrand === 'pocari-sweat' ? 0 : filter.month);
    const month = availableMonths.some((entry) => entry.month === requestedMonth)
      ? requestedMonth!
      : (brandChanged && nextBrand !== 'union-coop')
        ? (availableMonths.find((entry) => entry.month === 0)?.month ?? availableMonths.at(-1)?.month ?? 0)
        : (availableMonths.filter((entry) => entry.month > 0 && !entry.partial).at(-1)?.month
          ?? availableMonths.at(-1)?.month ?? 0);
    setSearchParams({ year: String(year), month: String(month), brand: nextBrand });
  };
  const onMainTabChange = (nextTab: MainTab) => {
    setMainTab(nextTab);
    if (nextTab === 'paid' && filter.brand === 'pocari-sweat' && filter.month !== 0) onFilterChange({ month: 0 });
  };

  if (options.isError) return <section className="creative-page"><div className="creative-error" role="alert"><p>{creativeRequestError(options.error, 'options')}</p><button type="button" onClick={() => void options.refetch()}>Retry loading Creative</button></div></section>;
  if (options.data && !options.data.defaultSelection) return <section className="creative-page"><div className="v2-search-await" role="status">AWAITING · No valid Creative reporting periods are available in the uploaded sources.</div></section>;

  return <section className="creative-page">
    <div className="creative-heading">
      <h2>Creative <span className="reference-badge live">UPLOADED DATA</span></h2>
      <div className="creative-toolbar">{options.data ? <CreativeFilters options={options.data} {...filter} onChange={onFilterChange} /> : <div className="creative-loading">Loading filters...</div>}{creativeCompetitionEnabled ? <CompetitionDropdown context={competitionContext} /> : null}</div>
    </div>
    <TblReadsStrip client={creativeReadsClient(filter.brand)} section="Creative" year={filter.year} month={filter.month} />
    {dashboard.isError ? <div className="creative-error" role="alert"><p>{creativeRequestError(dashboard.error, 'dashboard')}</p><button type="button" onClick={() => void dashboard.refetch()}>Retry Creative data</button></div> : dashboard.isLoading || !dashboard.data ? <div className="creative-loading" role="status">Loading organic and paid creative performance...</div> : <>
      <CreativeSummary data={dashboard.data} />
      <div className="creative-subtabs creative-main-tabs" role="tablist" aria-label="Creative data type">
        <button type="button" className={mainTab === 'organic' ? 'active' : ''} onClick={() => onMainTabChange('organic')}>{dashboard.data.brand.id === 'union-coop' ? 'Organic' : 'Account / content'} ({dashboard.data.brand.label})</button>
        <button type="button" className={mainTab === 'paid' ? 'active' : ''} onClick={() => onMainTabChange('paid')}>Paid (Meta + Google)</button>
      </div>
      {dashboard.data.verifiedOctober ? <VerifiedOctoberPanel data={dashboard.data.verifiedOctober} paid={mainTab==='paid'}/> : mainTab === 'organic' ? dashboard.data.brand.id === 'union-coop' ? <OrganicPanel data={dashboard.data} /> : <AccountCreativePanel key={dashboard.data.brand.id} data={dashboard.data}/> : <PaidPanel data={dashboard.data} />}
      <OverallMethod data={dashboard.data} />
      {dashboard.data.brand.id === 'union-coop' ? <CleoMarketPanel /> : null}
      {creativeCompetitionEnabled ? <ContextualCompetitionPanel context={competitionContext} view="creative" /> : null}
    </>}
  </section>;
}

function DataDepth({ data }: { data: CreativeDashboard }) {
  const brand = data.brand.id;
  if (['souq-al-haraj', 'souq-al-jubail'].includes(brand)) {
    return <span className="creative-depth" title="No approved CSV identifies this exact brand">Data depth: awaiting verified source</span>;
  }
  const depth = data.verifiedOctober ? 2 : brand === 'union-coop' ? 3 : brand === 'pocari-sweat' ? 2 : 1;
  return <span className="creative-depth">Data depth: Level {depth} of 3</span>;
}
function CreativeSummary({ data }: { data: CreativeDashboard }) {
  return <div className="v2-creative-status-line" aria-label="Creative reporting context">
    <div className="v2-creative-reporting-period"><strong>{data.brand.label}</strong><span>{data.periodLabel}</span></div>
    <DataDepth data={data} />
    <span className="v2-creative-status-chip">UNSCORED · BASELINES PENDING</span>
    <small>Organic, boosted and paid sources remain separate. {data.partial ? 'Partial month: no previous-period delta.' : 'Missing metrics display n/a with the source reason.'}</small>
  </div>;
}
export function CreativeSlot({ number, title, subtitle, children, client, year, month }: { number: number; title: string; subtitle: string; children: ReactNode; client: string; year: number; month: number }) {
  const name = number === 1 ? 'Output' : number === 2 ? 'Attention' : number === 3 ? 'Engagement' : 'Top content';
  const question = number === 1 ? 'What was published, with how much effort' : number === 2 ? 'Who saw it' : number === 3 ? 'How people responded' : 'What worked and why';
  const definition = number === 1 ? 'Scored once a post reaches 500 people; smaller posts are listed, not scored. Published totals retain their source scope.' : number === 2 ? 'Reach, views, frequency and watch time. Platforms never combined.' : number === 3 ? 'Interactions ÷ reach with counts printed. Typical means the middle post, not the average; one viral post cannot flatter the month. Giveaway and everyday content stay separate.' : 'Imported Top 3 with signed analyst notes and thumbnails.';
  return <SectionAnatomy number={number} label={name} question={question} definition={definition} client={client} readSection="Creative" year={year} month={month}>
    <div className="v2-creative-slot-body" data-original-title={title} title={subtitle}>{children}</div>
  </SectionAnatomy>;
}
type CreativeKpiKey = keyof Pick<CreativeMonthlyKpi,
  'posts' | 'reels' | 'publishedOutput' | 'stories' | 'reach' | 'views' | 'actions' | 'frequency' |
  'activeEngagementRate' | 'medianEngagementRate' | 'medianFrequency' |
  'bestEngagementRate' | 'giveawayShare' | 'nonGiveawayMedian' | 'follows'>;

function creativeHistory(data: CreativeDashboard, key: CreativeKpiKey, rate = false) {
  const { year, month } = data.filter;
  if (month < 1 || month > 12 || data.brand.id !== 'union-coop') return undefined;
  const rows = data.organic.preparedInsights.monthlyKpis;
  const available = new Map(rows.filter((row) => row.year === year).map((row) => [row.month, row]));
  const currentValue = available.get(month)?.[key];
  if (typeof currentValue !== 'number' || !Number.isFinite(currentValue)) return undefined;
  const previousKpi = available.get(month - 1);
  const prevValue = previousKpi?.[key];
  const currentIsPartial = data.partial || available.get(month)?.partial === true;
  const previousIsPartial = previousKpi?.partial === true;
  const series = Array.from({ length: Math.min(8, month) }, (_, index) => {
    const sourceMonth = month - Math.min(8, month) + index + 1;
    const value = available.get(sourceMonth)?.[key];
    return typeof value === 'number' && Number.isFinite(value) ? (rate ? value * 100 : value) : null;
  });
  const monthName = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 2, 1)));
  return {
    series,
    previous: !currentIsPartial && !previousIsPartial && typeof prevValue === 'number' && Number.isFinite(prevValue) ? (rate ? prevValue * 100 : prevValue) : null,
    current: rate ? currentValue * 100 : currentValue,
    period: `${monthName} ${year}`,
    kind: rate ? 'points' as const : 'relative' as const,
  };
}

function accountHistory(data: CreativeDashboard, metric: CreativeAccountMetricSummary): CreativeCardHistory | undefined {
  const month=data.filter.month;
  if(month<1||metric.value==null)return undefined;
  const rows=(data.accountLevel.monthlyMetrics??[]).filter(row=>row.platform===metric.platform&&row.metric===metric.metric);
  const current=rows.find(row=>row.month===month), previous=rows.find(row=>row.month===month-1);
  if(!current)return undefined;
  const series=Array.from({length:Math.min(8,month)},(_,i)=>rows.find(row=>row.month===month-Math.min(8,month)+i+1)?.value??null);
  return {series,current:metric.value,previous:current.complete&&previous?.complete?previous.value:null,period:new Intl.DateTimeFormat('en',{month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(data.filter.year,month-2,1))),kind:'relative',smallCountFloor:100};
}

function AccountCreativePanel({data}:{data:CreativeDashboard}) {
  const account=data.accountLevel;
  const platforms=Array.from(new Set([...account.dailyMetrics.map(row=>row.platform),...account.wholePeriodSummaries.map(row=>row.platform)]));
  const [selected,setSelected]=useState<string>('');
  const platform=platforms.includes(selected as typeof platforms[number])?selected:platforms[0];
  const metrics=account.dailyMetrics.filter(row=>row.platform===platform);
  const summaries=account.wholePeriodSummaries.filter(row=>row.platform===platform);
  const scope={client:data.brand.label,readSection:'Creative' as const,year:data.filter.year,month:data.filter.month};
  const detail=(row:CreativeAccountMetricSummary)=>`${row.observedDays} observed days · ${formatShortDate(row.periodStart)} to ${formatShortDate(row.periodEnd)} · ${row.aggregation==='daily-average-and-peak'?'daily average, not unique audience':row.aggregation==='last-observation'?'latest stock':'sum of observations'}`;
  const cards=(rows:CreativeAccountMetricSummary[])=>rows.length?<div className="creative-paid-source-grid v2-brand-metrics">{rows.map(row=><CreativeSourceMetric key={row.metric} label={row.label} value={formatAccountMetric(row.value,row.aggregation)} detail={detail(row)} history={accountHistory(data,row)}/>)}</div>:<AwaitingLine source="No matching daily account observations in this period." owner="Creative team"/>;
  if(!account.available)return <AwaitingLine source={data.organic.availabilityMessage??account.message??'Approved account or post-level export not supplied.'} owner="Creative team"/>;
  return <div className="v2-account-creative" aria-label="Available source-backed account metrics">
    <p className="v2-section-definition">Account reporting only. Post-level rankings, unique monthly reach and organic/paid separation are not inferred from aggregate exports. Changes require two full daily windows; partial-month observations remain visible without a delta.</p>
    <div className="creative-subtabs" role="group" aria-label="Account platform">{platforms.map(item=><button type="button" key={item} className={platform===item?'active':''} aria-pressed={platform===item} onClick={()=>setSelected(item)}>{displayPlatform(item)}</button>)}</div>
    <SectionAnatomy {...scope} number={1} label="Output" question="What was published, with how much effort" definition="Source-reported publishing counts. Whole-export summaries are not monthly totals.">
      <AwaitingLine source="Monthly published content counts not supplied; undated figures are in the account archive." owner="Creative team"/>
    </SectionAnatomy>
    <SectionAnatomy {...scope} number={2} label="Attention" question="Who saw it" definition="Daily views, reach and viewers retain their source aggregation; follower totals are stocks, not daily sums.">
      {cards(metrics.filter(row=>['views','reach','viewers','followersTotal'].includes(row.metric)))}
      {metrics.filter(row=>row.metric==='followersTotal'&&data.filter.month===0).map(row=><div key={row.metric} className="v2-brand-follower-history"><p>Monthly last-observed follower totals (including partial end dates)</p><SparkBars values={(account.monthlyMetrics??[]).filter(m=>m.metric===row.metric&&m.platform===platform).slice(-8).map(m=>m.value)}/></div>)}
      {data.brand.id==='pocari-sweat'?summaries.map(section=><div key={section.sourceFile} className="creative-paid-source-grid v2-brand-metrics">{section.rows.filter(row=>/^(Reach|Impressions)$/.test(row.label)).map(row=><CreativeSourceMetric key={row.label} label={`${section.title.startsWith('Stories')?'Stories':'Feed'} ${row.label.toLowerCase()}`} value={formatNumber(row.values[0]??null)} detail="Whole export · attribution not inferred"/>)}</div>):null}
    </SectionAnatomy>
    <SectionAnatomy {...scope} number={3} label="Engagement" question="How people responded" definition="Source-reported interactions and account actions; no per-post engagement rate is inferred.">
      {metrics.some(row=>['contentInteractions','follows','visits','linkClicks'].includes(row.metric))?<div className="v2-account-signals">{metrics.filter(row=>['contentInteractions','follows','visits','linkClicks'].includes(row.metric)).map(row=><div key={row.metric}><span>{row.label}</span><b>{formatAccountMetric(row.value,row.aggregation)}</b><small>{detail(row)}</small>{(()=>{const h=accountHistory(data,row);return h?<><DeltaLine previous={h.previous} current={h.current} period={h.period} smallCountFloor={100}/><SparkBars values={h.series}/></>:null;})()}</div>)}</div>:data.brand.id!=='pocari-sweat'?<AwaitingLine source="Account interaction observations not supplied." owner="Creative team"/>:null}
      {data.brand.id==='pocari-sweat'?summaries.map(section=><div key={section.sourceFile} className="creative-paid-source-grid v2-brand-metrics">{section.rows.filter(row=>/^(Likes|Comments|Replies|Exits)$/.test(row.label)).map(row=><CreativeSourceMetric key={row.label} label={`${section.title.startsWith('Stories')?'Stories':'Feed'} ${row.label.toLowerCase()}`} value={formatNumber(row.values[0]??null)} detail="Whole export · source count"/>)}</div>):null}
    </SectionAnatomy>
    <SectionAnatomy {...scope} number={4} label="Top content" question="What worked and why" definition="Only source-backed content detail. Format breakdowns are not a per-post ranking.">
      {data.souqTop3?.length?<ApprovedTopContent items={data.souqTop3.map(r=>({...r,description:r.caption,metrics:`Views: ${formatNumber(r.views)} · Interactions: ${formatNumber(r.interactions)} · Reach: ${r.reach}`}))}/>:data.paid.meta.available?<><p className="v2-section-definition">Paid records from the whole export, ordered by spend; not an organic Top 3.</p><PaidCreativeGallery records={data.paid.meta.records}/></>:<AwaitingLine source="Post-level metrics, approved Top 3 and thumbnails have not been supplied for this account." owner="Creative team"/>}
      {summaries.length>0?<details className="creative-method"><summary>Account archive · no dates</summary><p>These tables are not filtered by Month.</p>{(['format','audience','other'] as const).map(group=>{
        const sections=summaries.filter(section=>{const identity=`${section.sourceFile} ${section.title}`;return (/audience|countries|cities|gender|age/i.test(identity)?'audience':/format/i.test(identity)?'format':'other')===group;});
        if(!sections.length)return null;
        return <section key={group} className="creative-mt"><h3>{group==='format'?'Content formats':group==='audience'?'Audience':'Other account observations'}</h3>{group!=='other'?<TblReadsStrip client={data.brand.label} section="Creative" year={data.filter.year} month={data.filter.month} archive linkedCard={group==='format'?'Whole-export format':'Whole-export audience'}/>:null}{sections.map(section=><article key={`${section.sourceFile}:${section.title}`}><h4>{section.title}</h4><div className="creative-table-wrap"><table><thead><tr><th>Label</th>{section.columns.map(c=><th key={c}>{c}</th>)}</tr></thead><tbody>{section.rows.map((r,i)=><tr key={i}><td>{r.label}</td>{r.values.map((v,j)=>{const column=section.rows.map(row=>row.values[j]);const total=column.reduce<number>((sum,value)=>sum+(value??0),0);const isPercentage=group==='audience'&&/audience|countries|cities|gender|age/i.test(section.title)&&v!=null&&v>=0&&v<=100;const additive=group==='format'&&/published content|content interactions|views|reach|impressions/i.test(section.title)&&!/rate|avg|average|percent/i.test(section.title)&&section.rows.every(row=>!/^total$|^all$/i.test(row.label))&&column.every(value=>value!=null&&value>=0)&&total>0;const share=v==null?null:isPercentage?v:additive?100*v/total:null;return <td key={j}>{formatSummaryValue(v,section.title)}{share!=null?<div className="v2-share-track" title={isPercentage?'Reported percentage':'Share of supplied rows'}><i style={{width:`${Math.min(100,Math.max(0,share))}%`}}/></div>:null}</td>;})}</tr>)}</tbody></table></div></article>)}</section>;
      })}</details>:null}
    </SectionAnatomy>
  </div>;
}

function OrganicPanel({ data }: { data: CreativeDashboard }) {
  const [platform, setPlatform] = useState<'facebook' | 'instagram'>('facebook');
  const hasPosts = data.organic.available;
  const posts = data.organic.posts;
  const postCount = posts.filter((row) => row.postType.toLowerCase() === 'post').length;
  const reelCount = posts.filter((row) => row.postType.toLowerCase() === 'reel').length;
  const insights = data.organic.preparedInsights;
  // The prepared Union Coop KPI values and their histories must use the same source grain.
  const currentKpi = data.filter.month > 0 ? insights.monthlyKpis.find((r)=>r.year===data.filter.year&&r.month===data.filter.month) : undefined;
  const typical = insights.typical;
  const top3 = insights.topPosts.slice(0, 3);
  const giveaway = insights.cuts.find((row) => row.cut.toLowerCase() === 'giveaway' && row.value.toLowerCase() === 'giveaway');
  const nonGiveaway = insights.cuts.find((row) => row.cut.toLowerCase() === 'giveaway' && row.value.toLowerCase().includes('non'));
  const follows = insights.cuts.find((row) => row.cut.toLowerCase() === 'follows');
  const isSouq = data.brand.id.startsWith('souq-');
  const reason = isSouq
    ? (data.organic.availabilityMessage ?? 'AWAITING: Approved post-level Souq Creative import not supplied. Account CSV observations remain separately available for source-labelled brands.')
    : data.brand.id === 'pocari-sweat'
      ? 'AWAITING: Full paid ad-level export and approved post-level Creative analysis (owner: Creative team).'
      : (data.organic.availabilityMessage ?? 'No approved post-level import for this brand and period.');
  const rawReason = data.brand.id === 'union-coop' ? 'Awaiting a comparable monthly publishing summary.' : reason;
  const selectedBenchmark = data.filter.month > 0 ? insights.trend.find((row) => row.year === data.filter.year && row.month === data.filter.month) : null;
  const storyShare = selectedBenchmark && selectedBenchmark.publishedOutput > 0
    ? selectedBenchmark.stories / selectedBenchmark.publishedOutput : null;
  return <>
    <CreativeSlot client={creativeReadsClient(data.brand.id)} year={data.filter.year} month={data.filter.month} number={1} title="Output" subtitle="Published content and effort against measured return. Never estimate missing Stories.">
      <div className="creative-paid-source-grid">
        <CreativeSourceMetric history={creativeHistory(data,'publishedOutput')} label="Published this month" value={selectedBenchmark ? formatNumber(selectedBenchmark.publishedOutput) : 'n/a'} detail={storyShare != null ? `${formatNumber(currentKpi?.posts ?? postCount)} posts scored · ${formatNumber(currentKpi?.reels ?? reelCount)} reels scored · ${formatNumber(selectedBenchmark?.stories ?? null)} stories; publishing and scoring scopes remain separate.` : rawReason} />
        <CreativeSourceMetric history={creativeHistory(data,'posts')} label="Posts scored" value={hasPosts ? formatNumber(currentKpi?.posts ?? postCount) : 'n/a'} detail={hasPosts ? 'Eligible per-post records only; not an all-published total' : reason} />
        <CreativeSourceMetric history={creativeHistory(data,'reels')} label="Reels scored" value={hasPosts ? formatNumber(currentKpi?.reels ?? reelCount) : 'n/a'} detail={hasPosts ? 'Eligible per-post records only; not an all-published total' : reason} />
        <CreativeSourceMetric history={creativeHistory(data,'stories')} label="Stories" value={selectedBenchmark ? formatNumber(selectedBenchmark.stories) : 'n/a'} detail={selectedBenchmark ? 'Monthly Benchmarks · all published Stories; excluded from eligible post counts' : rawReason} />
      </div>
    </CreativeSlot>
    <CreativeSlot client={creativeReadsClient(data.brand.id)} year={data.filter.year} month={data.filter.month} number={2} title="Attention" subtitle="Reach, views, frequency and account-level trends. Platforms are never combined.">
      {hasPosts ? <>
        <div className="creative-paid-source-grid">
          <CreativeSourceMetric history={creativeHistory(data,'reach')} label="People reached" value={formatNumber(currentKpi?.reach ?? data.organic.summedPostReach)} detail="Post reaches added up; one person can count more than once." />
          <CreativeSourceMetric history={creativeHistory(data,'views')} label="Views" value={formatNumber(currentKpi?.views ?? data.organic.totalViews)} detail="Eligible source records" />
          <CreativeSourceMetric history={creativeHistory(data,'frequency')} label="Views per person" value={formatRatio(currentKpi?.frequency ?? data.organic.frequency)} detail={`${formatNumber(currentKpi?.views ?? data.organic.totalViews)} views / ${formatNumber(currentKpi?.reach ?? data.organic.summedPostReach)} matching reach`} />
          <CreativeSourceMetric label="Watch time" value={`Supplied for ${data.organic.watchTimeCoverage.populatedReels} of ${data.organic.watchTimeCoverage.totalReels} reels`} detail="Reels with supplied watch time / eligible Reels" />
        </div>
        {follows?.posts != null ? <p className="creative-support">{formatNumber(follows.posts)} follows attributed to posts (supplied Creative Cuts).</p> : <p className="creative-support">Follows: n/a (no compatible imported follows cut for the selected period).</p>}
        <PreparedTrend data={data} metric="frequency" />
      </> : <>
        {data.accountLevel.available ? <><div className="creative-subtabs" role="group" aria-label="Account-level platform"><button type="button" className={platform === 'facebook' ? 'active' : ''} onClick={() => setPlatform('facebook')}>Facebook</button><button type="button" className={platform === 'instagram' ? 'active' : ''} onClick={() => setPlatform('instagram')}>Instagram</button></div><AccountLevelSection data={data} platform={platform} /></> : <div className="creative-awaiting">{reason}</div>}
        <p className="creative-support">Frequency: n/a. Account daily observations cannot be turned into per-post frequency.</p>
      </>}
    </CreativeSlot>
    <CreativeSlot client={creativeReadsClient(data.brand.id)} year={data.filter.year} month={data.filter.month} number={3} title="Engagement" subtitle="Median beside best; prize and everyday content shown separately, with supplied action mix.">
      {hasPosts ? <>
        <div className="creative-grid three">
          <CreativeSourceMetric history={creativeHistory(data,'medianEngagementRate',true)} label="Typical post" value={typical ? formatPercent(typical.medianActiveEngagementRate, 2) : 'n/a'} detail={typical ? `${formatNumber(typical.eligiblePosts)} eligible posts · monthly prepared benchmark` : 'n/a (monthly prepared benchmark not supplied)'} />
          <CreativeSourceMetric history={creativeHistory(data,'bestEngagementRate',true)} label="Best post" value={top3[0] ? formatPercent(top3[0].activeEngagementRate, 2) : 'n/a'} detail={top3[0] ? `${formatNumber(top3[0].activeActions)} actions / ${formatNumber(top3[0].reach)} reach` : 'n/a (approved top-three for this month not supplied)'} />
          <CreativeSourceMetric history={creativeHistory(data,'activeEngagementRate',true)} label="Actions per person reached" value={formatPercent(currentKpi?.activeEngagementRate ?? data.organic.activeEngagementRate, 2)} detail={`${formatNumber(currentKpi?.actions ?? data.organic.activeActions)} actions / ${formatNumber(currentKpi?.reach ?? data.organic.summedPostReach)} matched reach`} />
        </div>
        <div className="creative-grid two creative-mt">
          <CreativeSourceMetric history={creativeHistory(data,'giveawayShare',true)} label="Engagement bought by prizes" value={giveaway?.shareOfTotalActions != null ? formatPercent(giveaway.shareOfTotalActions, 1) : 'n/a'} detail={giveaway?.posts != null ? `${formatNumber(giveaway.posts)} giveaway posts · approved Creative Cuts` : 'No giveaway action-share cut for this selected period'} />
          <CreativeSourceMetric history={creativeHistory(data,'nonGiveawayMedian',true)} label="Everyday content, typical post" value={nonGiveaway?.medianActiveEngagementRate != null ? formatPercent(nonGiveaway.medianActiveEngagementRate, 2) : 'n/a'} detail={nonGiveaway?.posts != null ? `${formatNumber(nonGiveaway.posts)} non-giveaway posts · approved Creative Cuts` : 'No non-giveaway cut for this selected period'} />
        </div>
        {insights.cuts.filter((row) => row.cut === 'Action mix').length ? <div className="creative-card creative-mt"><h3>What the actions were</h3><div className="creative-action-list">{insights.cuts.filter((row) => row.cut === 'Action mix').map((row) => <div key={row.value}><span>{row.value}</span><i className="v2-action-bar" style={{width:`${Math.max(0,Math.min(100,(row.shareOfTotalActions??0)*100))}%`}}/><b>{row.shareOfTotalActions != null ? formatPercent(row.shareOfTotalActions, 1) : 'n/a (share unavailable)'}</b></div>)}</div></div> : <div className="creative-awaiting creative-mt">Action mix: n/a. Compatible action-share cuts are not supplied for this period.</div>}
        <PreparedTrend data={data} metric="engagement" />
      </> : <div className="creative-awaiting">{reason} Paid shares and saves remain n/a for Pocari; no Facebook/Instagram metrics are mixed.</div>}
    </CreativeSlot>
    <CreativeSlot client={creativeReadsClient(data.brand.id)} year={data.filter.year} month={data.filter.month} number={4} title="Top content" subtitle="CEO view: the imported Top 3 and band summary. Full details are available on demand.">
      {hasPosts ? <>
        <ApprovedTopContent items={top3.map(post=>({rank:post.rank,platform:'Instagram',date:post.date,format:post.postType,description:post.caption??post.postType,metrics:`${formatPercent(post.activeEngagementRate,2)} · ${formatNumber(post.activeActions)} actions / ${formatNumber(post.reach)} reach`,factors:[post.postType,post.language,post.day,post.timeSlot,post.giveaway?'Giveaway':'',post.theme!=='Untagged'?post.theme:''].filter(Boolean).join(', '),prose:post.prose,thumbnail:post.imageUrl,sourceUrl:post.postUrl}))}/>
        {posts.some(post=>post.imageUrl)?<CreativeGalleryBands posts={posts.filter(post=>post.imageUrl)}/>:null}
        <div className="creative-card creative-mt"><div className="creative-section-heading"><h3>Top / Core / Low bands</h3><span>Imported band classification</span></div><div className="creative-band-summary">{(['Top','Core','Low'] as const).map((band) => <div key={band}><strong>{band}</strong><span>{formatNumber(posts.filter((post) => post.band === band).length)} posts</span></div>)}</div></div>
        <details className="creative-method"><summary>See all posts · full Top / Core / Low grid</summary><CreativeGalleryBands posts={posts} /></details>
        <details className="creative-method"><summary>See all Creative Cuts</summary><CreativeCuts data={data} /></details>
      </> : <div className="creative-awaiting">AWAITING · {reason} Top 3, approved why-it-worked notes and bands cannot be inferred from account data.</div>}
    </CreativeSlot>
  </>;
}
function PreparedTrend({ data, metric }: { data: CreativeDashboard; metric: 'engagement' | 'frequency' }) {
  // Honor the selected month. Absent months are explicit null gaps, not connected or estimated values.
  const rows = data.organic.preparedInsights.trend.filter((row) => row.year === data.filter.year && row.month >= 1 && (data.filter.month === 0 || row.month <= data.filter.month));
  if (!rows.length) return <p className="creative-support">Monthly {metric} trend: n/a (no prepared monthly benchmark data).</p>;
  const byMonth = new Map(rows.map((row) => [row.month, row]));
  const lastMonth = data.filter.month === 0 ? Math.max(...rows.map((row) => row.month)) : data.filter.month;
  const points = Array.from({ length: lastMonth }, (_, index) => {
    const month = index + 1;
    const row = byMonth.get(month);
    return {
      month: new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(data.filter.year, index, 1))),
      value: row ? (metric === 'engagement' ? row.medianActiveEngagementRate * 100 : row.medianFrequency) : null,
    };
  });
  return <section className="creative-card creative-mt creative-trend-section"><div className="creative-section-heading"><h3>{metric === 'engagement' ? 'Monthly median active engagement' : 'Monthly views per person'}</h3><span>{metric === 'engagement' ? 'Percent' : 'Views / reach'} · Jan {data.filter.year} onward</span></div><div className="creative-trend-chart" role="img" aria-label={`Monthly ${metric} trend, single axis`}>
    <ResponsiveContainer width="100%" height={210}><LineChart data={points} margin={{ top: 12, right: 22, left: 2, bottom: 5 }}><CartesianGrid  stroke="var(--line)" /><XAxis dataKey="month" stroke="var(--muted)" /><YAxis stroke="var(--muted)" width={42} tickFormatter={(value: number) => metric === 'engagement' ? `${value}%` : `${value}x`} /><Tooltip formatter={(value) => `${Number(value).toFixed(2)}${metric === 'engagement' ? '%' : 'x'}`} /><Line dataKey="value" type="linear" stroke="var(--ink)" strokeWidth={2} dot={(props: {cx?: number; cy?: number; index?: number; value?: number | null}) => props.value == null || props.cx == null || props.cy == null ? <g/> : <circle key={props.index} cx={props.cx} cy={props.cy} r={props.index === lastMonth-1 ? 4 : 3} fill={props.index === lastMonth-1 ? "var(--ink)" : "white"} stroke="var(--ink)" strokeWidth={1.5}/>} connectNulls={false} /></LineChart></ResponsiveContainer>
  </div><p className="creative-source-note">Source: Monthly Benchmarks. Missing months are not interpolated; the series has one y-axis.</p></section>;
}
function CreativeCuts({ data }: { data: CreativeDashboard }) {
  const cuts = data.organic.preparedInsights.cuts;
  if (!cuts.length) return <UnavailableCreativeSection title="Creative Cuts" message="Data not available for the selected period." />;
  const groups = ['Language', 'Format', 'Time slot', 'Giveaway', 'Action mix', 'Follows'];
  return <section className="creative-card creative-mt"><div className="creative-section-heading"><div><h3>Creative Cuts</h3><p>Values imported from the approved prepared workbook, not regenerated.</p></div><span>{data.periodLabel}</span></div><div className="creative-cuts-grid">{groups.map((group) => <article key={group}><h4>{group}</h4>{cuts.filter((cut) => cut.cut === group).map((cut) => <div className="creative-cut-row" key={`${cut.cut}:${cut.value}`}><span>{cut.value}</span><strong>{cut.medianActiveEngagementRate != null ? formatPercent(cut.medianActiveEngagementRate, 2) : cut.shareOfTotalActions != null ? formatPercent(cut.shareOfTotalActions, 1) : formatNumber(cut.posts)}</strong><small>{cut.posts != null && cut.medianActiveEngagementRate != null ? `${formatNumber(cut.posts)} posts` : cut.shareOfTotalActions != null ? 'share of actions' : 'supplied value'}</small></div>)}</article>)}</div></section>;
}

function PaidPanel({ data }: { data: CreativeDashboard }) {
  return <>
    <div className="creative-subtabs" role="tablist" aria-label="Paid Creative platform">
      <button type="button" className="active" role="tab" aria-selected="true">Meta ads</button>
    </div>
    {data.paid.meta.available ? <MetaPaid data={data} /> : <MetaUnavailable message={data.paid.meta.message} />}
  </>;
}

function AccountLevelSection({ data, platform }: { data: CreativeDashboard; platform: 'facebook' | 'instagram' }) {
  return <section className="creative-card creative-account-section creative-mt">
    <div className="creative-account-heading"><div><h3>Account-level Creative support</h3><p>Daily metrics are filtered by the selected period. Reach and Viewers use daily average and peak rather than a summed audience.</p></div><span>{data.brand.label}</span></div>
    <div className="creative-paid-source-grid">
      {data.accountLevel.dailyMetrics.filter((metric) => metric.platform === platform).map((metric) => <CreativeSourceMetric
        key={`${metric.platform}:${metric.metric}`}
        label={`${displayPlatform(metric.platform)} · ${metric.label}`}
        value={formatAccountMetric(metric.value, metric.aggregation)}
        detail={metric.aggregation === 'daily-average-and-peak'
          ? `Peak ${formatNumber(metric.peak)} · ${metric.observedDays} observed days`
          : `${metric.observedDays} observed days · ${formatShortDate(metric.periodStart)} to ${formatShortDate(metric.periodEnd)}`}
      />)}
      {!data.accountLevel.dailyMetrics.some((metric) => metric.platform === platform) ? <div className="creative-account-empty">No daily account observations exist for this selected month.</div> : null}
    </div>
    {data.accountLevel.wholePeriodSummaries.some((section) => section.platform === platform) ? <details className="creative-method creative-account-summaries">
      <summary>Whole-export format and audience summaries</summary>
      <p>These tables are not filtered by Month because their source files contain no monthly breakdown or reporting date.</p>
      <div className="creative-account-summary-grid">{data.accountLevel.wholePeriodSummaries.filter((section) => section.platform === platform).map((section) => <article key={`${section.sourceFile}:${section.title}`}>
        <div><h4>{displayPlatform(section.platform)} · {section.title}</h4><small>{section.reportingScope}</small></div>
        <div className="creative-table-wrap"><table><thead><tr><th>Label</th>{section.columns.map((column) => <th className="num" key={column}>{column}</th>)}</tr></thead><tbody>
          {section.rows.map((row) => <tr key={row.label}><td>{row.label}</td>{row.values.map((value, index) => <td className="num" key={`${row.label}:${section.columns[index] ?? index}`}>{formatSummaryValue(value, section.title)}</td>)}</tr>)}
        </tbody></table></div>
      </article>)}</div>
    </details> : null}
  </section>;
}

function MetaPaid({ data }: { data: CreativeDashboard }) {
  const paid = data.paid.meta;
  const account = paid.accountSummary;
  const scope={client:data.brand.label,readSection:'Creative' as const,year:data.filter.year,month:data.filter.month};
  return <>
    <div className="creative-note accent"><b>Paid Meta subset for {data.brand.label}.</b> {paid.coverageLabel}. Metrics cover {paid.reportingPeriodLabel}; they are not assigned to the posts&apos; publication month. {paid.audit.identityRule}</div>
    <SectionAnatomy {...scope} number={1} label="Output" question="What was published, with how much effort" definition="Paid account summary and the separately supplied five-record detail subset.">
    <div className="creative-paid-source-grid creative-mt" aria-label="Available paid source metrics">
      <CreativeSourceMetric label="Paid posts" value={formatNumber(account.paidPostCount)} detail={`${paid.detailRecordCount} have ad-level detail`} />
      <CreativeSourceMetric label="Paid spend" value={formatAed(paid.totalSpendAed)} detail={`${paid.detailRecordCount}-record detail subset`} />
      <CreativeSourceMetric label="Paid clicks" value={formatNumber(paid.totalPaidClicks)} detail={`${paid.detailRecordCount}-record detail subset`} />
    </div></SectionAnatomy>
    <SectionAnatomy {...scope} number={2} label="Attention" question="Who saw it" definition="Matching paid account impressions and reach, never combined with organic views."><div className="creative-paid-source-grid">
      <CreativeSourceMetric label="Account paid impressions" value={formatNumber(account.paidImpressions)} detail="12-post account summary" />
      <CreativeSourceMetric label="Account paid reach" value={formatNumber(account.paidReach)} detail="12-post account summary" />
      <CreativeSourceMetric label="Paid frequency" value={formatRatio(account.frequency)} detail="Account impressions / account reach" />
    </div>
    {account.paidReachConflict ? <div className="creative-note creative-mt"><b>Paid reach source check.</b> Posts-summary reports {formatNumber(account.paidReach)}; performance-statistics reports {formatNumber(account.performancePaidReachControl)}. Posts-summary remains the configured basis.</div> : null}
    </SectionAnatomy><SectionAnatomy {...scope} number={3} label="Engagement" question="How people responded" definition="Paid comments, likes and matched detail CTR. Shares and saves were not supplied."><div className="creative-paid-source-grid">
      <CreativeSourceMetric label="Paid likes" value={formatNumber(account.paidLikes)} detail="Passive; excluded from earned actions" />
      <CreativeSourceMetric label="Paid comments" value={formatNumber(account.paidComments)} detail="Account summary; shares and saves missing" />
      <CreativeSourceMetric label="Average paid likes / post" value={formatNumber(account.averageLikesPerPaidPost)} detail="Supplied average-performance value" />
      <CreativeSourceMetric label="Average paid comments / post" value={formatNumber(account.averageCommentsPerPaidPost)} detail="Supplied average-performance value" />
      <CreativeSourceMetric label="Measured comment rate" value={formatPercent(account.measuredCommentRate, 4)} detail="Comments / account paid reach" />
      <CreativeSourceMetric label="Source engagement rate" value={formatSourcePercent(account.suppliedEngagementRatePercent)} detail="Supplied column; definition not provided" />
    </div>
    <div className="creative-grid three creative-mt">
      <CreativeMetricCard label="Paid CTR" value={formatPercent(paid.paidCtr, 3)} detail={`${formatNumber(paid.totalPaidClicks)} paid clicks / ${formatNumber(paid.totalPaidImpressions)} paid impressions`} />
      <CreativeMetricCard label="Paid active engagement" value="N/A" detail={`Measured comments / reach is ${formatPercent(account.measuredCommentRate, 4)}. Paid shares and saves are not supplied.`} unavailable />
      <CreativeMetricCard label="Earned actions" value="N/A" detail={`${formatNumber(account.paidComments)} paid comments are measured. Paid shares and saves are required but unavailable.`} unavailable />
    </div>
    </SectionAnatomy><SectionAnatomy {...scope} number={4} label="Top content" question="What worked and why" definition="Supplied paid creative records ordered by budget, not an approved organic Top 3 or a performance verdict.">
    <div className="creative-card creative-mt"><h3>Video creatives ranked by budget</h3><PaidCreativeGallery records={paid.videos} /></div>
    <div className="creative-card creative-mt"><h3>Static creatives ranked by budget</h3><PaidCreativeGallery records={paid.statics} /></div>
    <details className="creative-method">
      <summary>Full ad-level detail</summary>
      <div className="creative-table-wrap"><table className="creative-paid-table"><thead><tr><th>Post</th><th>Type</th><th className="num">Spend</th><th className="num">CTR</th><th className="num">Paid clicks</th><th className="num">Paid impressions</th><th className="num">Paid reach</th><th className="num">Paid comments</th></tr></thead><tbody>
        {paid.records.map((record) => <tr key={record.postId}><td title={record.caption ?? record.postId}>{compactLabel(record.caption ?? record.postId)}</td><td>{record.postType}</td><td className="num">{formatAed(record.spendAed)}</td><td className="num">{formatPercent(record.paidClicks != null && record.paidImpressions ? record.paidClicks / record.paidImpressions : null, 3)}</td><td className="num">{formatNumber(record.paidClicks)}</td><td className="num">{formatNumber(record.paidImpressions)}</td><td className="num">{formatNumber(record.paidReach)}</td><td className="num">{formatNumber(record.paidComments)}</td></tr>)}
      </tbody></table></div>
      <p>This table contains {paid.detailRecordCount} records while the supplied summary reports {paid.accountPaidPostCount ?? 'N/A'} paid posts. It is a partial detail extract and is not extrapolated.</p>
    </details>
    <details className="creative-method">
      <summary>How the paid metrics are computed</summary>
      <div className="creative-table-wrap"><table><thead><tr><th>Metric</th><th className="num">Value</th><th>Formula / availability</th></tr></thead><tbody>
        <tr><td>Paid CTR</td><td className="num">{formatPercent(paid.paidCtr, 3)}</td><td>Matching paid clicks / paid impressions</td></tr>
        <tr><td>Active engagement</td><td className="num">N/A</td><td>Paid shares and saves are not supplied</td></tr>
      </tbody></table></div>
      <p>Paid CTR uses matching detail totals: {formatNumber(paid.totalPaidClicks)} paid clicks / {formatNumber(paid.totalPaidImpressions)} paid impressions = {formatPercent(paid.paidCtr, 3)}. The account summary separately supplies {formatNumber(account.paidImpressions)} impressions, {formatNumber(account.paidReach)} reach, {formatNumber(account.paidLikes)} likes, {formatNumber(account.paidComments)} comments, and a {formatSourcePercent(account.suppliedEngagementRatePercent)} engagement-rate column. Its definition is not supplied, so it is displayed only as a source value. No Paid Creative score is generated.</p>
    </details>
    </SectionAnatomy>
  </>;
}

interface CreativeCardHistory {
  series: Array<number | null>;
  previous: number | null;
  current: number;
  period: string;
  kind: 'points' | 'relative';
  smallCountFloor?:number;
}
function CreativeSourceMetric({ label, value, detail, history }: { label: string; value: string; detail?: string; history?: CreativeCardHistory }) {
  return <div className="creative-card creative-paid-source"><span>{label}</span><strong><CountUpValue value={value}/></strong>
    {history ? <div className="creative-card-history"><DeltaLine previous={history.previous} current={history.current} period={history.period} kind={history.kind} smallCountFloor={history.smallCountFloor} /><SparkBars values={history.series} /></div> : null}
    {detail ? <small>{detail}</small> : null}</div>;
}

function MetaUnavailable({ message }: { message: string }) {
  return <>
    <div className="v2-search-await" role="status"><span className="v2-awaiting-dot"/><div><b>AWAITING</b> {message} · Owner: Media team. No paid ad-level measurements are substituted from other periods.</div></div>
    <details className="creative-method"><summary>Paid reporting source requirements</summary>
      <p>Paid CTR and spend-ranked creatives require the approved platform ad-level export with a matching reporting period. Annual or unrelated campaign totals must not be shown as monthly results.</p>
    </details>
  </>;
}

function OverallMethod({ data }: { data: CreativeDashboard }) {
  return <details className="creative-method creative-overall-method">
    <summary>Data coverage and calculation notes</summary>
    <p>No composite Creative score or 0-100 component scores are generated. Organic and Paid display only compatible raw metrics from their respective sources.</p>
    {data.brand.id === 'union-coop' ? <p><b>Organic source selection:</b> {data.sourceAudit.sourceSelectionRule} {data.sourceAudit.conflictingPostCount} Post IDs contain conflicting values and are reported without double-counting.</p> : <p>Account observations, whole-export summaries and paid detail are separate source grains. Missing post-level metrics are not inferred.</p>}
    {data.paid.meta.available ? <p><b>Paid source coverage:</b> {data.paid.meta.coverageLabel}. Paid metrics are kept under {data.brand.label} and are not combined with another Brand or reporting grain.</p> : null}
  </details>;
}

function numberParam(value: string | null): number | undefined {
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function formatPercent(value: number | null, digits: number): string {
  return value == null ? 'N/A' : `${(value * 100).toFixed(digits)}%`;
}

function formatSourcePercent(value: number | null): string {
  return value == null ? 'N/A' : `${value.toFixed(2)}%`;
}

function formatRatio(value: number | null): string {
  return value == null ? 'N/A' : `${value.toFixed(2)}x`;
}

function formatNumber(value: number | null): string {
  return value == null ? 'N/A' : value.toLocaleString('en-US', { maximumFractionDigits: 0 });
}

function formatAed(value: number | null): string {
  return value == null ? 'N/A' : `AED ${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatAccountMetric(value: number | null, aggregation: CreativeAccountMetricSummary['aggregation']): string {
  if (value == null) return 'N/A';
  return value.toLocaleString('en-US', { maximumFractionDigits: aggregation === 'daily-average-and-peak' ? 1 : 0 });
}

function formatSummaryValue(value: number | null, title: string): string {
  if (value == null) return 'N/A';
  const percentageSection = /audience|countries|cities|gender|age/i.test(title);
  return `${value.toLocaleString('en-US', { maximumFractionDigits: 1 })}${percentageSection ? '%' : ''}`;
}

function formatShortDate(value: string | null): string {
  return value ? new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`)) : 'N/A';
}

function displayPlatform(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function creativeReadsClient(brand?: string): string {
  return brand === 'union-coop' ? 'Union Coop' : brand === 'pocari-sweat' ? 'Pocari Sweat' : brand === 'souq-al-bahar' ? 'Souq Al Bahar' : brand === 'souq-al-jubair' ? 'Souq Al Jubair' : brand === 'souq-al-haraj' ? 'Souq Al Haraj' : brand === 'souq-al-jubail' ? 'Souq Al Jubail' : 'Union Coop';
}

function compactLabel(value: string): string {
  const clean = value.replace(/\s+/g, ' ').trim();
  return clean.length > 46 ? `${clean.slice(0, 45)}…` : clean;
}


/** User-facing diagnosis without exposing internal parser paths or stack traces. */
function creativeRequestError(error: unknown, endpoint: 'options' | 'dashboard'): string {
  if (isAxiosError(error)) {
    if (!error.response) return 'The Creative API is unreachable. Start the Express server on port 5000 (npm run dev --workspace server) and retry.';
    if (error.response.status >= 500) return `Creative ${endpoint} failed on the server (HTTP ${error.response.status}). Review the server terminal for the workbook import error.`;
    return `Creative ${endpoint} request failed (HTTP ${error.response.status}). Check the requested reporting period and API route.`;
  }
  return `Creative ${endpoint} could not be loaded. Check the Express server log and retry.`;
}
