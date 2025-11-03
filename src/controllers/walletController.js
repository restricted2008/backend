import { successResponse, errorResponse } from '../utils/response.js';
import * as walletService from '../services/walletService.js';
import logger from '../utils/logger.js';

export const getWallet = async (req, res) => {
  try {
    const { userId } = req.params;
    const actualUserId = userId === 'me' ? req.userId : userId;
    
    // Users can only view their own wallet unless admin
    if (actualUserId !== req.userId && !req.user?.roles?.includes('admin')) {
      return res.status(403).json({
        success: false,
        code: 'FORBIDDEN',
        message: 'Access denied',
      });
    }

    const wallet = await walletService.getWallet(actualUserId);
    return successResponse(res, wallet, 'Wallet retrieved successfully', 'WALLET_RETRIEVED');
  } catch (error) {
    logger.error('Get wallet error:', error);
    return errorResponse(res, error.message || 'Failed to retrieve wallet', 'WALLET_GET_ERROR', 400);
  }
};

export const requestPayout = async (req, res) => {
  try {
    const { userId } = req.params;
    const actualUserId = userId === 'me' ? req.userId : userId;

    if (actualUserId !== req.userId && !req.user?.roles?.includes('admin')) {
      return res.status(403).json({
        success: false,
        code: 'FORBIDDEN',
        message: 'Access denied',
      });
    }

    const result = await walletService.requestPayout(actualUserId, req.body);
    return successResponse(res, result, 'Payout requested successfully', 'PAYOUT_REQUESTED', 201);
  } catch (error) {
    logger.error('Request payout error:', error);
    if (error.message === 'Insufficient balance') {
      return errorResponse(res, error.message, 'INSUFFICIENT_BALANCE', 400);
    }
    return errorResponse(res, error.message || 'Failed to request payout', 'PAYOUT_ERROR', 400);
  }
};

export const completePayout = async (req, res) => {
  try {
    const { payoutRequestId } = req.body;
    const { approved } = req.body;

    const result = await walletService.completePayout(payoutRequestId, approved);
    return successResponse(res, result, 'Payout processed successfully', 'PAYOUT_COMPLETED');
  } catch (error) {
    logger.error('Complete payout error:', error);
    return errorResponse(res, error.message || 'Failed to complete payout', 'PAYOUT_ERROR', 400);
  }
};

