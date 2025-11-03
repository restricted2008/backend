import { successResponse, errorResponse, notFoundResponse } from '../utils/response.js';
import * as batchService from '../services/batchService.js';
import logger from '../utils/logger.js';

export const createBatch = async (req, res) => {
  try {
    const userId = req.userId;
    const batch = await batchService.createBatch(req.body, userId);
    return successResponse(res, batch.toJSON(), 'Batch created successfully', 'BATCH_CREATED', 201);
  } catch (error) {
    logger.error('Create batch error:', error);
    if (error.message === 'Batch ID already exists') {
      return errorResponse(res, error.message, 'DUPLICATE_BATCH_ID', 409);
    }
    return errorResponse(res, error.message || 'Failed to create batch', 'BATCH_CREATE_ERROR', 400);
  }
};

export const getBatch = async (req, res) => {
  try {
    const { batchId } = req.params;
    const batch = await batchService.getBatch(batchId, req.userId);
    return successResponse(res, batch.toJSON(), 'Batch retrieved successfully', 'BATCH_RETRIEVED');
  } catch (error) {
    logger.error('Get batch error:', error);
    if (error.message === 'Batch not found') {
      return notFoundResponse(res, error.message);
    }
    return errorResponse(res, error.message || 'Failed to retrieve batch', 'BATCH_GET_ERROR', 400);
  }
};

export const getBatches = async (req, res) => {
  try {
    const filters = {
      ownerId: req.query.ownerId || req.userId,
      status: req.query.status,
      page: parseInt(req.query.page || 1, 10),
      limit: parseInt(req.query.limit || 20, 10),
    };
    
    const result = await batchService.getBatches(filters);
    return successResponse(res, result, 'Batches retrieved successfully', 'BATCHES_RETRIEVED');
  } catch (error) {
    logger.error('Get batches error:', error);
    return errorResponse(res, error.message || 'Failed to retrieve batches', 'BATCHES_GET_ERROR', 400);
  }
};

export const updateBatchStatus = async (req, res) => {
  try {
    const { batchId } = req.params;
    const userRole = req.user?.roles?.[0] || 'user';
    const batch = await batchService.updateBatchStatus(batchId, req.body, req.userId, userRole);
    return successResponse(res, batch.toJSON(), 'Batch status updated successfully', 'BATCH_UPDATED');
  } catch (error) {
    logger.error('Update batch error:', error);
    if (error.message === 'Batch not found') {
      return notFoundResponse(res, error.message);
    }
    if (error.message.includes('version conflict')) {
      return errorResponse(res, error.message, 'VERSION_CONFLICT', 409);
    }
    return errorResponse(res, error.message || 'Failed to update batch', 'BATCH_UPDATE_ERROR', 400);
  }
};

export const generateQR = async (req, res) => {
  try {
    const { batchId } = req.params;
    const result = await batchService.generateQRPayload(batchId, req.userId);
    return successResponse(res, result, 'QR payload generated successfully', 'QR_GENERATED');
  } catch (error) {
    logger.error('Generate QR error:', error);
    if (error.message === 'Batch not found') {
      return notFoundResponse(res, error.message);
    }
    if (error.message.includes('Unauthorized')) {
      return errorResponse(res, error.message, 'UNAUTHORIZED', 403);
    }
    return errorResponse(res, error.message || 'Failed to generate QR', 'QR_GENERATE_ERROR', 400);
  }
};

export const scanBatch = async (req, res) => {
  try {
    const { batchId } = req.params;
    const deviceInfo = req.body.deviceInfo || {};
    const result = await batchService.scanBatch(batchId, deviceInfo);
    return successResponse(res, result, 'Batch scanned successfully', 'BATCH_SCANNED');
  } catch (error) {
    logger.error('Scan batch error:', error);
    if (error.message === 'Batch not found') {
      return notFoundResponse(res, error.message);
    }
    return errorResponse(res, error.message || 'Failed to scan batch', 'SCAN_ERROR', 400);
  }
};

