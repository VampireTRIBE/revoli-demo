import {useEffect,useState,type ReactNode} from 'react';
import {useQueryClient} from '@tanstack/react-query';
import {http,dashboardTokenKey} from '../api/http';
export function DashboardAccess({children}:{children:ReactNode}){
 const [state,setState]=useState<'loading'|'open'|'locked'|'error'>('loading');
 const [password,setPassword]=useState('');const [message,setMessage]=useState('');const [busy,setBusy]=useState(false);
 const cache=useQueryClient();
 useEffect(()=>{let active=true;http.get<{required:boolean}>('/auth/status').then(r=>{if(active)setState(!r.data.required||sessionStorage.getItem(dashboardTokenKey)?'open':'locked');}).catch(()=>{if(active)setState('error');});
 const lock=()=>{cache.clear();setState('locked');};window.addEventListener('bizcom-auth-required',lock);return()=>{active=false;window.removeEventListener('bizcom-auth-required',lock);};},[cache]);
 if(state==='open')return <>{children}</>;
 if(state==='loading')return <p role="status">Connecting to dashboard…</p>;
 if(state==='error')return <main className="reference-card"><h2>Dashboard unavailable</h2><p>Check the API connection.</p><button onClick={()=>window.location.reload()}>Retry</button></main>;
 return <main className="reference-card" style={{maxWidth:440,margin:'64px auto'}}><h2>Bizcom Engine access</h2><form onSubmit={async e=>{e.preventDefault();setBusy(true);setMessage('');try{const r=await http.post<{token:string}>('/auth/login',{password});sessionStorage.setItem(dashboardTokenKey,r.data.token);setPassword('');cache.clear();setState('open');}catch{setMessage('Access denied or temporarily unavailable.');}finally{setBusy(false);}}}><label>Dashboard password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required autoComplete="current-password"/></label><button type="submit" disabled={busy}>{busy?'Signing in…':'Sign in'}</button>{message?<p role="alert">{message}</p>:null}</form></main>;
}
