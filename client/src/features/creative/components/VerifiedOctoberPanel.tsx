import { ApprovedAssetImage } from '../../../components/ApprovedAssetImage';
import { useState } from 'react';
import { ApprovedTopContent } from './ApprovedTopContent';
import { AwaitingLine, SectionAnatomy, DeltaLine, SparkBars } from '../../../components/v2/Reporting';
import { http } from '../../../api/http';
import type { CreativeDashboard } from '../../../types/creative';
import { verifiedActionMix } from './action-mix';
import { supplied, numeric, format, publishingBreakdown, metricNumber } from './verified-metric-format';
type October=NonNullable<CreativeDashboard['verifiedOctober']>;

type ChannelMetric = October['channels'][number];

function VerifiedMetricCard({row,period,series}:{row:ChannelMetric;period:string;series:Array<number|null>}) {
 const breakdown=publishingBreakdown(row.metric,row.october);
 const current=metricNumber(row.metric,row.october), previous=metricNumber(row.metric,row.september);
 const reportedChange=numeric(row.delta);
 const kind=typeof row.october==='string'&&row.october.trim().endsWith('%')?'points':'relative';
 const comparable=previous!==null&&current!==null&&((typeof row.september==='string'&&row.september.trim().endsWith('%'))===(kind==='points'));
 return <article className="creative-card creative-kpi verified-metric-card">
  <span className="creative-kpi-label">{row.metric.replace(/^Published.*$/,'Published this month')}</span>
  <strong className={`creative-kpi-value${!supplied(row.october)?' unavailable':''}`}>{breakdown?format(breakdown.total):format(row.october)}</strong>
  {breakdown?<div className="verified-publishing-breakdown">{breakdown.parts.map(part=><div key={part.label}><strong>{format(part.count)}</strong><span>{part.label}</span></div>)}</div>:null}
  {comparable?<div className="creative-card-history"><DeltaLine previous={previous} current={current} period={period} kind={kind}/></div>:supplied(row.september)&&supplied(row.october)?<p className="creative-kpi-detail">{format(row.september)} → {format(row.october)} · vs {period}</p>:supplied(row.delta)?<p className="creative-kpi-detail verified-reported-change">Reported change: <b className={reportedChange!==null&&reportedChange<0?'negative':reportedChange!==null&&reportedChange>0?'positive':''}>{format(row.delta)}</b></p>:null}
  {series.every(v=>v===null||v>=0)?<SparkBars values={series}/>:null}
  {supplied(row.note)?<small className="creative-kpi-detail">{row.note}</small>:null}
 </article>;
}

