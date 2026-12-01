export type SourceKey = 'ga4'|'cleo'|'unionMedia'|'comments'|'campaignMetadata'|'souqTop3'|'verifiedCreative';
export type SourcePresence = 'supplied'|'not supplied'|'unverified';
export type SourceInventory = Record<SourceKey,SourcePresence>;
export type ImportStatus = 'awaiting'|'not supplied'|'supplied, not loaded'|'import failed'|'approval pending'|'unverified'|'no matching records'|'incomplete source'|'selection required'|'loading'|'load failed';

/** Only use a delivery status when a source is actually needed. A filtered empty
 * view or incomplete approved data is not an import failure. */
export function resolveImportStatus(status:ImportStatus, presence?:SourcePresence, suppliedStatus:ImportStatus='supplied, not loaded'):ImportStatus {
  if(presence==='supplied')return suppliedStatus;
  if(presence==='not supplied')return 'not supplied';
  return status;
}
export function statusOwner(status:ImportStatus,owner?:string):string|undefined {
  if(['supplied, not loaded','import failed','load failed'].includes(status))return 'Tech team';
  if(['not supplied','approval pending'].includes(status))return owner;
  return undefined;
}
