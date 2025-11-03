import Batch from '../models/Batch.js';
import User from '../models/User.js';
import Audit from '../models/Audit.js';
import crypto from 'crypto';
import logger from '../utils/logger.js';
import * as blockchainService from './blockchainService.js';

export const createBatch = async (batchData, ownerId) => {
  const {
    batchId,
    produceType,
    variety,
    grade,
    quantity,
    unit,
    harvestDate,
    location,
    metadata,
    expiryDate,
    storageTempRange,
    images,
  } = batchData;

  // Generate batch ID if not provided
  const finalBatchId = batchId || `BATCH-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

  // Check if batchId already exists
  const existingBatch = await Batch.findOne({ batchId: finalBatchId });
  if (existingBatch) {
    throw new Error('Batch ID already exists');
  }

  const batch = await Batch.create({
    batchId: finalBatchId,
    owner: ownerId,
    produceType,
    variety,
    grade,
    quantity,
    unit: unit || 'kg',
    harvestDate: new Date(harvestDate),
    location,
    metadata: metadata || {},
    expiryDate: expiryDate ? new Date(expiryDate) : undefined,
    storageTempRange,
    images: images || [],
    history: [
      {
        by: ownerId,
        role: 'farmer',
        status: 'registered',
        notes: 'Batch registered',
        timestamp: new Date(),
        location,
      },
    ],
  });

  // Create audit log
  await Audit.create({
    eventType: 'BATCH_CREATED',
    actor: ownerId,
    batchId: batch._id,
    payload: {
      batchId: finalBatchId,
      produceType,
      quantity,
    },
  });

  // Register batch on blockchain (async, non-blocking)
  try {
    const dataHash = blockchainService.generateBatchDataHash({
      batchId: finalBatchId,
      produceType,
      variety,
      quantity,
      unit: unit || 'kg',
      harvestDate: batch.harvestDate,
      location,
      owner: ownerId,
    });

    // Try to register on main contract first, fallback to hash anchoring
    const blockchainResult = await blockchainService.registerBatchOnChain({
      productName: produceType,
      variety: variety || '',
      quantity,
      dataHash,
      ipfsCID: '', // Can be added later if IPFS is integrated
    }).catch(async (error) => {
      logger.warn('Main contract registration failed, trying hash anchoring:', error.message);
      // Fallback to lightweight hash anchoring
      return await blockchainService.anchorBatchHash(finalBatchId, dataHash);
    });

    if (blockchainResult) {
      // Update batch with blockchain data
      batch.blockchainAnchored = {
        onChainId: blockchainResult.onChainBatchId || finalBatchId,
        txHash: blockchainResult.txHash,
        network: blockchainResult.network || 'ethereum',
        anchoredAt: new Date(),
      };
      await batch.save();
      logger.info(`Batch ${finalBatchId} registered on blockchain: ${blockchainResult.txHash}`);
    }
  } catch (blockchainError) {
    // Don't fail batch creation if blockchain fails - log and continue
    logger.error('Blockchain registration failed (non-critical):', blockchainError);
  }

  return batch;
};

export const getBatch = async (batchId, userId = null) => {
  // Try to find by MongoDB _id first, then by batchId string
  let batch = await Batch.findById(batchId).populate('owner', 'name phone roles');
  
  if (!batch) {
    batch = await Batch.findOne({ batchId }).populate('owner', 'name phone roles');
  }
  
  if (!batch) {
    throw new Error('Batch not found');
  }

  return batch;
};

export const updateBatchStatus = async (batchId, updateData, userId, userRole) => {
  const { status, notes, location, version } = updateData;

  // Try to find by MongoDB _id first, then by batchId string
  let batch = await Batch.findById(batchId);
  if (!batch) {
    batch = await Batch.findOne({ batchId });
  }
  
  if (!batch) {
    throw new Error('Batch not found');
  }

  // Optimistic locking check
  if (version && batch.version !== version) {
    throw new Error('Batch version conflict - please refresh and try again');
  }

  // Update batch
  batch.status = status;
  batch.version = (batch.version || 1) + 1;
  
  if (location) {
    batch.location = { ...batch.location, ...location };
  }

  // Add history entry
  batch.history.push({
    by: userId,
    role: userRole,
    status,
    notes: notes || `Status changed to ${status}`,
    timestamp: new Date(),
    location: location || batch.location,
  });

  await batch.save();

  // Update blockchain if batch is on-chain and status changes require it
  if (batch.blockchainAnchored?.txHash && batch.blockchainAnchored?.onChainId) {
    try {
      const statusMap = {
        'in_transit': 'IN_TRANSIT',
        'sold': 'SOLD',
        'delivered': 'DELIVERED',
        'retail': 'RETAIL',
      };

      if (statusMap[status]) {
        // If batch needs to be finalized (sold), finalize on blockchain
        if (status === 'sold') {
          await blockchainService.finalizeBatchOnChain(batch.blockchainAnchored.onChainId);
          logger.info(`Batch ${batch.batchId} finalized on blockchain`);
        }
      }
    } catch (blockchainError) {
      // Non-critical - log but don't fail
      logger.warn('Blockchain status update failed (non-critical):', blockchainError.message);
    }
  }

  // Audit log
  await Audit.create({
    eventType: 'BATCH_STATUS_UPDATED',
    actor: userId,
    batchId: batch._id,
    payload: {
      status,
      notes,
    },
  });

  return batch;
};

export const generateQRPayload = async (batchId, userId) => {
  // Try to find by MongoDB _id first, then by batchId string
  let batch = await Batch.findById(batchId).populate('owner');
  if (!batch) {
    batch = await Batch.findOne({ batchId }).populate('owner');
  }
  
  if (!batch) {
    throw new Error('Batch not found');
  }

  // Verify ownership or admin access
  if (batch.owner._id.toString() !== userId.toString()) {
    const user = await User.findById(userId);
    if (!user.roles.includes('admin')) {
      throw new Error('Unauthorized to generate QR for this batch');
    }
  }

  // Create canonical payload for blockchain signing
  const canonicalPayload = {
    batchId: batch.batchId,
    ownerId: batch.owner._id.toString(),
    produceType: batch.produceType,
    quantity: batch.quantity,
    unit: batch.unit,
    harvestDate: batch.harvestDate.toISOString(),
    createdAt: batch.createdAt.toISOString(),
    nonce: crypto.randomBytes(16).toString('hex'),
  };

  // Create hash of payload
  const payloadString = JSON.stringify(canonicalPayload);
  const payloadHash = crypto.createHash('sha256').update(payloadString).digest('hex');

  // Generate QR signing request ID
  const qrSigningRequestId = `QR-REQ-${Date.now()}-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;

  // Update batch with QR data
  batch.qrCode = {
    url: null, // Will be set after blockchain signing
    signedPayload: null,
    signedAt: null,
    signatureVersion: '1.0',
    payloadHash,
  };
  batch.qrSigningRequestId = qrSigningRequestId;
  await batch.save();

  return {
    qrSigningRequestId,
    payload: canonicalPayload,
    payloadHash,
    batchId: batch._id.toString(),
  };
};

