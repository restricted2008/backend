import express from 'express';
import * as webhookController from '../controllers/webhookController.js';

const router = express.Router();

// Webhook endpoint for blockchain team - no auth required (should be secured with webhook secret in production)
router.post('/blockchain/signed', webhookController.blockchainSigned);

export default router;

