import { createHash,createHmac,timingSafeEqual,randomBytes } from 'node:crypto';
import type { RequestHandler } from 'express';
import { env } from '../config/env.js';
const hash=(s:string)=>createHash('sha256').update(s).digest();
function equal(a:string,b:string){return timingSafeEqual(hash(a),hash(b));}
const sign=(payload:string)=>createHmac('sha256',env.DASHBOARD_SESSION_SECRET??'').update(payload).digest('base64url');
const ttl=8*60*60*1000;
export function validDashboardToken(token:string):boolean{
 if(!env.DASHBOARD_PASSWORD||!env.DASHBOARD_SESSION_SECRET)return false;
 const parts=token.split('.');const payload=parts[0],mac=parts[1];if(parts.length!==2||!payload||!mac)return false;
 if(!equal(sign(payload),mac))return false;
 const exp=Number(payload.split(':')[0]);return Number.isFinite(exp)&&exp>Date.now()&&exp<=Date.now()+ttl;
}
export const dashboardStatus:RequestHandler=(_req,res)=>{res.json({required:Boolean(env.DASHBOARD_PASSWORD)});};
// A shared POC password is not per-client RBAC. Do not expose an unrestricted
// login to high-risk deployments; use an identity provider for production tenancy.
const attempts=new Map<string,{count:number;until:number}>();
export const dashboardLogin:RequestHandler=(req,res)=>{
 if(!env.DASHBOARD_PASSWORD){res.status(400).json({message:'Dashboard password not configured'});return;}
 const now=Date.now();for(const [k,v] of attempts)if(v.until<=now)attempts.delete(k);
 const ip=req.ip??'unknown';const old=attempts.get(ip);
 if((old?.count??0)>=10||attempts.size>=10000){res.status(429).json({message:'Too many login attempts'});return;}
 const password=typeof req.body?.password==='string'?req.body.password:'';
 if(!equal(password,env.DASHBOARD_PASSWORD)){attempts.set(ip,{count:(old?.count??0)+1,until:old?.until??now+600000});res.status(401).json({message:'Invalid password'});return;}
 attempts.delete(ip);const payload=`${now+ttl}:${randomBytes(16).toString('hex')}`;
 res.setHeader('Cache-Control','no-store');res.json({token:`${payload}.${sign(payload)}`});
};
export const requireDashboard:RequestHandler=(req,res,next)=>{
 if(!env.DASHBOARD_PASSWORD){next();return;}
 if(validDashboardToken((req.get('Authorization')??'').replace(/^Bearer /i,''))){res.setHeader('Cache-Control','private, no-store');next();return;}
 res.status(401).json({success:false,message:'Dashboard authentication required'});
};
export const requireImportOperator:RequestHandler=(req,res,next)=>{
 if(!env.MEDIA_IMPORT_KEY&&env.NODE_ENV!=='production'){next();return;}
 if(env.MEDIA_IMPORT_KEY&&equal(req.get('X-Import-Key')??'',env.MEDIA_IMPORT_KEY)){next();return;}
 res.status(403).json({success:false,message:'Import operator key required'});
};
