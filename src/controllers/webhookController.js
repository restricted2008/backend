import { successResponse, errorResponse } from '../utils/response.js';
import * as batchService from '../services/batchService.js';
import logger from '../utils/logger.js';

export const blockchainSigned = async (req, res) => {
  try {
    const { qrSigningRequestId, signature, txHash, network, anchoredAt } = req.body;

    if (!qrSigningRequestId || !signature || !txHash) {
      return errorResponse(res, 'Missing required fields: qrSigningRequestId, signature, txHash', 'VALIDATION_ERROR', 400);
    }

    const batch = await batchService.updateBlockchainAnchored(qrSigningRequestId, {
      signature,
      txHash,
      network: network || 'ethereum',
      anchoredAt,
    });

    return successResponse(res, batch.toJSON(), 'Blockchain anchor updated successfully', 'BLOCKCHAIN_ANCHORED');
  } catch (error) {
    logger.error('Webhook blockchain signed error:', error);
    if (error.message === 'Batch not found for QR signing request') {
      return errorResponse(res, error.message, 'NOT_FOUND', 404);
    }
    return errorResponse(res, error.message || 'Webhook processing failed', 'WEBHOOK_ERROR', 400);
  }
};

