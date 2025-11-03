import mongoose from 'mongoose';

const fraudFlagSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['batch', 'user', 'review', 'transaction'],
      required: true,
      index: true,
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    entityType: {
      type: String,
      enum: ['Batch', 'User', 'Review', 'Wallet'],
      required: true,
    },
    flaggedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    reason: {
      type: String,
      required: true,
    },
    severity: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'medium',
      index: true,
    },
    status: {
      type: String,
      enum: ['pending', 'under_review', 'resolved', 'confirmed', 'false_positive'],
      default: 'pending',
      index: true,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    reviewedAt: Date,
    resolutionNotes: String,
    evidence: [
      {
        type: String, // URLs, text, etc.
        description: String,
      },
    ],
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Indexes
fraudFlagSchema.index({ type: 1, status: 1, createdAt: -1 });
fraudFlagSchema.index({ entityId: 1, entityType: 1 });
fraudFlagSchema.index({ flaggedBy: 1 });
fraudFlagSchema.index({ severity: 1, status: 1 });

const FraudFlag = mongoose.model('FraudFlag', fraudFlagSchema);

export default FraudFlag;

