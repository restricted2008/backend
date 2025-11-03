import express from 'express';
import * as mockController from '../controllers/mockController.js';

const router = express.Router();

// Mock endpoints - no auth required for development
router.get('/data', mockController.getMockData);

export default router;

