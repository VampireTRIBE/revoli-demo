import mongoose from 'mongoose';
import { connectDatabase } from './config/database.js';
import { collectSourceInventory } from './config/source-inventory.js';
import { publishImports, importedData } from './config/imported-data.js';
import { sourceDataset as media } from './modules/media/services/media-data.service.js';
import { sourceDataset as creative } from './modules/creative/services/creative.service.js';
import { competitionSourceDataset } from './modules/competition/services/competition.service.js';
import { loadConsumerData } from './modules/consumer/services/consumer.service.js';
import { getUnionCoopCommentTypes } from './modules/consumer/services/union-comments.service.js';
import { getGa4V4,getUnionCoopMedia } from './modules/media/services/media-supplements.service.js';
import { listCleoSnapshots } from './modules/creative/cleo/cleo-import.js';
import { getTblReads } from './modules/reads/services/reads.service.js';
import { getSouqTop3 } from './modules/creative/import/souqs-top3.js';
import { getVerifiedOctober } from './modules/creative/import/verified-october.js';
try {
 if(!await connectDatabase())throw new Error('MongoDB connection required');
 await publishImports(()=>{
  importedData('sourceInventory',collectSourceInventory);media();creative();competitionSourceDataset();loadConsumerData();getUnionCoopCommentTypes(2026,10);getGa4V4();getUnionCoopMedia();listCleoSnapshots();getTblReads('Rivoli','Media',2026,10);getSouqTop3();getVerifiedOctober();
 });
 console.info('[import] Dashboard manifest published. Restart the API to activate it.');
} catch(error){console.error(error);process.exitCode=1;} finally {await mongoose.disconnect();}
