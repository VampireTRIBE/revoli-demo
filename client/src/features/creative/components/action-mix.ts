/** Parse the explicitly named three active action counts from a verified monthly note.
 * Exclude reactions; never infer the mix from engagement rate or total interactions. */
export function verifiedActionMix(note: string | null | undefined) {
  const labels=['Shares','Comments','Saves'] as const;
  const counts=labels.map(label=>{
    const match=new RegExp(`(?:^|[/;])\\s*(\\d[\\d,]*)\\s+${label}\\s*(?=$|[/;])`,'gi');
    const found=[...(note??'').matchAll(match)];
    if(found.length!==1||!found[0]?.[1])return null;
    const count=Number(found[0][1].replace(/,/g,''));
    return Number.isSafeInteger(count)&&count>=0?{label,count}:null;
  });
  if(counts.some(row=>row===null))return [];
  const rows=counts.flatMap(row=>row?[row]:[]);
  const total=rows.reduce((sum,row)=>sum+row.count,0);
  return total>0?rows.map(row=>({...row,share:100*row.count/total})):[];
}
