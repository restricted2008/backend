import { successResponse, errorResponse, notFoundResponse } from '../utils/response.js';
import * as adminService from '../services/adminService.js';
import logger from '../utils/logger.js';

export const getOverview = async (req, res) => {
  try {
    const overview = await adminService.getOverview();
    return successResponse(
      res,
      overview,
      req.t?.('SUCCESS') || 'Overview retrieved successfully',
      'OVERVIEW_RETRIEVED',
      200,
      req
    );
  } catch (error) {
    logger.error('Get overview error:', error);
    return errorResponse(
      res,
      req.t?.('ERROR') || error.message || 'Failed to retrieve overview',
      'OVERVIEW_ERROR',
      500,
      null,
      req
    );
  }
};

export const getFraudAlerts = async (req, res) => {
  try {
    const alerts = await adminService.getFraudAlerts();
    return successResponse(
      res,
      { alerts },
      req.t?.('SUCCESS') || 'Fraud alerts retrieved successfully',
      'FRAUD_ALERTS_RETRIEVED',
      200,
      req
    );
  } catch (error) {
    logger.error('Get fraud alerts error:', error);
    return errorResponse(
      res,
      req.t?.('ERROR') || error.message || 'Failed to retrieve fraud alerts',
      'FRAUD_ALERTS_ERROR',
      500,
      null,
      req
    );
  }
};

export const getBatchActivityLogs = async (req, res) => {
  try {
    const logs = await adminService.getBatchActivityLogs(req.query);
    return successResponse(
      res,
      logs,
      req.t?.('SUCCESS') || 'Activity logs retrieved successfully',
      'ACTIVITY_LOGS_RETRIEVED',
      200,
      req
    );
  } catch (error) {
    logger.error('Get activity logs error:', error);
    return errorResponse(
      res,
      req.t?.('ERROR') || error.message || 'Failed to retrieve activity logs',
      'ACTIVITY_LOGS_ERROR',
      500,
      null,
      req
    );
  }
};

export const getUserSummaries = async (req, res) => {
  try {
    const summaries = await adminService.getUserSummaries(req.query);
    return successResponse(
      res,
      summaries,
      req.t?.('SUCCESS') || 'User summaries retrieved successfully',
      'USER_SUMMARIES_RETRIEVED',
      200,
      req
    );
  } catch (error) {
    logger.error('Get user summaries error:', error);
    return errorResponse(
      res,
      req.t?.('ERROR') || error.message || 'Failed to retrieve user summaries',
      'USER_SUMMARIES_ERROR',
      500,
      null,
      req
    );
  }
};

export const getFraudDetectionTriggers = async (req, res) => {
  try {
    const triggers = await adminService.getFraudDetectionTriggers(req.query);
    return successResponse(
      res,
      triggers,
      req.t?.('SUCCESS') || 'Fraud detection triggers retrieved successfully',
      'FRAUD_TRIGGERS_RETRIEVED',
      200,
      req
    );
  } catch (error) {
    logger.error('Get fraud triggers error:', error);
    return errorResponse(
      res,
      req.t?.('ERROR') || error.message || 'Failed to retrieve fraud triggers',
      'FRAUD_TRIGGERS_ERROR',
      500,
      null,
      req
    );
  }
};

export const blacklistUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const user = await adminService.blacklistUser(id, req.userId, reason);
    return successResponse(res, user.toJSON(), 'User blacklisted successfully', 'USER_BLACKLISTED');
  } catch (error) {
    logger.error('Blacklist user error:', error);
    if (error.message === 'User not found') {
      return notFoundResponse(res, error.message);
    }
    return errorResponse(res, error.message || 'Failed to blacklist user', 'BLACKLIST_ERROR', 400);
  }
};

export const blacklistBatch = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const batch = await adminService.blacklistBatch(id, req.userId, reason);
    return successResponse(res, batch.toJSON(), 'Batch blacklisted successfully', 'BATCH_BLACKLISTED');
  } catch (error) {
    logger.error('Blacklist batch error:', error);
    if (error.message === 'Batch not found') {
      return notFoundResponse(res, error.message);
    }
    return errorResponse(res, error.message || 'Failed to blacklist batch', 'BLACKLIST_ERROR', 400);
  }
};

