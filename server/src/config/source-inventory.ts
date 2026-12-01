import { existsSync, readdirSync } from 'node:fs';
import { resolve, relative, basename } from 'node:path';
import XLSX from 'xlsx';

/** The inventory describes the last published import, not files placed on disk
 * after that import. It is collected only by the explicit import command. */
export type SourcePresence = 'supplied' | 'not supplied' | 'unverified';
export type SourceKey = 'ga4'|'cleo'|'unionMedia'|'comments'|'campaignMetadata'|'souqTop3'|'verifiedCreative';
export type SourceInventory = Record<SourceKey,SourcePresence>;
export function collectSourceInventory(): SourceInventory {
  const root=[resolve(process.cwd(),'spreadsheets data'),resolve(process.cwd(),'../spreadsheets data')].find(existsSync);
  if(!root)throw new Error('Source inventory: spreadsheets data directory missing');
  const walk=(dir:string):string[]=>readdirSync(dir,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?walk(resolve(dir,entry.name)):entry.isFile()?[resolve(dir,entry.name)]:[]);
  const files=walk(root).filter(file=>!basename(file).startsWith('~$'));
  const inFolder=(folder:string,pattern:RegExp)=>files.some(file=>relative(root,file).replaceAll('\\','/').startsWith(folder+'/')&&pattern.test(basename(file)));
  const presence=(found:boolean):SourcePresence=>found?'supplied':'not supplied';
  // Metadata is an actual workbook sheet, not a guess based on filename.
  let metadata:SourcePresence='not supplied';
  for(const file of files.filter(file=>relative(root,file).replaceAll('\\','/').startsWith('media/rivoli/')&&/\.xlsx$/i.test(file))){
    try {if(XLSX.readFile(file,{bookSheets:true}).SheetNames.includes('Campaign Metadata')){metadata='supplied';break;}}
    catch {metadata='unverified';}
  }
  return {
    ga4:presence(inFolder('media/rivoli',/^Rivoli-Consumer-GA4-Import-v4\.xlsx$/i)||inFolder('consumer/rivoli',/^Rivoli-Consumer-GA4-Import-v4\.xlsx$/i)),
    cleo:presence(inFolder('search/union-coop',/^UnionCoop-CLEO-Market-Import(?:-\d{4}-\d{2}-\d{2})?\.xlsx$/i)),
    unionMedia:presence(inFolder('media/union-coop',/^UnionCoop-Media-Burst-Import\.xlsx$/i)),
    comments:presence(inFolder('consumer/union-coop',/^UnionCoop-Comment-(?:Types-Import|Type-Export)\.(?:xlsx|csv)$/i)),
    campaignMetadata:metadata,
    souqTop3:presence(inFolder('creative/souqs',/^Souqs-Top3.*\.xlsx$/i)),
    verifiedCreative:presence(inFolder('creative/union-coop',/^UnionCoop-[A-Za-z]+-20\d{2}-Verified-Import\.xlsx$/i)),
  };
}
