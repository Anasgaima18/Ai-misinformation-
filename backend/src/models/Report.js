const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
  reportId: {
    type: String,
    unique: true,
    required: true
  },
  reportedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  targetAccount: {
    twitterHandle: {
      type: String,
      required: true
    },
    twitterUserId: String,
    accountDetails: {
      displayName: String,
      bio: String,
      followerCount: Number,
      followingCount: Number,
      accountCreationDate: Date,
      verified: Boolean,
      profileImageUrl: String
    }
  },
  reportDetails: {
    category: {
      type: String,
      required: true,
      enum: ['misinformation', 'fake_news', 'hate_speech', 'manipulation', 'spam', 'impersonation', 'other']
    },
    description: {
      type: String,
      required: true,
      maxlength: 1000
    },
    urgencyLevel: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'medium'
    },
    evidence: [{
      type: {
        type: String,
        enum: ['tweet', 'image', 'video', 'link', 'document']
      },
      url: String,
      description: String,
      timestamp: Date
    }],
    relatedTweets: [{
      tweetId: String,
      content: String,
      timestamp: Date,
      engagementMetrics: {
        retweets: Number,
        likes: Number,
        replies: Number
      }
    }]
  },
  geolocation: {
    state: {
      type: String,
      enum: ['Telangana', 'Andhra Pradesh']
    },
    city: String,
    coordinates: {
      latitude: Number,
      longitude: Number
    }
  },
  status: {
    type: String,
    enum: ['submitted', 'under_review', 'classified', 'verified', 'dismissed', 'escalated'],
    default: 'submitted'
  },
  processingStage: {
    nlpAnalysis: {
      status: {
        type: String,
        enum: ['pending', 'processing', 'completed', 'failed'],
        default: 'pending'
      },
      completedAt: Date
    },
    humanReview: {
      status: {
        type: String,
        enum: ['pending', 'in_progress', 'completed', 'skipped'],
        default: 'pending'
      },
      assignedReviewer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      startedAt: Date,
      completedAt: Date
    }
  },
  priority: {
    type: Number,
    min: 1,
    max: 10,
    default: 5
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Generate unique report ID before saving
reportSchema.pre('save', function(next) {
  if (!this.reportId) {
    this.reportId = 'RPT-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
  }
  this.updatedAt = Date.now();
  next();
});

// Index for efficient querying
reportSchema.index({ 'targetAccount.twitterHandle': 1 });
reportSchema.index({ status: 1 });
reportSchema.index({ reportedBy: 1 });
reportSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Report', reportSchema);