interface LaunchGroup { startDate: string; count: number }
/** Each x coordinate is derived from the date, not from the row index. */
export function LaunchTimeline({groups}:{groups:LaunchGroup[]}) {
  const points=groups.map(row=>({...row,time:Date.parse(`${row.startDate}T00:00:00Z`)})).filter(row=>Number.isFinite(row.time)&&row.count>0).sort((a,b)=>a.time-b.time);
  if(!points.length)return <p className="v2-section-definition">No dated ad starts available for this capture; dates are not inferred.</p>;
  const first=points[0]!,last=points[points.length-1]!;
  const span=last.time-first.time;
  const peak=Math.max(...points.map(row=>row.count));
  const width=Math.max(540,Math.min(2000,Math.ceil(span/86400000)*12+80));
  const fmt=(date:string)=>new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(`${date}T00:00:00Z`));
  return <><div className="v2-launch-scroll"><svg role="img" aria-label="Ad starts by date and count" viewBox={`0 0 ${width} 112`} style={{minWidth:width}}><line x1="30" x2={width-30} y1="90" y2="90" stroke="#aab5ad"/>{points.map(row=>{const x=span?30+(row.time-first.time)/span*(width-60):width/2;const height=row.count/peak*70;return <g key={row.startDate}><title>{fmt(row.startDate)}: {row.count} ads</title><rect x={x-3} y={90-height} width="6" height={height} fill="#8b6a32"/></g>;})}<text x="30" y="107" fontSize="10" fill="#43504a">{fmt(first.startDate)}</text>{span>0?<text x={width-30} y="107" textAnchor="end" fontSize="10" fill="#43504a">{fmt(last.startDate)}</text>:null}</svg></div><details className="v2-launch-data"><summary>View exact launch dates and counts</summary><ul>{points.map(row=><li key={row.startDate}>{fmt(row.startDate)}: {row.count} ads</li>)}</ul></details></>;
}
