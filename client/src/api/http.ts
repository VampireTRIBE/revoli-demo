import axios from 'axios';

export const dashboardTokenKey = "bizcom-dashboard-session";
export const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000/api/v1',
  timeout: 20_000,
});

http.interceptors.request.use(config=>{
 const token=sessionStorage.getItem(dashboardTokenKey);
 if(token && !String(config.url??'').startsWith('/auth/')) config.headers.set('Authorization',`Bearer ${token}`);
 return config;
});
http.interceptors.response.use(response=>response,error=>{
 if(error.response?.status===401 && !String(error.config?.url??'').startsWith('/auth/')){
  sessionStorage.removeItem(dashboardTokenKey); window.dispatchEvent(new Event('bizcom-auth-required'));
 }
 return Promise.reject(error);
});
