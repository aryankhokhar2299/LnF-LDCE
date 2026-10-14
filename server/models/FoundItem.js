import mongoose from 'mongoose';

const foundItemSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please provide found item title'],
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
    condition: {
      type: String,
      trim: true,
      default: 'Good',
    },
    location: {
      type: String,
      required: [true, 'Please specify campus block or area where item was found'],
      trim: true,
    },
    subLocation: {
      type: String,
      trim: true,
      default: '',
    },
    dateFound: {
      type: Date,
      required: [true, 'Please provide date found'],
      default: Date.now,
    },
    uniqueMarks: {
      type: String,
      trim: true,
      default: '',
    },
    description: {
      type: String,
      required: [true, 'Please provide description'],
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    custodyLocation: {
      type: String,
      required: [true, 'Please provide safe custody location (e.g. Gate 1 Security or HOD Office)'],
      trim: true,
    },
    // NOTE: Primary image stored in MongoDB GridFS, referenced by ObjectId
    imageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'fs.files',
      default: null,
    },
    status: {
      type: String,
      enum: ['active', 'claimed', 'in_custody', 'resolved', 'closed'],
      default: 'active',
      index: true,
    },
    foundBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false,
    },
    tags: [{
      type: String,
      trim: true,
      lowercase: true,
    }],
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

foundItemSchema.virtual('id').get(function () {
  return this._id.toHexString();
});

foundItemSchema.virtual('image').get(function () {
  if (this.imageId) {
    return `/api/images/${this.imageId.toString()}`;
  }
  return null;
});

foundItemSchema.index({ category: 1, location: 1, status: 1 });
foundItemSchema.index({ title: 'text', description: 'text' });

export const FoundItem = mongoose.model('FoundItem', foundItemSchema);
export default FoundItem;
