/**
 * Blockchain Service
 * 
 * Service layer for interacting with KrishiRaksha smart contracts
 * Handles batch registration, transfers, quality certificates, price recording, and payouts
 */

import { ethers } from 'ethers';
import { getContracts, getProvider, isBlockchainReady } from '../config/blockchain.js';
import logger from '../utils/logger.js';
import crypto from 'crypto';

/**
 * Register a batch on blockchain using KrishiRaksha contract
 * 
 * @param {Object} batchData - Batch data to register
 * @param {string} batchData.productName - Product name
 * @param {string} batchData.variety - Variety
 * @param {number} batchData.quantity - Quantity in kg
 * @param {string} batchData.dataHash - SHA256 hash of batch data
 * @param {string} batchData.ipfsCID - IPFS CID for documents (optional)
 * @returns {Promise<{txHash: string, batchId: string}>}
 */
export const registerBatchOnChain = async (batchData) => {
  if (!isBlockchainReady()) {
    logger.warn('Blockchain not initialized, skipping on-chain registration');
    return null;
  }

  try {
    const { krishiRaksha, signer } = getContracts();
    
    if (!krishiRaksha) {
      throw new Error('KrishiRaksha contract not initialized');
    }

    if (!signer) {
      throw new Error('Blockchain signer not available - cannot write to blockchain');
    }

    const { productName, variety, quantity, dataHash, ipfsCID = '' } = batchData;

    // Convert quantity to wei if needed, or use directly (assuming kg units match)
    const quantityInWei = ethers.parseUnits(quantity.toString(), 0); // Assuming integer kg

    logger.info(`Registering batch on blockchain: ${productName}, Quantity: ${quantity}kg`);

    const tx = await krishiRaksha.registerBatch(
      productName,
      variety || '',
      quantityInWei,
      dataHash,
      ipfsCID
    );

    logger.info(`Transaction sent: ${tx.hash}`);
    
    // Wait for transaction to be mined
    const receipt = await tx.wait();
    
    logger.info(`Batch registered on blockchain - TX: ${receipt.hash}, Block: ${receipt.blockNumber}`);

    // Get the batchId from the event
    const batchRegisteredEvent = receipt.logs.find(log => {
      try {
        return krishiRaksha.interface.parseLog(log)?.name === 'BatchRegistered';
      } catch {
        return false;
      }
    });

    let onChainBatchId = null;
    if (batchRegisteredEvent) {
      const parsed = krishiRaksha.interface.parseLog(batchRegisteredEvent);
      onChainBatchId = parsed.args.batchId.toString();
    }

    return {
      txHash: receipt.hash,
      blockNumber: receipt.blockNumber,
      onChainBatchId,
      network: process.env.BLOCKCHAIN_NETWORK || 'localhost',
    };
  } catch (error) {
    logger.error('Error registering batch on blockchain:', error);
    throw new Error(`Blockchain registration failed: ${error.message}`);
  }
};

/**
 * Anchor batch data hash on BatchTraceability contract (lightweight option)
 * 
 * @param {string} batchId - Batch ID
 * @param {string} dataHash - SHA256 hash of batch data
 * @returns {Promise<{txHash: string}>}
 */
export const anchorBatchHash = async (batchId, dataHash) => {
  if (!isBlockchainReady()) {
    logger.warn('Blockchain not initialized, skipping hash anchoring');
    return null;
  }

  try {
    const { batchTraceability, signer } = getContracts();
    
    if (!batchTraceability) {
      throw new Error('BatchTraceability contract not initialized');
    }

    if (!signer) {
      throw new Error('Blockchain signer not available');
    }

    // Convert batchId to uint256 (assuming it's numeric or can be converted)
    const batchIdUint = parseBatchIdToUint(batchId);

    logger.info(`Anchoring batch hash on blockchain: ${batchId}`);

    const tx = await batchTraceability.anchorBatch(batchIdUint, dataHash);
    
    logger.info(`Transaction sent: ${tx.hash}`);
    
    const receipt = await tx.wait();
    
    logger.info(`Batch hash anchored - TX: ${receipt.hash}`);

    return {
      txHash: receipt.hash,
      blockNumber: receipt.blockNumber,
      network: process.env.BLOCKCHAIN_NETWORK || 'localhost',
    };
  } catch (error) {
    logger.error('Error anchoring batch hash:', error);
    throw new Error(`Blockchain anchoring failed: ${error.message}`);
  }
};

