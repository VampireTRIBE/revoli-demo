import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from './App';
import { DashboardAccess } from './components/DashboardAccess';
import './styles/index.css';
import './styles/theme-light.css';
// Creative-only palette is intentionally last to override legacy module colours.
import './styles/creative-palette.css';
import './styles/geo.css';
import './styles/bizcom-v2.css';
import './styles/surface-accessibility.css';

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false } } });

createRoot(document.getElementById('root')!).render(<StrictMode><QueryClientProvider client={queryClient}><BrowserRouter><DashboardAccess><App /></DashboardAccess></BrowserRouter></QueryClientProvider></StrictMode>);
