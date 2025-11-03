/**
 * Blockchain Routes
 * 
 * Routes for querying blockchain data and interacting with smart contracts
 */

import express from 'express';
import * as blockchainController from '../controllers/blockchainController.js';
import { authenticate, authorize } from '../middlewares/auth.js';

const router = express.Router();

// All blockchain routes require authentication
router.use(authenticate);

// Get batch data from blockchain
router.get('/batch/:onChainBatchId', blockchainController.getBatchFromChain);

// Get full batch details including quality and price history
router.get('/batch/:onChainBatchId/full', blockchainController.getBatchFullDetailsFromChain);

// Verify batch hash
router.post('/batch/:batchId/verify', blockchainController.verifyBatchHash);

// Get blockchain status
router.get('/status', blockchainController.getBlockchainStatus);

// Admin routes for blockchain management
router.use(authorize('admin'));

// Get all batches from blockchain (admin only)
router.get('/batches', blockchainController.getAllBatchesFromChain);

export default router;

