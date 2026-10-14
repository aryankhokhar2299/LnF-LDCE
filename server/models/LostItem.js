import mongoose from 'mongoose';

const lostItemSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please provide item title'],
      trim: true,
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    category: {
      type: String,
      required: [true, 'Please select category'],
      enum: [
        'Electronics',
        'Books',
        'Stationery',
        'Books & Stationery',
        'Laptop',
        'Mobile',
        'Wallet',
        'ID Card',
        'ID Cards & Documents',
        'Keys',
        'Accessories',
        'Bags',
        'Bags & Bottles',
        'Other',
      ],
    },
    brand: {
      type: String,
      trim: true,
      default: '',
    },
    model: {
      type: String,
      trim: true,
      default: '',
    },
    color: {
      type: String,
      trim: true,
      default: '',
    },
    location: {
      type: String,
      required: [true, 'Please specify campus block or department where item was lost'],
      trim: true,
    },
    subLocation: {
      type: String,
      trim: true,
      default: '',
    },
    dateLost: {
      type: Date,
      required: [true, 'Please provide date lost'],
      default: Date.now,
    },
    timeLost: {
      type: String,
      trim: true,
      default: '',
    },
    uniqueMarks: {
      type: String,
      trim: true,
      default: '',
    },
    description: {
      type: String,
      required: [true, 'Please provide detailed description'],
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    // NOTE: Primary image stored in MongoDB GridFS, referenced by ObjectId
    imageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'fs.files',
      default: null,
    },
    status: {
      type: String,
      enum: ['active', 'possible_match', 'resolved', 'closed'],
      default: 'active',
      index: true,
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false, // Optional for guest/demo reporting
    },
    contactPreference: {
      type: String,
      enum: ['portal-chat', 'safe-custody', 'email'],
      default: 'portal-chat',
    },
    additionalInfo: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

lostItemSchema.virtual('id').get(function () {
  return this._id.toHexString();
});

lostItemSchema.virtual('image').get(function () {
  if (this.imageId) {
    return `/api/images/${this.imageId.toString()}`;
  }
  return null;
});

lostItemSchema.index({ category: 1, location: 1, status: 1 });
lostItemSchema.index({ title: 'text', description: 'text' });

export const LostItem = mongoose.model('LostItem', lostItemSchema);
export default LostItem;
