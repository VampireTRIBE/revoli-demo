import { existsSync, mkdirSync, copyFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
export function creativeAssetRoot():string {
  return resolve(process.cwd(),process.cwd().toLowerCase().endsWith('server')?'data/creative-assets':'server/data/creative-assets');
}
export function approvedThumbnail(workbook:string,brand:string,period:string,value:unknown):string|null {
  const file=String(value??'').trim();
  if(!/^[a-z0-9_-]+\.(?:png|jpe?g|webp)$/i.test(file)||!/^[a-z0-9-]+$/.test(brand)||!/^20\d{2}-(0[1-9]|1[0-2])$/.test(period))return null;
  const local=[resolve(dirname(workbook),'thumbnails',brand,period,file),resolve(dirname(workbook),'thumbnails',file),resolve(dirname(workbook),file)].find(existsSync);
  if(!local)return null;
  const target=resolve(creativeAssetRoot(),brand,period,file);
  mkdirSync(dirname(target),{recursive:true});copyFileSync(local,target);
  return `/creative/assets/${brand}/${period}/${file}`;
}
