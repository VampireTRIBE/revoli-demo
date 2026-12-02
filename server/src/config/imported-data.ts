import { createHash } from 'node:crypto';
import mongoose from 'mongoose';
import { ApiError } from '../utils/api-error.js';

// Immutable content-addressed chunks. A single manifest is switched only after
// every dataset has been validated and written; previous revisions are retained.
const schema = new mongoose.Schema<{_id:string;payload:string}>({ _id: String, payload: {type:String,required:true} }, {versionKey:false});
const Chunk = mongoose.model('DashboardImportChunk',schema);
const manifestSchema = new mongoose.Schema<{_id:string;datasets:Map<string,string[]>;importedAt:Date}>({ _id:String, datasets:{type:Map,of:[String],required:true}, importedAt:Date }, {versionKey:false});
const Manifest = mongoose.model('DashboardImportManifest',manifestSchema);
let active: Map<string,unknown> | null = null;
let collecting = false;
const collected = new Map<string,unknown>();
export function importedData<T>(key:string,parse:()=>T):T {
  if (collecting) {
    if (!collected.has(key)) collected.set(key,parse());
    return collected.get(key) as T;
  }
  if (active?.has(key)) return active.get(key) as T;
  if (process.env.NODE_ENV === 'test' && !active) return parse();
  throw new ApiError(503,'IMPORT_REQUIRED',`Dashboard dataset ${key} is not loaded. Run the explicit import command.`);
}
export function activeSourceInventory(): import('./source-inventory.js').SourceInventory | null {
  return (active?.get('sourceInventory') as import('./source-inventory.js').SourceInventory | undefined) ?? null;
}
export async function publishImports(collect:()=>void):Promise<void> {
  collecting=true; collected.clear();
  try { collect(); } finally { collecting=false; }
  // Retain prior historical capture dates even if an older workbook is absent.
  const previous = await Manifest.findById('current');
  const previousIds = previous?.datasets.get('competition');
  if (previousIds && collected.has('competition')) {
    const chunks = await Chunk.find({_id:{$in:previousIds}}).lean();
    const byId = new Map(chunks.map(c=>[String(c._id),c.payload]));
    const old = JSON.parse(Buffer.concat(previousIds.map(id=>{const payload=byId.get(id); if(payload===undefined) throw new Error('Incomplete prior competition dataset'); return Buffer.from(payload,'base64');})).toString('utf8')) as import('../modules/competition/types/competition.types.js').CompetitionSourceDataset;
    const fresh = collected.get('competition') as typeof old;
    const key = (r: typeof old.captures[number])=>[r.competitorId,r.channel??'Meta',r.captureDate].join('|');
    const merged = new Map(old.captures.map(r=>[key(r),r]));
    for(const row of fresh.captures) merged.set(key(row),row);
    collected.set('competition',{...fresh,captures:[...merged.values()]});
  }
  const datasets:Record<string,string[]>={};
  for (const [key,value] of collected) {
    const serialized=JSON.stringify(value);
    if (serialized===undefined) throw new Error(`Invalid import ${key}`);
    const bytes=Buffer.from(serialized,'utf8');
    const ids:string[]=[];
    // Keep documents well below MongoDB's BSON size limit even for Unicode.
    for (let offset=0;offset<bytes.length;offset+=250000) {
      const payload=bytes.subarray(offset,offset+250000).toString('base64');
      const id=createHash('sha256').update(payload).digest('hex');
      await Chunk.updateOne({_id:id},{$setOnInsert:{payload}},{upsert:true});
      ids.push(id);
    }
    datasets[key]=ids;
    console.info(`[import] ${key}: ${serialized.length} JSON characters, ${ids.length} chunks`);
  }
  const revision=createHash('sha256').update(JSON.stringify(datasets)).digest('hex');
  const importedAt=new Date();
  await Manifest.updateOne({_id:revision},{$setOnInsert:{datasets,importedAt}},{upsert:true});
  await Manifest.updateOne({_id:'current'},{$set:{datasets,importedAt}},{upsert:true});
}
export async function loadImportedData():Promise<void> {
  const manifest=await Manifest.findById('current');
  if (!manifest?.datasets) throw new Error('No dashboard import manifest. Run npm run import:data --workspace server first.');
  const next=new Map<string,unknown>();
  for (const [key,ids] of manifest.datasets.entries()) {
    const chunks=await Chunk.find({_id:{$in:ids}}).lean();
    const byId=new Map(chunks.map(c=>[String(c._id),c.payload]));
    const pieces=ids.map(id=>{const payload=byId.get(id);if(payload===undefined)throw new Error(`Incomplete import ${key}`);return payload;});
    next.set(key,JSON.parse(Buffer.concat(pieces.map(piece=>Buffer.from(piece,'base64'))).toString('utf8')) as unknown);
  }
  active=next;
}
