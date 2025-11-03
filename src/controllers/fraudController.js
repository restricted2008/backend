import FraudFlag from '../models/FraudFlag.js';
import Batch from '../models/Batch.js';
import User from '../models/User.js';
import Review from '../models/Review.js';
import { successResponse, errorResponse, notFoundResponse, validationErrorResponse } from '../utils/response.js';
import logger from '../utils/logger.js';

/**
 * Flag an entity for fraud
 * POST /api/v1/fraud/flag
 */
export const flagFraud = async (req, res) => {
  try {
    const { type, entityId, reason, severity, evidence } = req.body;
    const flaggedBy = req.userId;

    // Map type to entity model
    const entityTypeMap = {
      batch: 'Batch',
      user: 'User',
      review: 'Review',
      transaction: 'Wallet',
    };

    const entityType = entityTypeMap[type];
    if (!entityType) {
      return errorResponse(
        res,
        req.t?.('VALIDATION_ERROR') || 'Invalid fraud type',
        'VALIDATION_ERROR',
        400,
        null,
        req
      );
    }

    // Verify entity exists
    let entity;
    if (type === 'batch') entity = await Batch.findById(entityId);
    else if (type === 'user') entity = await User.findById(entityId);
    else if (type === 'review') entity = await Review.findById(entityId);
    
    if (!entity) {
      return notFoundResponse(
        res,
        req.t?.('NOT_FOUND') || 'Entity not found',
        req
      );
    }

    // Create fraud flag
    const fraudFlag = new FraudFlag({
      type,
      entityId,
      entityType,
      flaggedBy,
      reason,
      severity: severity || 'medium',
      evidence: evidence || [],
      status: 'pending',
    });

    await fraudFlag.save();

    // Log to audit trail
    logger.warn('Fraud flagged', {
      type,
      entityId,
      flaggedBy,
      severity,
      flagId: fraudFlag._id,
    });

    return successResponse(
      res,
      fraudFlag,
      req.t?.('FRAUD_FLAGGED') || 'Fraud flag created successfully',
      'FRAUD_FLAGGED',
      201,
      req
    );
  } catch (error) {
    logger.error('Flag fraud error:', error);
    return errorResponse(
      res,
      req.t?.('ERROR') || 'Failed to flag fraud',
      'FRAUD_ERROR',
      500,
      null,
      req
    );
  }
};

/**
 * Get fraud flags (admin only)
 * GET /api/v1/fraud/flags
 */
export const getFraudFlags = async (req, res) => {
  try {
    const { status, severity, type, page = 1, limit = 20 } = req.query;

    const filter = {};
    if (status) filter.status = status;
    if (severity) filter.severity = severity;
    if (type) filter.type = type;

    const flags = await FraudFlag.find(filter)
      .populate('flaggedBy', 'name phone email')
      .populate('reviewedBy', 'name phone email')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec();

    const total = await FraudFlag.countDocuments(filter);

    return successResponse(
      res,
      {
        flags,
        pagination: {
          page: parseInt(page, 10),
          limit: parseInt(limit, 10),
          total,
          pages: Math.ceil(total / limit),
        },
      },
      req.t?.('SUCCESS') || 'Fraud flags retrieved successfully',
      'SUCCESS',
      200,
      req
    );
  } catch (error) {
    logger.error('Get fraud flags error:', error);
    return errorResponse(
      res,
      req.t?.('ERROR') || 'Failed to retrieve fraud flags',
      'FRAUD_ERROR',
      500,
      null,
      req
    );
  }
};

/**
 * Update fraud flag status (admin only)
 * PATCH /api/v1/fraud/flags/:flagId
 */
export const updateFraudFlagStatus = async (req, res) => {
  try {
    const { flagId } = req.params;
    const { status, resolutionNotes } = req.body;
    const reviewedBy = req.userId;

    const validStatuses = ['pending', 'under_review', 'resolved', 'confirmed', 'false_positive'];
    if (!validStatuses.includes(status)) {
      return errorResponse(
        res,
        req.t?.('VALIDATION_ERROR') || 'Invalid status',
        'VALIDATION_ERROR',
        400,
        null,
        req
      );
    }

    const flag = await FraudFlag.findById(flagId);
    if (!flag) {
      return notFoundResponse(
        res,
        req.t?.('NOT_FOUND') || 'Fraud flag not found',
        req
      );
    }

    flag.status = status;
    flag.reviewedBy = reviewedBy;
    flag.reviewedAt = new Date();
    if (resolutionNotes) flag.resolutionNotes = resolutionNotes;

    await flag.save();

    // If confirmed, blacklist the entity
    if (status === 'confirmed') {
      if (flag.type === 'user') {
        await User.findByIdAndUpdate(flag.entityId, {
          blacklisted: true,
          blacklistedAt: new Date(),
          blacklistedBy: reviewedBy,
          blacklistReason: flag.reason,
        });
      } else if (flag.type === 'batch') {
        await Batch.findByIdAndUpdate(flag.entityId, {
          status: 'spoiled',
        });
      }
    }

    return successResponse(
      res,
      flag,
      req.t?.('FRAUD_FLAG_UPDATED') || 'Fraud flag updated successfully',
      'FRAUD_FLAG_UPDATED',
      200,
      req
    );
  } catch (error) {
    logger.error('Update fraud flag error:', error);
    return errorResponse(
      res,
      req.t?.('ERROR') || 'Failed to update fraud flag',
      'FRAUD_ERROR',
      500,
      null,
      req
    );
  }
};

