import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      unique: true,
      match: /^\+[1-9]\d{1,14}$/, // E.164 format
      index: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      sparse: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    roles: {
      type: [String],
      enum: ['farmer', 'distributor', 'retailer', 'consumer', 'admin'],
      default: [],
      required: true,
    },
    profile: {
      fpoId: String,
      village: String,
      language: {
        type: String,
        default: 'en',
      },
      voiceEnabled: {
        type: Boolean,
        default: false,
      },
    },
    auth0: {
      sub: {
        type: String,
        sparse: true,
        index: true,
      },
      email: String,
      email_verified: Boolean,
    },
    kyc: {
      status: {
        type: String,
        enum: ['pending', 'verified', 'rejected'],
        default: 'pending',
      },
      docs: [String], // S3 URLs
      verifiedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      verifiedAt: Date,
    },
    wallet: {
      address: {
        type: String,
        sparse: true,
        index: true,
        match: [/^0x[a-fA-F0-9]{40}$/, 'Invalid Ethereum address format'],
      },
      balance: {
        type: Number,
        default: 0,
        min: 0,
      },
      ledger: [
        {
          type: {
            type: String,
            enum: ['credit', 'debit', 'payout'],
          },
          amount: Number,
          txId: String,
          description: String,
          createdAt: {
            type: Date,
            default: Date.now,
          },
        },
      ],
    },
    blacklisted: {
      type: Boolean,
      default: false,
    },
    blacklistedAt: Date,
    blacklistedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    blacklistReason: String,
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        delete ret.passwordHash;
        return ret;
      },
    },
  }
);

// Indexes
userSchema.index({ phone: 1 }, { unique: true });
userSchema.index({ roles: 1 });
userSchema.index({ 'kyc.status': 1 });
userSchema.index({ blacklisted: 1 });

// Methods
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

userSchema.statics.hashPassword = async function (password) {
  const saltRounds = 12;
  return bcrypt.hash(password, saltRounds);
};

const User = mongoose.model('User', userSchema);

export default User;

