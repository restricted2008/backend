import express from 'express';
import * as syncController from '../controllers/syncController.js';
import { authenticate } from '../middlewares/auth.js';
import { syncPushValidation, syncPullValidation } from '../middlewares/validator.js';

const router = express.Router();

router.post('/push', authenticate, syncPushValidation, syncController.syncPush);
router.get('/pull', authenticate, syncPullValidation, syncController.syncPull);

export default router;