/**
 * Transfer batch ownership on blockchain
 * 
 * @param {string} onChainBatchId - On-chain batch ID
 * @param {string} toAddress - Recipient Ethereum address
 * @param {string} status - New status (REGISTERED, IN_TRANSIT, RETAIL, SOLD)
 * @returns {Promise<{txHash: string}>}
 */
export const transferBatchOnChain = async (onChainBatchId, toAddress, status) => {
  if (!isBlockchainReady()) {
    logger.warn('Blockchain not initialized, skipping transfer');
    return null;
  }

  try {
    const { krishiRaksha, signer } = getContracts();
    
    if (!krishiRaksha || !signer) {
      throw new Error('Contract or signer not available');
    }

    // Map status to enum value
    const statusEnum = mapStatusToEnum(status);
    const batchIdUint = parseBatchIdToUint(onChainBatchId);

    logger.info(`Transferring batch on blockchain: ${onChainBatchId} -> ${toAddress}`);

    const tx = await krishiRaksha.transferBatch(batchIdUint, toAddress, statusEnum);
    const receipt = await tx.wait();

    logger.info(`Batch transferred - TX: ${receipt.hash}`);

    return {
      txHash: receipt.hash,
      blockNumber: receipt.blockNumber,
    };
  } catch (error) {
    logger.error('Error transferring batch on blockchain:', error);
    throw new Error(`Blockchain transfer failed: ${error.message}`);
  }
};

/**
 * Finalize batch on blockchain
 * 
 * @param {string} onChainBatchId - On-chain batch ID
 * @returns {Promise<{txHash: string}>}
 */
export const finalizeBatchOnChain = async (onChainBatchId) => {
  if (!isBlockchainReady()) {
    logger.warn('Blockchain not initialized, skipping finalization');
    return null;
  }

  try {
    const { krishiRaksha, signer } = getContracts();
    
    if (!krishiRaksha || !signer) {
      throw new Error('Contract or signer not available');
    }

    const batchIdUint = parseBatchIdToUint(onChainBatchId);

    logger.info(`Finalizing batch on blockchain: ${onChainBatchId}`);

    const tx = await krishiRaksha.finalizeBatch(batchIdUint);
    const receipt = await tx.wait();

    logger.info(`Batch finalized - TX: ${receipt.hash}`);

    return {
      txHash: receipt.hash,
      blockNumber: receipt.blockNumber,
    };
  } catch (error) {
    logger.error('Error finalizing batch on blockchain:', error);
    throw new Error(`Blockchain finalization failed: ${error.message}`);
  }
};

/**
 * Add quality certificate on blockchain
 * 
 * @param {string} onChainBatchId - On-chain batch ID
 * @param {Object} certData - Certificate data
 * @returns {Promise<{txHash: string, certId: string}>}
 */
export const addQualityCertificateOnChain = async (onChainBatchId, certData) => {
  if (!isBlockchainReady()) {
    logger.warn('Blockchain not initialized, skipping quality certificate');
    return null;
  }

  try {
    const { krishiRaksha, signer } = getContracts();
    
    if (!krishiRaksha || !signer) {
      throw new Error('Contract or signer not available');
    }

    const batchIdUint = parseBatchIdToUint(onChainBatchId);
    const statusEnum = mapQualityStatusToEnum(certData.status || 'APPROVED');
    const expiryDate = certData.expiryDate 
      ? Math.floor(new Date(certData.expiryDate).getTime() / 1000)
      : Math.floor(Date.now() / 1000) + 365 * 24 * 60 * 60; // Default 1 year

    logger.info(`Adding quality certificate on blockchain: ${onChainBatchId}`);

    const tx = await krishiRaksha.addQualityCertificate(
      batchIdUint,
      statusEnum,
      certData.testResults || '',
      certData.ipfsCID || '',
      expiryDate
    );
    
    const receipt = await tx.wait();

    // Extract certId from event
    let certId = null;
    const event = receipt.logs.find(log => {
      try {
        return krishiRaksha.interface.parseLog(log)?.name === 'QualityCertificateAdded';
      } catch {
        return false;
      }
    });

    if (event) {
      const parsed = krishiRaksha.interface.parseLog(event);
      certId = parsed.args.certId.toString();
    }

    logger.info(`Quality certificate added - TX: ${receipt.hash}, CertID: ${certId}`);

    return {
      txHash: receipt.hash,
      certId,
      blockNumber: receipt.blockNumber,
    };
  } catch (error) {
    logger.error('Error adding quality certificate on blockchain:', error);
    throw new Error(`Blockchain quality certificate failed: ${error.message}`);
  }
};

