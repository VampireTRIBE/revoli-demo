import { useQuery } from '@tanstack/react-query';
import { http } from '../../api/http';
import type { TblReadsResponse } from '../../types/reads';
import './tbl-reads.css';
interface Props { client:string; section:'Media'|'Creative'|'Consumer'|'Competition'; year?:number; month?:number; archive?:boolean; linkedCard?:string; }
export function TblReadsStrip({client,section,year,month,archive=false,linkedCard}:Props) {
 const query=useQuery({queryKey:['tbl-reads',client,section,year,month,archive],queryFn:async()=> (await http.get<{data:TblReadsResponse}>('/reads',{params:{client,section,year,month,archive:String(archive)}})).data.data,enabled:Boolean(client&&year&&month!==undefined)});
 const annual=useQuery({queryKey:['tbl-reads-annual',client,section,year],queryFn:async()=> (await http.get<{data:TblReadsResponse}>('/reads',{params:{client,section,year,month:0}})).data.data,enabled:Boolean(client&&year&&month&& !archive)});
 const reads=(linkedCard ? query.data?.sectionReads ?? query.data?.reads ?? [] : query.data?.reads ?? []).filter(r=>!linkedCard||r.linkedCard.toLowerCase()===linkedCard.toLowerCase()).slice(0,3);
 const annualRows=month&&!archive?annual.data?.reads??[]:[];
 const period=year&&month?new Intl.DateTimeFormat('en-GB',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(year,month-1,1))):String(year??'');
 if(archive&&linkedCard)return <>{reads.map(r=><p className="v2-section-highlight" key={r.order}><b>Highlights this month · Archive</b> {r.bullet}</p>)}</>;
 return <>{reads.length>0&&<section className="v2-highlights-hero" aria-label="Approved highlights"><p className="v2-hero-eyebrow">{archive?'Highlights this month · Archive':month?`Highlights this month · ${period}`:`Year so far · ${year}`}</p>{month&&!archive?<h2>{reads[0]?.bullet}</h2>:<p>{reads[0]?.bullet}</p>}{reads.slice(1).map((r,i)=><p key={i}>{r.bullet}</p>)}</section>}{annualRows.length>0&&<section className="v2-year-context"><h3>Year so far · {year}</h3>{annualRows.map((r,i)=><p key={i}>{r.bullet}</p>)}</section>}</>;
}
