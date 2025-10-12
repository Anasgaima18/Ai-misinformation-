const mongoose = require('mongoose');

const classificationSchema = new mongoose.Schema({
  classificationId: {
    type: String,
    unique: true,
    required: true
  },
  relatedReport: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Report',
    required: true
  },
  contentAnalyzed: {
    type: {
      type: String,
      enum: ['tweet', 'account', 'profile', 'conversation_thread'],
      required: true
    },
    tweetId: String,
    content: String,
    metadata: {
      language: String,
      length: Number,
      mediaAttached: Boolean,
      hashtagCount: Number,
      mentionCount: Number,
      urlCount: Number
    }
  },
  nlpAnalysis: {
    sentimentScore: {
      type: Number,
      min: -1,
      max: 1
    },
    confidenceLevel: {
      type: Number,
      min: 0,
      max: 1
    },
    toxicityScore: {
      type: Number,
      min: 0,
      max: 1
    },
    misinformationScore: {
      type: Number,
      min: 0,
      max: 1
    },
    emotionalManipulationScore: {
      type: Number,
      min: 0,
      max: 1
    },
    detectedTopics: [{
      topic: String,
      confidence: Number,
      keywords: [String]
    }],
    languagePatterns: {
      hasUrgentLanguage: Boolean,
      hasFearMongering: Boolean,
      hasCallToAction: Boolean,
      hasUnverifiableClaims: Boolean
    },
    sourceCredibility: {
      hasReliableSources: Boolean,
      sourcesProvided: Boolean,
      sourceQualityScore: Number
    }
  },
  automatedClassification: {
    primaryCategory: {
      type: String,
      enum: ['misinformation', 'hate_speech', 'spam', 'legitimate', 'inconclusive'],
      required: true
    },
    subCategories: [{
      type: String,
      enum: ['political_misinformation', 'health_misinformation', 'election_misinformation', 
             'communal_hatred', 'personal_attack', 'harassment', 'fake_account', 'bot_activity',
             'clickbait', 'propaganda', 'conspiracy_theory']
    }],
    riskLevel: {
      type: String,
      enum: ['very_low', 'low', 'medium', 'high', 'critical'],
      required: true
    },
    automatedConfidence: {
      type: Number,
      min: 0,
      max: 1,
      required: true
    }
  },
  humanReview: {
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    reviewDecision: {
      type: String,
      enum: ['confirm_automated', 'override_classification', 'needs_escalation', 'insufficient_evidence']
    },
    finalClassification: {
      category: String,
      riskLevel: String,
      reasoning: String
    },
    reviewNotes: String,
    reviewedAt: Date,
    timeSpentMinutes: Number
  },
  factCheckingResults: {
    externalSources: [{
      source: String,
      url: String,
      verdict: String,
      credibilityScore: Number,
      checkedAt: Date
    }],
    internalVerification: {
      status: {
        type: String,
        enum: ['not_started', 'in_progress', 'completed']
      },
      verifiedFacts: [String],
      contradictedFacts: [String],
      uncertainFacts: [String]
    }
  },
  actionRecommendations: [{
    action: {
      type: String,
      enum: ['flag_content', 'restrict_account', 'provide_context', 'fact_check_label', 
             'reduce_distribution', 'no_action', 'escalate_to_authorities']
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent']
    },
    reasoning: String
  }],
  processingMetadata: {
    processedAt: {
      type: Date,
      default: Date.now
    },
    processingTime: Number, // in milliseconds
    modelVersion: String,
    algorithmUsed: String,
    retryCount: {
      type: Number,
      default: 0
    }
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

// Generate unique classification ID before saving
classificationSchema.pre('save', function(next) {
  if (!this.classificationId) {
    this.classificationId = 'CLS-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
  }
  this.updatedAt = Date.now();
  next();
});

// Indexes for efficient querying
classificationSchema.index({ relatedReport: 1 });
classificationSchema.index({ 'automatedClassification.primaryCategory': 1 });
classificationSchema.index({ 'automatedClassification.riskLevel': 1 });
classificationSchema.index({ 'nlpAnalysis.misinformationScore': -1 });
classificationSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Classification', classificationSchema);