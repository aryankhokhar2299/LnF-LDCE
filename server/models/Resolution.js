import mongoose from 'mongoose';

/**
 * Resolution & Return Workflow Schema
 * 
 * Enforces the two-party confirmation rule:
 * Both the Lost Item Owner and the Finder MUST explicitly confirm
 * before the item is marked as resolved and reputation points are awarded.
 */
const resolutionSchema = new mongoose.Schema(
  {
    lostItem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LostItem',
      required: [true, 'LostItem reference is required'],
      index: true,
    },
    foundItem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FoundItem',
      required: [true, 'FoundItem reference is required'],
      index: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner user reference is required'],
      index: true,
    },
    finder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Finder user reference is required'],
      index: true,
    },
    handoverLocation: {
      type: String,
      trim: true,
      default: 'Central Security Cabin (Gate No. 1)',
    },
    verificationMethod: {
      type: String,
      trim: true,
      default: 'Physical Inspection of Unique Characteristics',
    },
    ownerConfirmed: {
      type: Boolean,
      default: false,
      index: true,
    },
    ownerConfirmedAt: {
      type: Date,
      default: null,
    },
    finderConfirmed: {
      type: Boolean,
      default: false,
      index: true,
    },
    finderConfirmedAt: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ['pending_confirmation', 'resolved', 'cancelled'],
      default: 'pending_confirmation',
      index: true,
    },
    pointsAwarded: {
      type: Number,
      default: 0,
      min: 0,
    },
    pointsAwardedAt: {
      type: Date,
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Compound index to prevent duplicate return workflows for the same pair
resolutionSchema.index({ lostItem: 1, foundItem: 1 }, { unique: true });
resolutionSchema.index({ owner: 1, status: 1 });
resolutionSchema.index({ finder: 1, status: 1 });

export const Resolution = mongoose.model('Resolution', resolutionSchema);
export default Resolution;
