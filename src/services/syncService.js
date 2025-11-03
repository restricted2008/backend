import SyncQueue from '../models/SyncQueue.js';
import Batch from '../models/Batch.js';
import User from '../models/User.js';
import { getRedis } from '../config/redis.js';
import logger from '../utils/logger.js';

const SYNC_WINDOW_DAYS = parseInt(
  JSON.parse(process.env.BUSINESS_CONFIG || '{}').OFFLINE_SYNC_WINDOW_DAYS || '30',
  10
);

export const processSyncPush = async (deviceId, operations, lastSyncAt) => {
  const redis = getRedis();
  const applied = [];
  const conflicts = [];
  const serverTime = new Date();

  // Get or create sync queue for device
  let syncQueue = await SyncQueue.findOne({ deviceId });
  if (!syncQueue) {
    syncQueue = await SyncQueue.create({ deviceId, payloads: [] });
  }

  // Process each operation
  for (const op of operations) {
    try {
      // Check idempotency with Redis
      if (redis) {
        const seen = await redis.get(`sync:op:${op.opId}`);
        if (seen) {
          logger.info(`Duplicate operation ${op.opId} - skipping`);
          applied.push(op.opId);
          continue;
        }
        await redis.setEx(`sync:op:${op.opId}`, 86400, '1'); // 24h TTL
      }

      // Apply operation based on method and path
      const result = await applyOperation(op);
      applied.push(op.opId);

      // Update sync queue payload status
      const payload = syncQueue.payloads.find(p => p.opId === op.opId);
      if (payload) {
        payload.status = 'applied';
        payload.appliedAt = new Date();
      } else {
        syncQueue.payloads.push({
          ...op,
          status: 'applied',
          appliedAt: new Date(),
        });
      }
    } catch (error) {
      logger.error(`Operation ${op.opId} failed:`, error);

      if (error.code === 'VERSION_CONFLICT') {
        conflicts.push({
          opId: op.opId,
          status: 'conflict',
          serverVersion: error.serverVersion,
          mergeSuggestion: error.mergeSuggestion,
        });

        const payload = syncQueue.payloads.find(p => p.opId === op.opId);
        if (payload) {
          payload.status = 'conflict';
          payload.conflictData = error.serverVersion;
        }
        syncQueue.conflictCount += 1;
      } else {
        // Other errors - mark as failed but don't add to conflicts
        const payload = syncQueue.payloads.find(p => p.opId === op.opId);
        if (payload) {
          payload.status = 'failed';
        }
      }
    }
  }

  // Update sync queue
  syncQueue.lastSyncAt = serverTime;
  await syncQueue.save();

  return {
    applied,
    conflicts,
    serverTime: serverTime.toISOString(),
  };
};

const applyOperation = async (op) => {
  const { method, path, body } = op;

  // Parse path to extract resource and ID
  const pathParts = path.split('/').filter(Boolean);
  const resource = pathParts[0];
  const resourceId = pathParts[1];

  switch (method) {
    case 'POST':
      return await handleCreate(resource, body);
    
    case 'PUT':
    case 'PATCH':
      if (!resourceId) throw new Error('Resource ID required for update');
      return await handleUpdate(resource, resourceId, body);
    
    case 'DELETE':
      if (!resourceId) throw new Error('Resource ID required for delete');
      return await handleDelete(resource, resourceId);
    
    default:
      throw new Error(`Unsupported method: ${method}`);
  }
};

const handleCreate = async (resource, body) => {
  // This is a placeholder - in real implementation, route to appropriate service
  logger.info(`Create ${resource}:`, body);
  return { success: true };
};

const handleUpdate = async (resource, resourceId, body) => {
  if (resource === 'batches' || resource === 'batch') {
    const batch = await Batch.findById(resourceId);
    if (!batch) {
      throw new Error('Batch not found');
    }

    // Check version for optimistic locking
    if (body.version && batch.version !== body.version) {
      throw {
        code: 'VERSION_CONFLICT',
        serverVersion: batch.toJSON(),
        mergeSuggestion: 'Refresh and reapply changes',
      };
    }

    // Apply updates
    if (body.status) batch.status = body.status;
    if (body.location) batch.location = { ...batch.location, ...body.location };
    if (body.notes) {
      batch.history.push({
        by: body.userId,
        role: body.role || 'user',
        status: body.status || batch.status,
        notes: body.notes,
        timestamp: new Date(),
      });
    }

    batch.version = (batch.version || 1) + 1;
    await batch.save();

    return batch.toJSON();
  }

  throw new Error(`Update not supported for resource: ${resource}`);
};

const handleDelete = async (resource, resourceId) => {
  logger.info(`Delete ${resource} ${resourceId}`);
  // Implement delete logic as needed
  return { success: true };
};

export const getSyncPull = async (deviceId, since) => {
  const cutoffDate = since ? new Date(since) : new Date(Date.now() - SYNC_WINDOW_DAYS * 24 * 60 * 60 * 1000);

  // Get batches updated since cutoff
  const batches = await Batch.find({
    updatedAt: { $gte: cutoffDate },
  })
    .populate('owner', 'name phone')
    .limit(1000);

  // Format as sync events
  const events = batches.map(batch => ({
    type: 'batch_updated',
    resource: 'batch',
    resourceId: batch._id.toString(),
    data: batch.toJSON(),
    timestamp: batch.updatedAt,
  }));

  return {
    events,
    serverTime: new Date().toISOString(),
  };
};

