import { app } from './app.js';
import { connectDatabase } from './config/database.js';
import { loadImportedData } from './config/imported-data.js';
import { env } from './config/env.js';
if(!await connectDatabase())throw new Error('MongoDB is required for dashboard startup');
await loadImportedData();
app.listen(env.PORT,()=>console.info(`[server] BizCom API listening on http://localhost:${env.PORT}`));