export function VerifiedOctoberPanel({data,paid=false}:{data:October;paid?:boolean}) {
 const platforms=[...new Set(data.channels.filter(r=>r.platform!=='All').map(r=>r.platform))];
 const [choice,setSelected]=useState(platforms[0]??'Instagram');
 const selected=platforms.includes(choice)?choice:platforms[0];
 const rows=data.channels.filter(r=>r.platform===selected);
 const mix=verifiedActionMix(rows.find(r=>/^interactions(?: \(total\))?$/i.test(r.metric))?.note);
 const year=data.year??2026,month=data.month??10;
 const previousPeriod=new Intl.DateTimeFormat('en-GB',{month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(year,month-2,1)));
 const scope={client:'Union Coop',readSection:'Creative' as const,year,month};
 const metricSeries=(row:October['channels'][number])=>Array.from({length:8},(_,index)=>{
  const date=new Date(Date.UTC(year,month-8+index,1));const nextDate=new Date(Date.UTC(year,month-7+index,1));
  const match=(y:number,m:number)=>data.history?.find(h=>h.year===y&&h.month===m)?.channels.find(r=>r.platform===row.platform&&r.metric===row.metric);
  // Prefer a directly observed month; only use an explicitly supplied preceding-month comparator otherwise.
  const value=index===7?row.october:match(date.getUTCFullYear(),date.getUTCMonth()+1)?.october??(index===6?row.september:match(nextDate.getUTCFullYear(),nextDate.getUTCMonth()+1)?.september);
  return metricNumber(row.metric,value);
 });
 const cards=(items:October['channels'])=>items.length?<div className="verified-metric-grid">{items.map(r=><VerifiedMetricCard key={r.metric} row={r} period={previousPeriod} series={metricSeries(r)}/>)}</div>:<p className="creative-support">No matching metrics supplied for this platform and month.</p>;
 if(paid)return <div className="verified-monthly-panel"><SectionAnatomy {...scope} number={1} label="Paid activity" question="What was spent and delivered" definition="Confirmed line items only; delivery limitations as supplied."><div className="creative-card creative-kpi verified-metric-card verified-paid-total"><span className="creative-kpi-label">Confirmed paid expenditure</span><strong className="creative-kpi-value">{data.paid.length?`AED ${format(data.paid.reduce((sum,r)=>sum+r.spend,0))}`:'n/a'}</strong></div><div className="verified-metric-grid">{data.paid.map(r=><article className="creative-card creative-kpi verified-metric-card" key={r.name}><span className="creative-kpi-label">{r.name}</span><strong className="creative-kpi-value">AED {format(r.spend)}</strong><p className="creative-kpi-detail">Delivery: {r.delivery} · Cost per 1,000 views: {r.cost}</p>{r.note?<small className="creative-kpi-detail">{r.note}</small>:null}</article>)}</div></SectionAnatomy></div>;
 return <div className="verified-monthly-panel"><div className="creative-subtabs" role="group" aria-label="Verified monthly platform">{platforms.map(p=><button key={p} type="button" aria-pressed={p===selected} className={p===selected?'active':''} onClick={()=>setSelected(p)}>{p}</button>)}</div>
 <SectionAnatomy {...scope} number={1} label="Output" question="What was published, with how much effort" definition="Verified monthly publishing counts, not post-level scoring.">{cards(rows.filter(r=>/published/i.test(r.metric)).sort((a,b)=>Number(/total|^published$/i.test(b.metric))-Number(/total|^published$/i.test(a.metric))))}</SectionAnatomy>
 <SectionAnatomy {...scope} number={2} label="Attention" question="Who saw it" definition="Platform-native observations. Platforms never combined.">{cards(rows.filter(r=>/reach|views|impressions|followers|page likes/i.test(r.metric)&&!/engagement/i.test(r.metric)))}</SectionAnatomy>
 <SectionAnatomy {...scope} number={3} label="Engagement" question="How people responded" definition="Platform-specific definitions; supplied aggregate contest split shown separately.">{cards(rows.filter(r=>!/published/i.test(r.metric)&&!(/reach|views|impressions|followers|page likes/i.test(r.metric)&&!/engagement/i.test(r.metric))))}{mix.length?<div className="creative-card creative-mt verified-action-mix"><h3>What the actions were</h3><p className="creative-support">{selected} · shares, comments and saves only · {format(mix.reduce((sum,row)=>sum+row.count,0))} actions. Reactions excluded.</p>{mix.map(row=><div className="verified-action-row" key={row.label}><span>{row.label}</span><b>{format(row.count)} · {row.share.toFixed(1)}%</b><div className="v2-share-track" role="img" aria-label={`${row.label}: ${row.share.toFixed(1)}%`}><i style={{width:`${row.share}%`}}/></div></div>)}</div>:null}<div className="creative-card creative-mt verified-aggregate"><h3>Cross-platform aggregate metrics</h3><p className="creative-support">Supplied overall context · independent of platform selection.</p><div className="verified-metric-grid">{data.channels.filter(r=>r.platform==='All').map(r=><VerifiedMetricCard key={r.metric} row={r} period={previousPeriod} series={metricSeries(r)}/>)}{data.contest.map(r=><article className="creative-kpi verified-contest-card" key={r.measure}><span className="creative-kpi-label">{r.measure}</span><strong className="creative-kpi-value">{format(r.value)}</strong>{r.note?<small className="creative-kpi-detail">{r.note}</small>:null}</article>)}</div></div></SectionAnatomy>
 <SectionAnatomy {...scope} number={4} label="Top content" question="What worked and why" definition="Imported content records and factors; no inferred analyst verdict."><p>Cross-platform imported Top 3 · source ranking, independent of platform selection.</p><ApprovedTopContent items={data.top.map(r=>({...r,metrics:`${r.delivery} · Interactions: ${format(r.interactions)}`}))}/><div className="creative-card creative-mt"><h3>Top / Core / Low bands</h3><div className="creative-table-wrap"><table><thead><tr><th>Platform</th><th>Format</th><th>Top</th><th>Core</th><th>Low</th><th>Median interactions</th></tr></thead><tbody>{data.bands.filter(r=>r.platform===selected).map(r=><tr key={`${r.platform}-${r.format}`}><td>{r.platform}</td><td>{r.format}</td><td>{r.top}</td><td>{r.core}</td><td>{r.low}</td><td>{format(r.median)}</td></tr>)}</tbody></table></div>{(['Top','Core','Low'] as const).map(band=>{const assets=(data.bandAssets??[]).filter(a=>a.platform===selected&&a.band===band);return assets.length?<section key={band}><h4>{band} · approved images</h4><div className="creative-gallery">{assets.map(a=><article className="creative-card" key={a.thumbnail}><ApprovedAssetImage className="creative-image" src={http.getUri({url:a.thumbnail})} alt={a.caption||`${a.format} ${band}`} loading="lazy"/><p>{a.caption}</p></article>)}</div></section>:null;})}{!(data.bandAssets??[]).some(a=>a.platform===selected)?<AwaitingLine status="not supplied" source="Approved band wall thumbnails for this platform" owner="Creative team"/>:null}</div></SectionAnatomy></div>;
}
