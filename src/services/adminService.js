import Batch from '../models/Batch.js';
import User from '../models/User.js';
import Audit from '../models/Audit.js';
import FraudFlag from '../models/FraudFlag.js';
import Review from '../models/Review.js';
import mongoose from 'mongoose';

export const getOverview = async () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [
    newBatches,
    scannedBatches,
    flaggedBatches,
    totalBatches,
    totalVolume,
    totalUsers,
    newUsers,
    activeUsers,
    totalReviews,
    pendingFraudFlags,
  ] = await Promise.all([
    Batch.countDocuments({ createdAt: { $gte: today } }),
    Batch.countDocuments({ scanCount: { $gt: 0 } }),
    Batch.countDocuments({ status: 'spoiled' }),
    Batch.countDocuments(),
    Batch.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: '$quantity' },
        },
      },
    ]),
    User.countDocuments(),
    User.countDocuments({ createdAt: { $gte: weekAgo } }),
    User.countDocuments({ 
      $or: [
        { 'wallet.balance': { $gt: 0 } },
        { updatedAt: { $gte: weekAgo } },
      ],
    }),
    Review.countDocuments(),
    FraudFlag.countDocuments({ status: 'pending' }),
  ]);

  // Calculate average time to sale
  const soldBatches = await Batch.find({ status: 'sold' }).select('createdAt history');
  let totalTimeToSale = 0;
  let soldCount = 0;

  soldBatches.forEach(batch => {
    const soldHistory = batch.history.find(h => h.status === 'sold');
    if (soldHistory) {
      const timeDiff = soldHistory.timestamp - batch.createdAt;
      totalTimeToSale += timeDiff;
      soldCount += 1;
    }
  });

  const avgTimeToSale = soldCount > 0 ? totalTimeToSale / soldCount / (1000 * 60 * 60 * 24) : 0; // in days

  // Batch status distribution
  const statusDistribution = await Batch.aggregate([
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
      },
    },
  ]);

  // User role distribution
  const roleDistribution = await User.aggregate([
    { $unwind: '$roles' },
    {
      $group: {
        _id: '$roles',
        count: { $sum: 1 },
      },
    },
  ]);

  return {
    batches: {
      new: newBatches,
      scanned: scannedBatches,
      flagged: flaggedBatches,
      total: totalBatches,
      totalVolume: totalVolume[0]?.total || 0,
      avgTimeToSale: Math.round(avgTimeToSale * 100) / 100,
      statusDistribution: statusDistribution.reduce((acc, s) => {
        acc[s._id] = s.count;
        return acc;
      }, {}),
    },
    users: {
      total: totalUsers,
      new: newUsers,
      active: activeUsers,
      roleDistribution: roleDistribution.reduce((acc, r) => {
        acc[r._id] = r.count;
        return acc;
      }, {}),
    },
    reviews: {
      total: totalReviews,
    },
    fraud: {
      pendingFlags: pendingFraudFlags,
    },
  };
};

export const getFraudAlerts = async () => {
  const alerts = [];

  // Find batches with suspicious patterns
  // 1. Duplicate batch IDs
  const duplicateBatchIds = await Batch.aggregate([
    {
      $group: {
        _id: '$batchId',
        count: { $sum: 1 },
        batches: { $push: '$_id' },
      },
    },
    {
      $match: { count: { $gt: 1 } },
    },
  ]);

  for (const dup of duplicateBatchIds) {
    alerts.push({
      type: 'duplicate_batch_id',
      severity: 'high',
      batchId: dup._id,
      reason: `Duplicate batch ID detected: ${dup.count} instances`,
      batchIds: dup.batches.map(b => b.toString()),
      timestamp: new Date(),
    });
  }

  // 2. Batches with rapid status changes (potential manipulation)
  const rapidStatusChanges = await Batch.aggregate([
    {
      $match: {
        'history.4': { $exists: true }, // Has at least 5 history entries
      },
    },
    {
      $project: {
        batchId: 1,
        history: 1,
        statusChangeCount: { $size: '$history' },
        recentChanges: {
          $slice: ['$history', -5],
        },
      },
    },
  ]);

  rapidStatusChanges.forEach(batch => {
    const timeSpan = batch.recentChanges[batch.recentChanges.length - 1].timestamp -
      batch.recentChanges[0].timestamp;
    const hours = timeSpan / (1000 * 60 * 60);
    
    if (hours < 24 && batch.statusChangeCount >= 5) {
      alerts.push({
        type: 'rapid_status_change',
        severity: 'medium',
        batchId: batch.batchId,
        reason: `Rapid status changes: ${batch.statusChangeCount} changes in ${hours.toFixed(1)} hours`,
        timestamp: new Date(),
      });
    }
  });

  // 3. Failed verification attempts (tracked in audit logs)
  const failedVerifications = await Audit.find({
    eventType: 'BATCH_VERIFICATION_FAILED',
    createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }, // Last 7 days
  }).limit(50);

  failedVerifications.forEach(audit => {
    alerts.push({
      type: 'verification_failure',
      severity: 'medium',
      batchId: audit.batchId?.toString(),
      reason: 'Repeated verification failures',
      timestamp: audit.createdAt,
    });
  });

  // 4. Suspicious review patterns (all 5-star or all 1-star from same user)
  const suspiciousReviews = await Review.aggregate([
    {
      $group: {
        _id: '$userId',
        reviews: { $push: { rating: '$rating', batchId: '$batchId' } },
        count: { $sum: 1 },
      },
    },
    {
      $match: {
        count: { $gte: 5 },
      },
    },
  ]);

  suspiciousReviews.forEach(userReview => {
    const allSameRating = userReview.reviews.every(r => r.rating === userReview.reviews[0].rating);
    if (allSameRating && userReview.count >= 5) {
      alerts.push({
        type: 'suspicious_reviews',
        severity: 'low',
        userId: userReview._id.toString(),
        reason: `User has ${userReview.count} reviews, all with ${userReview.reviews[0].rating} star rating`,
        timestamp: new Date(),
      });
    }
  });

  return alerts;
};

