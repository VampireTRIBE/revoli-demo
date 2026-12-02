interface ScopedHighlight {linkedCard:string;competitorScope?:string;captureDate?:string;channel?:string}
export function matchesCompetitionHighlight(row:ScopedHighlight,competitor:string,channel:string,date:string):boolean {
 // Legacy workbook has no explicit scope columns. Map only its known link/date combinations.
 const link=row.linkedCard.toLowerCase().trim();
 const legacy=({
  'competitor activity': ['2026-10-01','Meta','edit-by-ahmed-seddiqi'],
  'longest-running ads': ['2026-10-01','Meta','edit-by-ahmed-seddiqi'],
  'language mix': ['2026-10-01','Meta','carrefour-uae|lulu-hypermarket'],
  'theme mix': ['2026-10-01','Meta','carrefour-uae|lulu-hypermarket'],
  'google capture 18 nov': ['2026-11-18','Google','edit-by-ahmed-seddiqi'],
  'capture 18 nov': ['2026-11-18','Meta','carrefour-uae|lulu-hypermarket'],
 } as Record<string,string[]>)[link];
 const explicit=Boolean(row.competitorScope||row.captureDate||row.channel);
 const scope=explicit?row.competitorScope:legacy?.[2];
 const normalized=(v:string)=>v.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 return Boolean(scope&&(explicit?row.captureDate:legacy?.[0])===date&&(explicit?row.channel:legacy?.[1])?.toLowerCase()===channel.toLowerCase()&&scope.split(/[|,;]/).map(normalized).includes(competitor));
}
