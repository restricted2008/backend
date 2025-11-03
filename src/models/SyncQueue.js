import mongoose from 'mongoose';

const syncQueueSchema = new mongoose.Schema(
  {
    deviceId: {
      type: String,
      required: true,
      index: true,
    },
    payloads: [
      {
        opId: {
          type: String,
          required: true,
          index: true,
        },
        method: {
          type: String,
          enum: ['POST', 'PUT', 'PATCH', 'DELETE'],
          required: true,
        },
        path: {
          type: String,
          required: true,
        },
        body: {
          type: mongoose.Schema.Types.Mixed,
        },
        clientTimestamp: {
          type: Date,
          required: true,
        },
        status: {
          type: String,
          enum: ['pending', 'applied', 'conflict', 'failed'],
          default: 'pending',
        },
        appliedAt: Date,
        conflictData: {
          type: mongoose.Schema.Types.Mixed,
        },
      },
    ],
    lastSyncAt: Date,
    conflictCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

syncQueueSchema.index({ deviceId: 1, lastSyncAt: -1 });
syncQueueSchema.index({ 'payloads.opId': 1 });

const SyncQueue = mongoose.model('SyncQueue', syncQueueSchema);

export default SyncQueue;

