/**
 * Blockchain Controller
 * 
 * Handles HTTP requests for blockchain operations
 */

import { successResponse, errorResponse, notFoundResponse } from '../utils/response.js';
import * as blockchainService from '../services/blockchainService.js';
import { isBlockchainReady } from '../config/blockchain.js';
import logger from '../utils/logger.js';

/**
 * Get batch data from blockchain
 */
export const getBatchFromChain = async (req, res) => {
  try {
    if (!isBlockchainReady()) {
      return errorResponse(res, 'Blockchain not initialized', 'BLOCKCHAIN_NOT_READY', 503);
    }

    const { onChainBatchId } = req.params;
    const batchData = await blockchainService.getBatchFromChain(onChainBatchId);

    return successResponse(res, batchData, 'Batch retrieved from blockchain', 'BATCH_RETRIEVED');
  } catch (error) {
    logger.error('Get batch from chain error:', error);
    if (error.message.includes('does not exist') || error.message.includes('Batch does not exist')) {
      return notFoundResponse(res, 'Batch not found on blockchain');
    }
    return errorResponse(res, error.message || 'Failed to retrieve batch from blockchain', 'BLOCKCHAIN_ERROR', 400);
  }
};

/**
 * Get full batch details from blockchain
 */
export const getBatchFullDetailsFromChain = async (req, res) => {
  try {
    if (!isBlockchainReady()) {
      return errorResponse(res, 'Blockchain not initialized', 'BLOCKCHAIN_NOT_READY', 503);
    }

    const { onChainBatchId } = req.params;
    const batchData = await blockchainService.getBatchFullDetailsFromChain(onChainBatchId);

    return successResponse(res, batchData, 'Full batch details retrieved from blockchain', 'BATCH_DETAILS_RETRIEVED');
  } catch (error) {
    logger.error('Get batch full details error:', error);
    if (error.message.includes('does not exist')) {
      return notFoundResponse(res, 'Batch not found on blockchain');
    }
    return errorResponse(res, error.message || 'Failed to retrieve batch details', 'BLOCKCHAIN_ERROR', 400);
  }
};

/**
 * Verify batch hash
 */
export const verifyBatchHash = async (req, res) => {
  try {
    if (!isBlockchainReady()) {
      return errorResponse(res, 'Blockchain not initialized', 'BLOCKCHAIN_NOT_READY', 503);
    }

    const { batchId } = req.params;
    const { dataHash } = req.body;

    if (!dataHash) {
      return errorResponse(res, 'dataHash is required', 'VALIDATION_ERROR', 400);
    }

    const verified = await blockchainService.verifyBatchHash(batchId, dataHash);

    return successResponse(res, { verified, batchId, dataHash }, 
      verified ? 'Hash verified successfully' : 'Hash verification failed', 
      verified ? 'HASH_VERIFIED' : 'HASH_VERIFICATION_FAILED');
  } catch (error) {
    logger.error('Verify batch hash error:', error);
    return errorResponse(res, error.message || 'Hash verification failed', 'BLOCKCHAIN_ERROR', 400);
  }
};

/**
 * Get blockchain status
 */
export const getBlockchainStatus = async (req, res) => {
  try {
    const { getProvider, getContracts } = await import('../config/blockchain.js');
    const provider = getProvider();
    const contracts = getContracts();

    if (!isBlockchainReady()) {
      return successResponse(res, {
        ready: false,
        message: 'Blockchain not initialized',
      }, 'Blockchain status', 'BLOCKCHAIN_STATUS');
    }

    let networkInfo = null;
    let blockNumber = null;

    try {
      if (provider) {
        networkInfo = await provider.getNetwork();
        blockNumber = await provider.getBlockNumber();
      }
    } catch (error) {
      logger.warn('Failed to get blockchain network info:', error);
    }

    const status = {
      ready: true,
      network: networkInfo ? {
        name: networkInfo.name,
        chainId: networkInfo.chainId.toString(),
        blockNumber,
      } : null,
      contracts: {
        krishiRaksha: contracts.krishiRaksha ? 'initialized' : 'not configured',
        batchTraceability: contracts.batchTraceability ? 'initialized' : 'not configured',
        krishiSetu: contracts.krishiSetu ? 'initialized' : 'not configured',
      },
    };

    return successResponse(res, status, 'Blockchain status retrieved', 'BLOCKCHAIN_STATUS');
  } catch (error) {
    logger.error('Get blockchain status error:', error);
    return errorResponse(res, error.message || 'Failed to get blockchain status', 'BLOCKCHAIN_ERROR', 400);
  }
};

/**
 * Get all batches from blockchain (admin only)
 */
export const getAllBatchesFromChain = async (req, res) => {
  try {
    if (!isBlockchainReady()) {
      return errorResponse(res, 'Blockchain not initialized', 'BLOCKCHAIN_NOT_READY', 503);
    }

    // This would require an indexer or event filtering
    // For now, return a message indicating this feature needs implementation
    return errorResponse(res, 'Batch enumeration requires event indexing - not yet implemented', 'NOT_IMPLEMENTED', 501);
  } catch (error) {
    logger.error('Get all batches error:', error);
    return errorResponse(res, error.message || 'Failed to get batches', 'BLOCKCHAIN_ERROR', 400);
  }
};

