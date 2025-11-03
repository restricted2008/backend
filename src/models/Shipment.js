import mongoose from 'mongoose';

const shipmentSchema = new mongoose.Schema(
  {
    shipmentId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    from: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    to: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    batchIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Batch',
      },
    ],
    status: {
      type: String,
      enum: ['pending', 'in_transit', 'delivered', 'cancelled'],
      default: 'pending',
      index: true,
    },
    expectedDelivery: Date,
    actualDelivery: Date,
    proofDocs: [String], // S3 URLs
    trackingNumber: String,
    notes: String,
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

shipmentSchema.index({ shipmentId: 1 }, { unique: true });
shipmentSchema.index({ from: 1, status: 1 });
shipmentSchema.index({ to: 1, status: 1 });

const Shipment = mongoose.model('Shipment', shipmentSchema);

export default Shipment;

