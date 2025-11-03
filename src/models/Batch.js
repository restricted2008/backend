import mongoose from 'mongoose';

const batchSchema = new mongoose.Schema(
  {
    batchId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    produceType: {
      type: String,
      required: true,
      enum: ['wheat', 'rice', 'tomato', 'potato', 'onion', 'pulses', 'other'],
    },
    variety: String,
    grade: String,
    quantity: {
      type: Number,
      required: true,
      min: 0,
    },
    unit: {
      type: String,
      enum: ['kg', 'tons', 'quintals'],
      default: 'kg',
    },
    harvestDate: {
      type: Date,
      required: true,
    },
    packaging: {
      boxId: String,
      palletId: String,
    },
    location: {
      lat: {
        type: Number,
        required: true,
      },
      lng: {
        type: Number,
        required: true,
      },
      address: String,
    },
    qrCode: {
      url: String,
      signedPayload: {
        type: mongoose.Schema.Types.Mixed,
        default: null,
      },
      signedAt: Date,
      signatureVersion: String,
      payloadHash: String,
    },
    qrSigningRequestId: {
      type: String,
      index: true,
    },
    status: {
      type: String,
      enum: [
        'registered',
        'in_transit',
        'stored',
        'inspected',
        'sold',
        'spoiled',
      ],
      default: 'registered',
      index: true,
    },
    history: [
      {
        by: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
        role: String,
        status: String,
        notes: String,
        timestamp: {
          type: Date,
          default: Date.now,
        },
        location: {
          lat: Number,
          lng: Number,
          address: String,
        },
        txHash: String,
      },
    ],
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    expiryDate: Date,
    storageTempRange: {
      min: Number,
      max: Number,
    },
    images: [String], // S3 URLs
    blockchainAnchored: {
      onChainId: String,
      txHash: String,
      network: String,
      anchoredAt: Date,
    },
    scanCount: {
      type: Number,
      default: 0,
    },
    version: {
      type: Number,
      default: 1,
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
batchSchema.index({ batchId: 1 }, { unique: true });
batchSchema.index({ owner: 1, status: 1 });
batchSchema.index({ status: 1, harvestDate: -1 });
batchSchema.index({ qrSigningRequestId: 1 });
batchSchema.index({ 'blockchainAnchored.txHash': 1 });

// TTL index for expired batches (optional - for archiving)
if (process.env.ENABLE_BATCH_TTL === 'true') {
  batchSchema.index({ expiryDate: 1 }, { expireAfterSeconds: 0 });
}

const Batch = mongoose.model('Batch', batchSchema);

export default Batch;

