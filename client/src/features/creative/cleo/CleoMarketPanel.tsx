import { AwaitingLine } from '../../../components/v2/Reporting';
import { isAxiosError } from 'axios';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { http } from '../../../api/http';
import type { CleoSnapshot, CleoQuestion } from './cleo-types';
import './cleo-market.css';

const SOURCE = 'Source: CLEO - single-source, not independently verifiable.';
const number = (value: number) => value.toLocaleString('en-US');
const display = (value: number | null) => value === null ? 'n/a (not cited)' : value.toFixed(1);

const frequencyLabel=(rate:number)=>rate===0?"Not cited":rate>=50?"Cited often":"Sometimes";
const captureState = (row:CleoQuestion) => row.unionCoopCitations > 0 ? (/^recommended$/i.test(row.result.trim()) ? 'Recommended' : 'Cited') : 'Not cited';
function Share({value, label, own=false}:{value:number;label?:string;own?:boolean}) {
  return <td className={own?'cleo-own-share':undefined}>{label??`${value}%`}<div className="v2-share-track" aria-hidden="true"><i style={{width:`${Math.max(0,Math.min(100,value))}%`}}/></div></td>;
}
function SourceLine({ window, capture }: { window: string; capture: string }) {
  return <p className="cleo-source">{SOURCE}<span><b className="cleo-window-chip">{window}</b> · Captured {capture}</span></p>;
}
function Stat({ label, value, detail, window, capture }: { label: string; value: string; detail: string; window: string; capture: string }) {
  return <article className="cleo-card"><div className="cleo-overline">{label}</div><strong className="cleo-number">{value}</strong><p>{detail}</p><SourceLine window={window} capture={capture} /></article>;
}
function Heading({ title, caption }: { title: string; caption?: string }) {
  return <div className="cleo-card-heading"><h4>{title}</h4>{caption ? <span className="cleo-window-chip">{caption}</span> : null}</div>;
}
export function CleoMarketPanel() {
  const [captureDate, setCaptureDate] = useState<string>();
  const query = useQuery({
    queryKey: ['creative', 'cleo', captureDate],
    queryFn: async () => (await http.get<{ data: CleoSnapshot }>('/creative/cleo', { params: { brand: 'union-coop', ...(captureDate ? { captureDate } : {}) } })).data.data,
    staleTime: 120000,
  });
  const data = query.data;
  const frequency=new Map([...(data?.engineSupport??"").matchAll(/(ChatGPT Search|Claude|Google AI Overviews|Perplexity)\s+(\d+(?:\.\d+)?)%/gi)].map(m=>[m[1]?.toLowerCase(),Number(m[2])]));
  const positionCell=(brand:string,engine:string,value:number|null)=>{const rate=frequency.get(engine.toLowerCase());return <td>{display(value)}{brand.toLowerCase()==='union coop'&&rate!==undefined?<small className="cleo-frequency-band">{frequencyLabel(rate)} · {rate}% (latest week)</small>:null}</td>;};
  return <section className="cleo-market" aria-label="What the market is asking">
    <header className="cleo-heading"><div><div className="cleo-eyebrow">UNSCORED CONTEXT · UNION COOP ONLY</div><h3>What the market is asking</h3><p>AI-generated answers about UAE groceries. These are single-source visibility observations, not a performance score.</p></div>
      {data && <label className="cleo-capture"><span>Monthly capture</span><select aria-label="CLEO capture date" value={captureDate ?? data.captureDate} onChange={(e) => setCaptureDate(e.target.value)}>{data.availableCaptures.map((date) => <option key={date} value={date}>{date}</option>)}</select></label>}
    </header>
    {query.isLoading ? <div className="cleo-awaiting">Loading the approved CLEO import...</div> : query.isError || !data ? (query.isError&&(!isAxiosError(query.error)||query.error.response?.status!==404)?<AwaitingLine status="load failed" source="AI-search data could not be retrieved from the API."/>:captureDate?<AwaitingLine status="no matching records" source="No AI-search records for the selected capture."/>:<AwaitingLine sourceKey="cleo" source="Approved AI-search capture is unavailable in the active import." owner="Data team"/>) : <>
      <div className="cleo-stats cleo-window-groups"><section><h4>{data.windowLabels.topics}</h4><div className="cleo-window-cards">
        <Stat label="Share of AI voice" value={`${data.allTopics.shares.unionCoop}%`} detail={`${number(data.allTopics.answers)} answers · Carrefour ${data.allTopics.shares.carrefour}% · LuLu ${data.allTopics.shares.lulu}%`} window={data.windowLabels.topics} capture={data.captureDate} />
        <Stat label="Cooperative supermarkets" value={`${data.topics.find((row) => row.topic === 'Cooperative supermarkets')?.shares.unionCoop ?? 'n/a'}%`} detail={(() => { const row = data.topics.find((r) => r.topic === 'Cooperative supermarkets'); return row ? `${row.answers} answers · ${row.leader}` : 'Category not supplied'; })()} window={data.windowLabels.topics} capture={data.captureDate} />
        </div></section><section><h4>{data.windowLabels.funnel}</h4><div className="cleo-window-cards"><Stat label="AI visibility · recommended" value={data.funnel.find((row) => /recommended/i.test(row.stage))?.shareDisplay ?? 'n/a'} detail={`${data.funnel[0] ? number(data.funnel[0].count) : 'n/a'} answers analysed · ${(() => { const row = data.funnel.find((entry) => /recommended/i.test(entry.stage)); return row ? number(row.count) : 'n/a'; })()} recommendations`} window={data.windowLabels.funnel} capture={data.captureDate} />
        </div></section><section><h4>{data.windowLabels.domains}</h4><div className="cleo-window-cards"><Stat label="Your site in AI citations" value={data.domains[0] ? `#${data.domains[0].rank} · ${data.domains[0].shareDisplay}` : 'n/a'} detail={data.domains[0] ? `${number(data.domains[0].citations)} citations · trend ${data.domains[0].trendDisplay}` : 'Not supplied'} window={data.windowLabels.domains} capture={data.captureDate} />
      </div></section></div>
      <article className="cleo-card cleo-wide"><Heading title="AI voice by category" caption={`${data.windowLabels.topics} · ${data.allTopics.answers} all-topic answers`} /><div className="cleo-scroll"><table><thead><tr><th>Topic</th><th>Answers</th><th className="cleo-own-share">Union Coop</th><th>Carrefour</th><th>LuLu</th><th>Spinneys</th><th>Waitrose</th><th>Other</th><th>Leader</th></tr></thead><tbody>{data.topics.map((row) => <tr key={row.topic}><th>{row.topic}</th><td>{number(row.answers)}</td><Share value={row.shares.unionCoop} own/><Share value={row.shares.carrefour}/><Share value={row.shares.lulu}/><Share value={row.shares.spinneys}/><Share value={row.shares.waitrose}/><Share value={row.shares.other} label={row.otherDisplay}/><td>{row.leader}</td></tr>)}</tbody></table></div><SourceLine window={data.windowLabels.topics} capture={data.captureDate} /></article>
      <div className="cleo-bottom-grid">
        <article className="cleo-card"><Heading title="Visibility funnel" caption={data.windowLabels.funnel} /><div className="cleo-stage-list">{data.funnel.map((row) => <div key={row.stage}><span>{row.stage}</span><b>{number(row.count)} <small>({row.shareDisplay})</small></b></div>)}</div><SourceLine window={data.windowLabels.funnel} capture={data.captureDate} /></article>
        <article className="cleo-card"><Heading title="Citations and recommendations" caption="Different source windows" /><div className="cleo-stage-list">{data.domains.slice(0, 3).map((row) => <div key={row.domain}><span>#{row.rank} {row.domain}</span><b>{number(row.citations)} · {row.shareDisplay}</b></div>)}</div>{data.funnelSupport && <p className="cleo-context">{data.funnelSupport}</p>}<SourceLine window={`${data.windowLabels.domains} citations; ${data.windowLabels.funnel} recommendations`} capture={data.captureDate} /></article>
      </div>
      <article className="cleo-card cleo-wide"><Heading title="Questions people ask AI" caption={`${data.questions.length} imported questions · ${data.windowLabels.questions}`} /><p className="cleo-context">{["Recommended","Cited","Not cited"].map(state=>`${state}: ${data.questions.filter(row=>captureState(row)===state).length}`).join(" · ")}</p><div className="cleo-scroll"><table><thead><tr><th>Question</th><th>Union Coop position</th><th>Top cited competitor</th><th>Competitor position</th><th>Union Coop citations</th><th>Capture state</th></tr></thead><tbody>{[...data.questions].sort((a,b)=>['Recommended','Cited','Not cited'].indexOf(captureState(a))-['Recommended','Cited','Not cited'].indexOf(captureState(b))).map((row, index) => <tr key={`${row.question}-${index}`}><td className="cleo-question">{row.question}</td><td>{row.unionCoopPosition}</td><td>{row.competitor ?? 'n/a (none cited)'}</td><td>{row.competitorPosition ?? 'n/a (none cited)'}</td><td>{number(row.unionCoopCitations)} / {number(row.totalCitations)}</td><td>{captureState(row)}</td></tr>)}</tbody></table></div><SourceLine window={data.windowLabels.questions} capture={data.captureDate} /></article>
      <div className="cleo-bottom-grid">
        <article className="cleo-card"><Heading title="Position by AI engine" caption={`${data.windowLabels.positions} · lower is better`} /><div className="cleo-scroll"><table><thead><tr><th>Brand</th><th>Google AIO</th><th>Perplexity</th><th>Claude</th><th>ChatGPT Search</th></tr></thead><tbody>{data.positions.map((row) => <tr key={row.brand}><th>{row.brand}</th>{positionCell(row.brand,"Google AI Overviews",row.googleAio)}{positionCell(row.brand,"Perplexity",row.perplexity)}{positionCell(row.brand,"Claude",row.claude)}{positionCell(row.brand,"ChatGPT Search",row.chatgptSearch)}</tr>)}</tbody></table></div>{data.engineSupport && <><p className="cleo-context">{data.engineSupport}</p><div className="cleo-stage-list"><h5>Union Coop citation frequency · latest week</h5>{[...data.engineSupport.matchAll(/(ChatGPT Search|Claude|Google AI Overviews|Perplexity)\s+(\d+(?:\.\d+)?)%/gi)].map(m=><div key={m[1]}><span>{m[1]}</span><b>{m[2]}% · {frequencyLabel(Number(m[2]))}</b><div className="v2-share-track"><i style={{width:`${Math.max(0,Math.min(100,Number(m[2])))}%`}}/></div></div>)}<small>Display rule (provisional): cited often = at least 50% of answers; sometimes = above 0% and below 50%; not cited = 0%. Latest-week rates only, not 30-day positions.</small></div></>}<SourceLine window={data.windowLabels.positions} capture={data.captureDate} /></article>
        <article className="cleo-card"><Heading title="Language of the market" caption={`${data.windowLabels.language} · AI search terms`} /><div className="cleo-phrases">{data.language.map((row) => <div key={row.phrase}><span>{row.phrase}</span><b>{number(row.searches)}</b><small>{number(row.distinctQuestions)} distinct questions</small></div>)}</div><SourceLine window={data.windowLabels.language} capture={data.captureDate} /></article>
      </div>
      <footer className="cleo-footer"><strong>Import: {data.sourceFile}</strong><span>Capture {data.captureDate}. No composite GEO score, Sentiment or editorial threat ratings. Like-for-like deltas only after a second verified capture.</span><p>{data.caveats.join(' ')}</p></footer>
    </>}
  </section>;
}