/**
 * Get batch activity logs
 */
export const getBatchActivityLogs = async (filters = {}) => {
  const { batchId, userId, eventType, startDate, endDate, page = 1, limit = 50 } = filters;
  
  const query = {};
  if (batchId) query.batchId = new mongoose.Types.ObjectId(batchId);
  if (userId) query.actor = new mongoose.Types.ObjectId(userId);
  if (eventType) query.eventType = eventType;
  
  if (startDate || endDate) {
    query.createdAt = {};
    if (startDate) query.createdAt.$gte = new Date(startDate);
    if (endDate) query.createdAt.$lte = new Date(endDate);
  }

  const logs = await Audit.find(query)
    .populate('actor', 'name phone email roles')
    .populate('batchId', 'batchId produceType status')
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .exec();

  const total = await Audit.countDocuments(query);

  return {
    logs,
    pagination: {
      page: parseInt(page, 10),
      limit: parseInt(limit, 10),
      total,
      pages: Math.ceil(total / limit),
    },
  };
};

/**
 * Get user summaries
 */
export const getUserSummaries = async (filters = {}) => {
  const { role, kycStatus, blacklisted, page = 1, limit = 50 } = filters;
  
  const query = {};
  if (role) query.roles = role;
  if (kycStatus) query['kyc.status'] = kycStatus;
  if (blacklisted !== undefined) query.blacklisted = blacklisted;

  const users = await User.find(query)
    .select('name phone email roles kyc wallet blacklisted createdAt')
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .exec();

  const total = await User.countDocuments(query);

  return {
    users,
    pagination: {
      page: parseInt(page, 10),
      limit: parseInt(limit, 10),
      total,
      pages: Math.ceil(total / limit),
    },
  };
};

/**
 * Get fraud detection triggers
 */
export const getFraudDetectionTriggers = async (filters = {}) => {
  const { status, severity, type, page = 1, limit = 50 } = filters;
  
  const query = {};
  if (status) query.status = status;
  if (severity) query.severity = severity;
  if (type) query.type = type;

  const triggers = await FraudFlag.find(query)
    .populate('flaggedBy', 'name phone email')
    .populate('reviewedBy', 'name phone email')
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .exec();

  const total = await FraudFlag.countDocuments(query);

  return {
    triggers,
    pagination: {
      page: parseInt(page, 10),
      limit: parseInt(limit, 10),
      total,
      pages: Math.ceil(total / limit),
    },
  };
};

export const blacklistUser = async (userId, adminId, reason) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new Error('User not found');
  }

  user.blacklisted = true;
  user.blacklistedAt = new Date();
  user.blacklistedBy = adminId;
  user.blacklistReason = reason;

  await user.save();

  // Create audit log
  await Audit.create({
    eventType: 'USER_BLACKLISTED',
    actor: adminId,
    payload: {
      userId: user._id.toString(),
      reason,
    },
  });

  return user;
};

export const blacklistBatch = async (batchId, adminId, reason) => {
  const batch = await Batch.findById(batchId);
  if (!batch) {
    throw new Error('Batch not found');
  }

  // Mark batch as spoiled and add note
  batch.status = 'spoiled';
  batch.history.push({
    by: adminId,
    role: 'admin',
    status: 'spoiled',
    notes: `Blacklisted: ${reason}`,
    timestamp: new Date(),
  });

  await batch.save();

  // Create audit log
  await Audit.create({
    eventType: 'BATCH_BLACKLISTED',
    actor: adminId,
    batchId: batch._id,
    payload: {
      batchId: batch.batchId,
      reason,
    },
  });

  return batch;
};

