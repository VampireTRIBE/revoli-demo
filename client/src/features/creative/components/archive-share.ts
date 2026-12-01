import type { CreativeAccountSummarySection } from '../../../types/creative';

/** Explicit contracts for supplied Souqs archive CSVs. Audience values are
 * already percentages of the underlying audience, not shares of the top 10.
 * Never sum heterogeneous account metrics or normalize incomplete top lists. */
export function archiveColumnRule(section:CreativeAccountSummarySection,column:number):'reported-percent'|'share-of-rows'|null {
  if(!['souq-al-jubair','souq-al-bahar'].includes(section.brandId))return null;
  const title=section.title.trim().toLowerCase();
  const columnName=section.columns[column]?.trim().toLowerCase();
  if((title==='top countries'||title==='top cities')&&columnName==='value')return 'reported-percent';
  if(title==='age & gender'&&(columnName==='men'||columnName==='women'))return 'reported-percent';
  if(['published content','content interactions','views'].includes(title)&&columnName==='value')return 'share-of-rows';
  return null;
}
export function archiveShare(section:CreativeAccountSummarySection,column:number,value:number|null|undefined) {
  const rule=archiveColumnRule(section,column);
  if(value==null||!Number.isFinite(value)||value<0||!rule)return null;
  if(rule==='reported-percent')return value<=100?{percent:value,label:'Reported share of audience'}:null;
  if(section.rows.some(row=>/^(?:total|all|grand total)$/i.test(row.label)))return null;
  const values=section.rows.map(row=>row.values[column]);
  if(values.some(v=>v==null||!Number.isFinite(v)||v<0))return null;
  const total=values.reduce<number>((sum,v)=>sum+(v??0),0);
  return total>0?{percent:100*value/total,label:'Share of supplied format rows'}:null;
}
