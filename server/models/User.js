import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide full name'],
      trim: true,
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Please provide email address'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Please provide a secure password'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    role: {
      type: String,
      enum: ['student', 'staff', 'admin', 'security'],
      default: 'student',
    },
    enrollment: {
      type: String,
      trim: true,
      default: null,
    },
    enrollmentNumber: {
      type: String,
      trim: true,
      default: null,
    },
    department: {
      type: String,
      trim: true,
      default: 'General Engineering',
    },
    semester: {
      type: String,
      trim: true,
      default: null,
    },
    points: {
      type: Number,
      default: 0,
      min: 0,
    },
    reputationTier: {
      type: String,
      default: 'Community Member',
    },
    itemsReported: {
      type: Number,
      default: 0,
    },
    itemsFound: {
      type: Number,
      default: 0,
    },
    itemsReturned: {
      type: Number,
      default: 0,
    },
    // NOTE: Images stored as external or local upload URL, NEVER raw image binary data in MongoDB
    avatarUrl: {
      type: String,
      trim: true,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Hash password before saving
userSchema.pre('save', async function () {
  // Sync enrollment fields
  if (this.enrollmentNumber && !this.enrollment) {
    this.enrollment = this.enrollmentNumber;
  } else if (this.enrollment && !this.enrollmentNumber) {
    this.enrollmentNumber = this.enrollment;
  }

  if (!this.isModified('password')) {
    return;
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare password candidate with hashed password
userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!candidatePassword || !this.password) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

// Guarantee password hash and __v are NEVER returned in JSON representations
userSchema.methods.toJSON = function () {
  const userObject = this.toObject();
  delete userObject.password;
  delete userObject.__v;
  return userObject;
};

userSchema.index({ role: 1, points: -1 });

export const User = mongoose.model('User', userSchema);
export default User;
