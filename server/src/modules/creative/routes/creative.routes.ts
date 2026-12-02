import { Router, static as serveStatic } from 'express';
import { creativeAssetRoot } from '../import/approved-assets.js';
import * as controller from '../controllers/creative.controller.js';

const router = Router();

router.use('/assets',serveStatic(creativeAssetRoot(),{dotfiles:'deny',fallthrough:false}));
router.get('/options', controller.options);
router.get('/dashboard', controller.dashboard);
router.get('/cleo', controller.cleo);

export { router as creativeRouter };
