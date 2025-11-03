import express from 'express';
import * as walletController from '../controllers/walletController.js';
import { authenticate, authorize } from '../middlewares/auth.js';

const router = express.Router();

router.use(authenticate);

router.get('/:userId', walletController.getWallet);
router.post('/:userId/request-payout', walletController.requestPayout);
router.post('/complete-payout', authorize('admin'), walletController.completePayout);

export default router;