export const scanBatch = async (batchId, deviceInfo = {}) => {
  // Try to find by MongoDB _id first, then by batchId string
  let batch = await Batch.findById(batchId).populate('owner', 'name phone');
  if (!batch) {
    batch = await Batch.findOne({ batchId }).populate('owner', 'name phone');
  }
  
  if (!batch) {
    throw new Error('Batch not found');
  }

  // Increment scan count
  batch.scanCount = (batch.scanCount || 0) + 1;
  await batch.save();

  // Create audit log
  await Audit.create({
    eventType: 'BATCH_SCANNED',
    payload: {
      batchId: batch.batchId,
      deviceInfo,
    },
  });

  // Return provenance data
  return {
    batchId: batch.batchId,
    produceName: batch.produceType,
    produceType: batch.produceType,
    quantity: batch.quantity,
    unit: batch.unit,
    harvestDate: batch.harvestDate,
    location: batch.location,
    status: batch.status,
    owner: {
      name: batch.owner.name,
      phone: batch.owner.phone,
    },
    history: batch.history,
    verification: {
      blockchainAnchored: !!batch.blockchainAnchored.txHash,
      verifiedAt: batch.blockchainAnchored.anchoredAt,
      txHash: batch.blockchainAnchored.txHash,
    },
    freshnessStatus: batch.expiryDate && new Date() > batch.expiryDate ? 'expired' : 'fresh',
  };
};

export const getBatches = async (filters = {}) => {
  const { ownerId, status, page = 1, limit = 20 } = filters;
  
  const query = {};
  if (ownerId) query.owner = ownerId;
  if (status) query.status = status;

  const skip = (page - 1) * limit;
  
  const batches = await Batch.find(query)
    .populate('owner', 'name phone roles')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Batch.countDocuments(query);

  return {
    batches,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const updateBlockchainAnchored = async (qrSigningRequestId, blockchainData) => {
  const { signature, txHash, network, anchoredAt } = blockchainData;

  const batch = await Batch.findOne({ qrSigningRequestId });
  if (!batch) {
    throw new Error('Batch not found for QR signing request');
  }
  
  // Batch found by qrSigningRequestId - no need for alternative lookup

  // Update batch with blockchain data
  batch.blockchainAnchored = {
    onChainId: txHash,
    txHash,
    network: network || 'ethereum',
    anchoredAt: anchoredAt ? new Date(anchoredAt) : new Date(),
  };

  batch.qrCode.signedPayload = {
    signature,
    txHash,
    network,
    signedAt: new Date(),
  };
  batch.qrCode.signedAt = new Date();

  await batch.save();

  // Create audit log
  await Audit.create({
    eventType: 'BATCH_BLOCKCHAIN_ANCHORED',
    actor: null, // System event
    batchId: batch._id,
    payload: {
      txHash,
      network,
    },
    txHash,
  });

  return batch;
};

