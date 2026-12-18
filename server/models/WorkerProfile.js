const mongoose = require('mongoose');

const workerProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    bio: {
      type: String,
      maxlength: [1000, 'Bio cannot exceed 1000 characters'],
      default: '',
    },
    headline: {
      type: String,
      trim: true,
      maxlength: [120, 'Headline cannot exceed 120 characters'],
      default: '',
    },
    bannerUrl: { type: String, default: '' },
    hourlyRate: { type: Number, default: 0, min: 0 },
    yearsExperience: { type: Number, default: 0, min: 0, max: 60 },
    languages: [{ type: String, trim: true }],
    resumeUrl: { type: String, default: '' },
    resumeName: { type: String, default: '' },
    websiteUrl: { type: String, default: '' },
    experience: [
      {
        title: { type: String, trim: true, default: '' },
        company: { type: String, trim: true, default: '' },
        period: { type: String, trim: true, default: '' },
        description: { type: String, trim: true, default: '' },
      },
    ],
    education: [
      {
        degree: { type: String, trim: true, default: '' },
        institution: { type: String, trim: true, default: '' },
        year: { type: String, trim: true, default: '' },
      },
    ],
    certifications: [
      {
        name: { type: String, trim: true, default: '' },
        issuer: { type: String, trim: true, default: '' },
        year: { type: String, trim: true, default: '' },
      },
    ],
    availability: {
      type: String,
      enum: ['available', 'busy', 'unavailable'],
      default: 'available',
    },
    preferredWorkType: {
      type: String,
      enum: ['remote', 'onsite', 'hybrid'],
      default: 'remote',
    },
    preferredHours: {
      type: String,
      default: '',
    },
    timezone: {
      type: String,
      default: 'Asia/Kolkata',
    },
    weeklyHoursAvailable: {
      type: Number,
      default: 20,
      min: 0,
      max: 80,
    },
    availableDays: {
      type: [String],
      default: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    },
    portfolioLinks: [{ type: String }],
    githubUrl: { type: String, default: '' },
    linkedinUrl: { type: String, default: '' },

    // Privacy settings
    showEmail: { type: Boolean, default: false },
    showPhone: { type: Boolean, default: false },
    showLocation: { type: Boolean, default: true },

    // Computed reputation metrics (updated after each feedback)
    overallRating: { type: Number, default: 0, min: 0, max: 5 },
    totalJobsCompleted: { type: Number, default: 0 },
    totalJobsAccepted: { type: Number, default: 0 },
    completionRate: { type: Number, default: 0 },
    onTimeRate: { type: Number, default: 0 },
    technicalScore: { type: Number, default: 0, min: 0, max: 5 },
    communicationScore: { type: Number, default: 0, min: 0, max: 5 },
    qualityScore: { type: Number, default: 0, min: 0, max: 5 },
    timelinessScore: { type: Number, default: 0, min: 0, max: 5 },
    reliabilityScore: { type: Number, default: 0, min: 0, max: 100 },
    profileCompleteness: { type: Number, default: 0, min: 0, max: 100 },
    decayedFeedbackScore: { type: Number, default: 50, min: 0, max: 100 },
    decayedFeedbackUpdatedAt: { type: Date, default: null },

    // Financial Wallet & Escrow
    walletBalance: { type: Number, default: 0, min: 0 },
    escrowHeld: { type: Number, default: 0, min: 0 },

    // GitHub Deep-Sync & Verifiable Proof of Work
    githubStats: {
      username: { type: String, default: '' },
      publicRepos: { type: Number, default: 0 },
      totalStars: { type: Number, default: 0 },
      topLanguages: [{ type: String }],
      verificationHash: { type: String, default: '' },
      syncedAt: { type: Date },
      isVerified: { type: Boolean, default: false },
    },

    // Cryptographic Ownership Challenge (Prevents claiming someone else's GitHub)
    githubVerification: {
      challengeCode: { type: String, default: '' },
      targetUsername: { type: String, default: '' },
      expiresAt: { type: Date },
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual for user details
workerProfileSchema.virtual('user', {
  ref: 'User',
  localField: 'userId',
  foreignField: '_id',
  justOne: true,
});

module.exports = mongoose.model('WorkerProfile', workerProfileSchema);
