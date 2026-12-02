import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import XLSX from 'xlsx';
import { importedData } from '../../../config/imported-data.js';
import type { TblRead, TblReadsResponse } from '../types/reads.types.js';
const sourceFile = 'TBL-Highlights-Import-v2-26Nov2026.xlsx';
export function parseHighlights(): TblRead[] {
  const file = [process.cwd(), resolve(process.cwd(), '..')].map(root => resolve(root, 'spreadsheets data/highlights/tbl', sourceFile)).find(existsSync);
  if (!file) throw new Error(`Missing approved Highlights workbook: ${sourceFile}`);
  const sheet = XLSX.readFile(file).Sheets.Highlights;
  if (!sheet) throw new Error('Highlights worksheet missing');
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {defval:null}).flatMap((row,index) => {
    const section = String(row.Section ?? '').trim() as TblRead['section'];
    const period = String(row.Period ?? '').trim();
    const bullet = typeof row.Bullet === 'string' ? row.Bullet : '';
    const client = String(row.Client ?? '').trim();
    const order = Number(row.Order);
    if (!['Media','Creative','Consumer','Competition'].includes(section) || !client || !bullet.trim() || !Number.isInteger(order) || order < 1 || !/^(?:20\d{2}-(?:0[1-9]|1[0-2])|ALL 20\d{2}|ARCHIVE)$/.test(period)) return [];
    return [{client,section,period,order,bullet,signed:String(row.Signed??'').trim().toUpperCase()==='YES',note:String(row.Note??''),sourceRow:index+2,competitorScope:String(row.Competitor??'').trim()||undefined,captureDate:String(row['Capture date']??'').trim()||undefined,channel:String(row.Channel??'').trim()||undefined,linkedCard:String(row['Linked card']??'').trim(),author:String(row['Signed by']??''),dateWritten:String(row['Sign-off date']??''),sourceFile,sourceSheet:'Highlights' as const}];
  });
}
export function getTblReads(client:string,section:TblRead['section'],year:number,month:number,archive=false):TblReadsResponse {
  const period=archive?'ARCHIVE':month===0?`ALL ${year}`:`${year}-${String(month).padStart(2,'0')}`;
  const eligible=importedData('highlights',parseHighlights).filter(r=>r.signed===true&&r.client.toLowerCase()===client.toLowerCase()&&r.section===section&&r.period===period).sort((a,b)=>a.order-b.order);
  const sectionReads=eligible.map(({order,bullet,linkedCard,competitorScope,captureDate,channel})=>({order,bullet,linkedCard,...(competitorScope?{competitorScope}:{}),...(captureDate?{captureDate}:{}),...(channel?{channel}:{})}));
  const reads=sectionReads.slice(0,3);
  return {client,section,period,reads,sectionReads,pending:!reads.length};
}
