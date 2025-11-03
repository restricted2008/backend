import { successResponse, errorResponse } from '../utils/response.js';
import * as syncService from '../services/syncService.js';
import logger from '../utils/logger.js';

export const syncPush = async (req, res) => {
  try {
    const { deviceId, lastSyncAt, operations } = req.body;
    
    const result = await syncService.processSyncPush(deviceId, operations, lastSyncAt);
    return successResponse(res, result, 'Sync push processed', 'SYNC_PUSH_SUCCESS');
  } catch (error) {
    logger.error('Sync push error:', error);
    return errorResponse(res, error.message || 'Sync push failed', 'SYNC_PUSH_ERROR', 400);
  }
};

export const syncPull = async (req, res) => {
  try {
    const { deviceId } = req.query;
    const { since } = req.query;
    
    const result = await syncService.getSyncPull(deviceId, since);
    return successResponse(res, result, 'Sync pull successful', 'SYNC_PULL_SUCCESS');
  } catch (error) {
    logger.error('Sync pull error:', error);
    return errorResponse(res, error.message || 'Sync pull failed', 'SYNC_PULL_ERROR', 400);
  }
};

