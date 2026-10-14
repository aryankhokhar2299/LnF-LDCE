import mongoose from 'mongoose';

/**
 * Points Activity Ledger Schema
 * 
 * Provides an immutable ledger recording every karma/reputation point credit,
 * linked to the underlying confirmed return workflow or custodial action.
 */
const pointsActivitySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      index: true,
    },
    points: {
      type: Number,
      required: [true, 'Points value is required'],
    },
    activityType: {
      type: String,
      required: true,
      enum: [
        'verified_return',
        'custody_handover',
        'found_post',
        'community_assist',
        'bonus',
      ],
    },
    resolution: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resolution',
      default: null,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

pointsActivitySchema.index({ user: 1, createdAt: -1 });

export const PointsActivity = mongoose.model('PointsActivity', pointsActivitySchema);
export default PointsActivity;
