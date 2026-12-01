import {useEffect,useState,type ImgHTMLAttributes} from 'react';
import {http,dashboardTokenKey} from '../api/http';
export function ApprovedAssetImage({src,...props}:ImgHTMLAttributes<HTMLImageElement>){
 const [blob,setBlob]=useState<string>();const [failed,setFailed]=useState(false);
 const root=String(http.defaults.baseURL??'').replace(/\/$/,'');
 const local=Boolean(src&&src.startsWith(`${root}/`)&&/\/(?:competition\/assets|creative\/assets|media\/campaign-thumbnails)\//.test(src));
 const protectedAsset=local&&Boolean(sessionStorage.getItem(dashboardTokenKey));
 useEffect(()=>{setBlob(undefined);setFailed(false);if(!protectedAsset||!src)return;
 const controller=new AbortController();let objectUrl:string|undefined;
 http.get<Blob>(src.slice(root.length),{responseType:'blob',signal:controller.signal}).then(r=>{if(controller.signal.aborted)return;objectUrl=URL.createObjectURL(r.data);setBlob(objectUrl);}).catch(()=>{if(!controller.signal.aborted)setFailed(true);});
 return()=>{controller.abort();if(objectUrl)URL.revokeObjectURL(objectUrl);};},[src,protectedAsset,root]);
 if(protectedAsset&&!blob)return <span className={props.className} role="status">{failed?'Image unavailable':'Loading image…'}</span>;
 return <img {...props} src={protectedAsset?blob:src}/>;
}
