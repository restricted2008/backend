import express from 'express';
import * as adminController from '../controllers/adminController.js';
import { authenticate, authorize } from '../middlewares/auth.js';

const router = express.Router();

// All admin routes require authentication and admin role
router.use(authenticate);
router.use(authorize('admin'));

// Overview and analytics
router.get('/overview', adminController.getOverview);
router.get('/fraud-alerts', adminController.getFraudAlerts);
router.get('/activity-logs', adminController.getBatchActivityLogs);
router.get('/user-summaries', adminController.getUserSummaries);
router.get('/fraud-triggers', adminController.getFraudDetectionTriggers);

// Blacklist operations
router.post('/blacklist/user/:id', adminController.blacklistUser);
router.post('/blacklist/batch/:id', adminController.blacklistBatch);

export default router;

