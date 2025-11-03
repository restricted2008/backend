import express from 'express';
import * as batchController from '../controllers/batchController.js';
import { authenticate, optionalAuth } from '../middlewares/auth.js';
import { scanLimiter } from '../middlewares/rateLimiter.js';
import {
  createBatchValidation,
  updateBatchStatusValidation,
  scanQRValidation,
} from '../middlewares/validator.js';

const router = express.Router();

router.post('/', authenticate, createBatchValidation, batchController.createBatch);
router.get('/', authenticate, batchController.getBatches);
router.get('/:batchId', authenticate, batchController.getBatch);
router.patch('/:batchId/status', authenticate, updateBatchStatusValidation, batchController.updateBatchStatus);
router.post('/:batchId/generate-qr', authenticate, batchController.generateQR);
// Scan endpoint allows optional auth (consumers can scan without auth)
router.post('/:batchId/scan', scanLimiter, optionalAuth, scanQRValidation, batchController.scanBatch);

export default router;

