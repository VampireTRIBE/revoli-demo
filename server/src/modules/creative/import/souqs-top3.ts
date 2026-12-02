import { existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import XLSX from 'xlsx';
import { approvedThumbnail } from './approved-assets.js';
import { importedData } from '../../../config/imported-data.js';
export interface SouqTop3 {brand:string;period:string;rank:number;date:string;platform:string;format:string;caption:string;views:number|null;interactions:number|null;reach:string;factors:string;prose:string;thumbnail:string|null;}
function parse():SouqTop3[]{
 const directory=[process.cwd(),resolve(process.cwd(),'..')].map(root=>resolve(root,'spreadsheets data/creative/souqs')).find(existsSync);
 if(!directory)return [];
 const files=readdirSync(directory).filter(name=>/^Souqs-Top3.*\.xlsx$/i.test(name)).sort();
 const all:SouqTop3[]=files.flatMap<SouqTop3>(filename=>{
 const file=resolve(directory,filename);
 const sheet=XLSX.readFile(file,{cellDates:true}).Sheets.Top3;
 if(!sheet)throw new Error('Souqs Top3 sheet missing');
 const s=(v:unknown)=>String(v??'');const n=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)?v:null;
 return XLSX.utils.sheet_to_json<Record<string,unknown>>(sheet,{defval:null}).flatMap<SouqTop3>(r=>{
  const brand=s(r.Souq).trim(),period=s(r['Period (YYYY-MM)']).trim(),rank=n(r.Rank);
  const date=r['Post date'] instanceof Date?r['Post date'].toISOString().slice(0,10):s(r['Post date']).trim();
  if(!['Souq Al Jubair','Souq Al Bahar'].includes(brand)||!/^20\d{2}-(0[1-9]|1[0-2])$/.test(period)||rank===null||![1,2,3].includes(rank)||s(r['Signed (YES/NO)']).trim().toUpperCase()!=='YES'||!r.Platform||!r.Format||!date.startsWith(period+'-')||!/^20\d{2}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||n(r.Views)===null||n(r.Interactions)===null)return [];
  return [{brand,period,rank,date,platform:s(r.Platform),format:s(r.Format),caption:s(r['Caption (short)']),views:n(r.Views),interactions:n(r.Interactions),reach:s(r['Reach (or n/a + reason)']),factors:s(r['Imported factors (format / day / daypart)']),prose:s(r['Why it worked (signed prose)']),thumbnail:approvedThumbnail(file,brand.toLowerCase().replace(/ /g,'-'),period,r['Thumbnail file'])}];
 });
 });
 return [...new Map<string,SouqTop3>(all.map(r=>[`${r.brand}|${r.period}|${r.rank}`,r])).values()].sort((a,b)=>a.rank-b.rank);
}
export function getSouqTop3(){return importedData('souqTop3',parse);}
