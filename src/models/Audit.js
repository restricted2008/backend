import mongoose from 'mongoose';

const auditSchema = new mongoose.Schema(
  {
    eventType: {
      type: String,
      required: true,
      index: true,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    batchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Batch',
      index: true,
    },
    payload: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    processed: {
      type: Boolean,
      default: false,
      index: true,
    },
    processedAt: Date,
    txHash: String,
  },
  {
    timestamps: true,
  }
);

auditSchema.index({ eventType: 1, createdAt: -1 });
auditSchema.index({ processed: 1, createdAt: -1 });
auditSchema.index({ batchId: 1, createdAt: -1 });

const Audit = mongoose.model('Audit', auditSchema);

export default Audit;

