const mongoose = require('mongoose');

const employerProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    companyName: {
      type: String,
      trim: true,
      default: '',
    },
    description: {
      type: String,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
      default: '',
    },
    industry: {
      type: String,
      trim: true,
      default: '',
    },
    website: {
      type: String,
      trim: true,
      default: '',
    },
    companySize: {
      type: String,
      enum: ['1-10', '11-50', '51-200', '201-500', '500+', ''],
      default: '',
    },
    logo: {
      type: String,
      default: '',
    },

    // Computed metrics
    totalJobsPosted: { type: Number, default: 0 },
    totalJobsCompleted: { type: Number, default: 0 },
    overallRating: { type: Number, default: 0, min: 0, max: 5 },
    communicationScore: { type: Number, default: 0, min: 0, max: 5 },
    paymentReliability: { type: Number, default: 0, min: 0, max: 5 },
    professionalism: { type: Number, default: 0, min: 0, max: 5 },

    // Escrow & Wallet (starts at ₹0 in production; seeded demo balance in non-production)
    walletBalance: {
      type: Number,
      default: () => (process.env.NODE_ENV === 'production' ? 0 : 50000),
      min: 0,
    },
    escrowHeld: { type: Number, default: 0, min: 0 },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

employerProfileSchema.virtual('user', {
  ref: 'User',
  localField: 'userId',
  foreignField: '_id',
  justOne: true,
});

module.exports = mongoose.model('EmployerProfile', employerProfileSchema);
