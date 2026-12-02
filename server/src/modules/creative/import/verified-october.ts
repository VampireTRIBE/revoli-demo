import { existsSync, readdirSync }  from 'node:fs';
import { resolve, basename } from 'node:path';
import XLSX from 'xlsx';
import { approvedThumbnail } from './approved-assets.js';
import { importedData } from '../../../config/imported-data.js';
export interface VerifiedOctober {
  sourceFile:string;
  year?:number;month?:number;
  channels:Array<{platform:string;metric:string;october:string|number;september:string|number|null;delta:string|null;note:string|null}>;
  bands:Array<{platform:string;format:string;top:number;core:number;low:number;median:number|null;note:string|null}>;
  bandAssets?:Array<{platform:string;format:string;band:"Top"|"Core"|"Low";caption:string;thumbnail:string}>;
  history?:Array<{year:number;month:number;channels:VerifiedOctober["channels"]}>;
  top:Array<{rank:number;platform:string;date:string;format:string;description:string;interactions:number|null;delivery:string;factors:string;thumbnail?:string|null;prose?:string|null}>;
  paid:Array<{name:string;spend:number;delivery:string;cost:string;note:string|null}>;
  contest:Array<{measure:string;value:string|number;note:string|null}>;
}
const months=['January','February','March','April','May','June','July','August','September','October','November','December'];
const str=(v:unknown)=>String(v??'');
const nullable=(v:unknown)=>v==null||v===''?null:String(v);
const num=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)?v:null;
const scalar=(v:unknown):string|number=>typeof v==='number'?v:str(v);
function parseVerifiedMonth(file:string,year:number,month:number):VerifiedOctober {
 const sourceFile=basename(file);
 const monthName=months[month-1]??'';
 const currentColumn=`${monthName.slice(0,3)} ${year}`;
 const previousDate=new Date(Date.UTC(year,month-2,1));
 const previousColumn=`${months[previousDate.getUTCMonth()]?.slice(0,3)} ${previousDate.getUTCFullYear()}`;
 const book=XLSX.readFile(file);
 const rows=(name:string)=>{const sheet=book.Sheets[name];if(!sheet)throw new Error(`Missing ${name} in ${sourceFile}`);return XLSX.utils.sheet_to_json<Record<string,unknown>>(sheet,{defval:null,raw:true});};
 const channels=rows('Channel Monthly').filter(r=>r.Platform&&r.Metric&&r[currentColumn]!=null).map(r=>({platform:str(r.Platform),metric:str(r.Metric),october:scalar(r[currentColumn]),september:r[previousColumn]==null?null:scalar(r[previousColumn]),delta:nullable(r.Delta),note:nullable(r.Note)}));
 const bands=rows('Bands (Top-Core-Low)').flatMap(r=>{const top=num(r.Top),core=num(r.Core),low=num(r.Low);return r.Platform&&r.Format&&top!==null&&core!==null&&low!==null?[{platform:str(r.Platform),format:str(r.Format),top,core,low,median:num(r['Median interactions']),note:nullable(r.Note)}]:[];});
 // The Read Me explicitly assigns editorial copy to Highlights v2. Withhold
 // disputed prose and unapproved images rather than publish an internal note.
 const top=rows('Top Content').flatMap(r=>{const rank=num(r.Rank);return rank&&rank<=3&&r.Platform?[{rank,platform:str(r.Platform),date:str(r.Date),format:str(r.Format),description:str(r.Description),interactions:num(r.Interactions),delivery:str(r['Reach / Views']),factors:str(r['Imported factors']),prose:/^yes$/i.test(str(r.Signed??r['Signed (YES/NO)']).trim())&&typeof r['Why it worked (signed)']==='string'?r['Why it worked (signed)']:null,thumbnail:approvedThumbnail(file,'union-coop',`${year}-${String(month).padStart(2,'0')}`,r['Thumbnail file'])}]:[];}).sort((a,b)=>a.rank-b.rank);
 // Optional per-post approved wall index; the aggregate Bands sheet does not identify individual images.
 const bandAssets:NonNullable<VerifiedOctober['bandAssets']>=book.Sheets['Band Gallery']?rows('Band Gallery').flatMap(r=>{
  const band=str(r.Band);const platform=str(r.Platform);const format=str(r.Format);
  if(!/^yes$/i.test(str(r.Signed??r['Signed (YES/NO)']).trim())||!(band==='Top'||band==='Core'||band==='Low')||!bands.some(b=>b.platform===platform&&b.format===format))return [];
  const thumbnail=approvedThumbnail(file,'union-coop',`${year}-${String(month).padStart(2,'0')}`,r['Thumbnail file']);
  return thumbnail?[{platform,format,band,caption:str(r.Caption),thumbnail}]:[];
 }):[];
 const paidRows=rows(`Paid ${monthName}`);
 const paid=paidRows.flatMap(r=>{const spend=num(r['Spend (AED)']);return spend!==null&&r['Line item']&&!/^total/i.test(str(r['Line item']))?[{name:str(r['Line item']),spend,delivery:str(r.Delivered),cost:str(r['Cost per 1,000 views']),note:nullable(r['Status / note'])}]:[];});
 const total=paidRows.find(r=>/^total/i.test(str(r['Line item'])));
 if(total&&num(total['Spend (AED)'])!==paid.reduce((sum,r)=>sum+r.spend,0))throw new Error(`${sourceFile} confirmed spend does not reconcile`);
 const contest=rows('Contest Split').filter(r=>r.Measure&&r.Value!=null).map(r=>({measure:str(r.Measure),value:scalar(r.Value),note:nullable(r.Note)}));
 if(!channels.length)throw new Error(`Empty channel import: ${sourceFile}`);
 return {sourceFile,year,month,channels,bands,top,paid,contest,bandAssets};
}
function parseVerifiedMonths():VerifiedOctober[]{
 const directory=[process.cwd(),resolve(process.cwd(),'..')].map(root=>resolve(root,'spreadsheets data/creative/union-coop')).find(existsSync);
 if(!directory)return [];
 return readdirSync(directory).sort().flatMap(name=>{
   const match=/^UnionCoop-([A-Za-z]+)-(20\d{2})-Verified-Import\.xlsx$/i.exec(name);
   if(!match)return [];
   const month=months.findIndex(m=>m.toLowerCase()===match[1]?.toLowerCase())+1;
   if(!month)return [];
   return [parseVerifiedMonth(resolve(directory,name),Number(match[2]),month)];
 });
}
export function getVerifiedMonths(){return importedData('verifiedMonths',parseVerifiedMonths);}
export function getVerifiedOctober(year=2026,month=10):VerifiedOctober|null{
 const records=getVerifiedMonths();const current=records.find(r=>r.year===year&&r.month===month);
 if(!current)return null;
 const history=records.flatMap(r=>r.year!==undefined&&r.month!==undefined&&r.year*12+r.month<=year*12+month&&r.year*12+r.month>=year*12+month-7?[{year:r.year,month:r.month,channels:r.channels}]:[]);
 return {...current,history};
}