/**
 * Record price on blockchain
 * 
 * @param {string} onChainBatchId - On-chain batch ID
 * @param {number} pricePerKg - Price per kg (in wei or base currency)
 * @param {string} stage - Stage (FARM, DISTRIBUTOR, RETAIL)
 * @returns {Promise<{txHash: string}>}
 */
export const recordPriceOnChain = async (onChainBatchId, pricePerKg, stage) => {
  if (!isBlockchainReady()) {
    logger.warn('Blockchain not initialized, skipping price recording');
    return null;
  }

  try {
    const { krishiRaksha, signer } = getContracts();
    
    if (!krishiRaksha || !signer) {
      throw new Error('Contract or signer not available');
    }

    const batchIdUint = parseBatchIdToUint(onChainBatchId);
    const priceInWei = ethers.parseEther(pricePerKg.toString());

    logger.info(`Recording price on blockchain: ${onChainBatchId}, ${pricePerKg} per kg`);

    const tx = await krishiRaksha.recordPrice(batchIdUint, priceInWei, stage);
    const receipt = await tx.wait();

    logger.info(`Price recorded - TX: ${receipt.hash}`);

    return {
      txHash: receipt.hash,
      blockNumber: receipt.blockNumber,
    };
  } catch (error) {
    logger.error('Error recording price on blockchain:', error);
    throw new Error(`Blockchain price recording failed: ${error.message}`);
  }
};

/**
 * Get batch data from blockchain
 * 
 * @param {string} onChainBatchId - On-chain batch ID
 * @returns {Promise<Object>}
 */
export const getBatchFromChain = async (onChainBatchId) => {
  if (!isBlockchainReady()) {
    throw new Error('Blockchain not initialized');
  }

  try {
    const { krishiRaksha } = getContracts();
    
    if (!krishiRaksha) {
      throw new Error('KrishiRaksha contract not initialized');
    }

    const batchIdUint = parseBatchIdToUint(onChainBatchId);
    const batch = await krishiRaksha.getBatch(batchIdUint);

    return {
      batchId: batch.batchId.toString(),
      productName: batch.productName,
      variety: batch.variety,
      quantity: batch.quantity.toString(),
      farmer: batch.farmer,
      currentOwner: batch.currentOwner,
      status: batch.status,
      registrationTime: batch.registrationTime.toString(),
      finalized: batch.finalized,
      dataHash: batch.dataHash,
      ipfsCID: batch.ipfsCID,
    };
  } catch (error) {
    logger.error('Error getting batch from blockchain:', error);
    throw new Error(`Failed to get batch from blockchain: ${error.message}`);
  }
};

/**
 * Get full batch details including quality and price history
 * 
 * @param {string} onChainBatchId - On-chain batch ID
 * @returns {Promise<Object>}
 */
