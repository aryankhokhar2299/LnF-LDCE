import mongoose from 'mongoose';

const possibleMatchSchema = new mongoose.Schema(
  {
    lostItem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LostItem',
      required: [true, 'Possible match requires a lost item reference'],
      index: true,
    },
    foundItem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FoundItem',
      required: [true, 'Possible match requires a found item reference'],
      index: true,
    },
    score: {
      type: Number,
      required: true,
      min: 0,
      max: 1,
    },
    percentage: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    matchedFields: [{
      type: String,
      trim: true,
    }],
    fieldBreakdown: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'rejected', 'dismissed'],
      default: 'pending',
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound unique index ensuring only one match record per pair
possibleMatchSchema.index({ lostItem: 1, foundItem: 1 }, { unique: true });
possibleMatchSchema.index({ score: -1 });

export const PossibleMatch = mongoose.model('PossibleMatch', possibleMatchSchema);
export default PossibleMatch;