export const getBatchFullDetailsFromChain = async (onChainBatchId) => {
  if (!isBlockchainReady()) {
    throw new Error('Blockchain not initialized');
  }

  try {
    const { krishiRaksha } = getContracts();
    
    if (!krishiRaksha) {
      throw new Error('KrishiRaksha contract not initialized');
    }

    const batchIdUint = parseBatchIdToUint(onChainBatchId);
    const [batch, qualityCerts, priceHistory] = await krishiRaksha.getBatchFullDetails(batchIdUint);

    return {
      batch: {
        batchId: batch.batchId.toString(),
        productName: batch.productName,
        variety: batch.variety,
        quantity: batch.quantity.toString(),
        farmer: batch.farmer,
        currentOwner: batch.currentOwner,
        status: batch.status,
        finalized: batch.finalized,
      },
      qualityCertificates: qualityCerts.map(cert => ({
        certId: cert.certId.toString(),
        batchId: cert.batchId.toString(),
        inspector: cert.inspector,
        status: cert.status,
        testResults: cert.testResults,
        ipfsCID: cert.ipfsCID,
        timestamp: cert.timestamp.toString(),
        expiryDate: cert.expiryDate.toString(),
      })),
      priceHistory: priceHistory.map(price => ({
        batchId: price.batchId.toString(),
        recorder: price.recorder,
        pricePerKg: price.pricePerKg.toString(),
        totalPrice: price.totalPrice.toString(),
        stage: price.stage,
        timestamp: price.timestamp.toString(),
      })),
    };
  } catch (error) {
    logger.error('Error getting full batch details from blockchain:', error);
    throw new Error(`Failed to get batch details: ${error.message}`);
  }
};

/**
 * Verify batch hash on BatchTraceability contract
 * 
 * @param {string} batchId - Batch ID
 * @param {string} dataHash - Data hash to verify
 * @returns {Promise<boolean>}
 */
export const verifyBatchHash = async (batchId, dataHash) => {
  if (!isBlockchainReady()) {
    return false;
  }

  try {
    const { batchTraceability } = getContracts();
    
    if (!batchTraceability) {
      return false;
    }

    const batchIdUint = parseBatchIdToUint(batchId);
    const verified = await batchTraceability.verifyBatch(batchIdUint, dataHash);
    
    return verified;
  } catch (error) {
    logger.error('Error verifying batch hash:', error);
    return false;
  }
};

/**
 * Generate data hash for batch
 * 
 * @param {Object} batchData - Batch data
 * @returns {string} SHA256 hash
 */
export const generateBatchDataHash = (batchData) => {
  const canonicalData = {
    batchId: batchData.batchId,
    produceType: batchData.produceType,
    variety: batchData.variety,
    quantity: batchData.quantity,
    unit: batchData.unit,
    harvestDate: batchData.harvestDate?.toISOString?.() || batchData.harvestDate,
    location: batchData.location,
    owner: batchData.owner?.toString?.() || batchData.owner,
  };

  const dataString = JSON.stringify(canonicalData);
  return crypto.createHash('sha256').update(dataString).digest('hex');
};

/**
 * Parse batch ID to uint256
 * Handles both numeric strings and alphanumeric batch IDs
 */
const parseBatchIdToUint = (batchId) => {
  // If it's already a number string, use it
  if (/^\d+$/.test(batchId)) {
    return BigInt(batchId);
  }

  // For alphanumeric IDs, create a numeric hash
  const hash = crypto.createHash('sha256').update(batchId).digest('hex');
  return BigInt('0x' + hash.substring(0, 16)); // Use first 16 hex chars as uint256
};

/**
 * Map status string to enum value
 */
const mapStatusToEnum = (status) => {
  const statusMap = {
    'REGISTERED': 0,
    'IN_TRANSIT': 1,
    'DELIVERED': 2,
    'RETAIL': 3,
    'SOLD': 4,
    'FLAGGED': 5,
    'registered': 0,
    'in_transit': 1,
    'delivered': 2,
    'retail': 3,
    'sold': 4,
    'flagged': 5,
  };
  return statusMap[status] ?? 0;
};

/**
 * Map quality status to enum value
 */
const mapQualityStatusToEnum = (status) => {
  const statusMap = {
    'PENDING': 0,
    'APPROVED': 1,
    'REJECTED': 2,
    'EXPIRED': 3,
    'pending': 0,
    'approved': 1,
    'rejected': 2,
    'expired': 3,
  };
  return statusMap[status] ?? 0;
};

