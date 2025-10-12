const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  logId: {
    type: String,
    unique: true,
    required: true
  },
  actionType: {
    type: String,
    required: true,
    enum: [
      'user_registration',
      'user_login',
      'user_logout',
      'report_submission',
      'report_update',
      'classification_created',
      'classification_reviewed',
      'reviewer_assigned',
      'status_change',
      'data_export',
      'system_access',
      'api_call',
      'error_occurred',
      'security_event',
      'content_archived',
      'fact_check_performed'
    ]
  },
  actor: {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    userType: String,
    sessionId: String,
    ipAddress: String,
    userAgent: String,
    isSystemAction: {
      type: Boolean,
      default: false
    }
  },
  target: {
    entityType: {
      type: String,
      enum: ['user', 'report', 'classification', 'tweet', 'account', 'system']
    },
    entityId: String,
    entityReference: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'target.entityType'
    }
  },
  actionDetails: {
    description: {
      type: String,
      required: true
    },
    previousState: mongoose.Schema.Types.Mixed,
    newState: mongoose.Schema.Types.Mixed,
    changedFields: [String],
    metadata: mongoose.Schema.Types.Mixed
  },
  context: {
    requestId: String,
    correlationId: String,
    source: {
      type: String,
      enum: ['web_app', 'mobile_app', 'api', 'background_job', 'admin_panel', 'system'],
      default: 'web_app'
    },
    location: {
      state: String,
      city: String,
      coordinates: {
        latitude: Number,
        longitude: Number
      }
    }
  },
  outcome: {
    status: {
      type: String,
      enum: ['success', 'failure', 'partial_success', 'warning'],
      required: true
    },
    errorCode: String,
    errorMessage: String,
    responseTime: Number // in milliseconds
  },
  complianceInfo: {
    dataRetentionPeriod: Number, // in days
    containsSensitiveData: {
      type: Boolean,
      default: false
    },
    gdprRelevant: {
      type: Boolean,
      default: false
    },
    auditRequirement: {
      type: String,
      enum: ['regulatory', 'internal_policy', 'security', 'transparency']
    }
  },
  visibility: {
    isPublic: {
      type: Boolean,
      default: false
    },
    accessLevel: {
      type: String,
      enum: ['public', 'internal', 'admin_only', 'system_only'],
      default: 'internal'
    },
    redactionLevel: {
      type: String,
      enum: ['none', 'partial', 'full'],
      default: 'none'
    }
  },
  timestamp: {
    type: Date,
    default: Date.now,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Generate unique log ID before saving
auditLogSchema.pre('save', function(next) {
  if (!this.logId) {
    this.logId = 'LOG-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
  }
  next();
});

// Static method to create audit log entries
auditLogSchema.statics.logAction = function(actionType, actor, target, actionDetails, context = {}) {
  const logEntry = new this({
    actionType,
    actor,
    target,
    actionDetails,
    context,
    outcome: { status: 'success' }
  });
  
  return logEntry.save();
};

// Static method to log errors
auditLogSchema.statics.logError = function(actionType, actor, errorDetails, context = {}) {
  const logEntry = new this({
    actionType: actionType || 'error_occurred',
    actor,
    actionDetails: {
      description: 'Error occurred during system operation',
      metadata: errorDetails
    },
    context,
    outcome: {
      status: 'failure',
      errorCode: errorDetails.code,
      errorMessage: errorDetails.message
    }
  });
  
  return logEntry.save();
};

// Indexes for efficient querying and compliance
auditLogSchema.index({ timestamp: -1 });
auditLogSchema.index({ actionType: 1, timestamp: -1 });
auditLogSchema.index({ 'actor.userId': 1, timestamp: -1 });
auditLogSchema.index({ 'target.entityId': 1, timestamp: -1 });
auditLogSchema.index({ 'visibility.accessLevel': 1 });
auditLogSchema.index({ 'complianceInfo.gdprRelevant': 1 });

// TTL index for automatic data retention (logs older than 7 years will be auto-deleted)
auditLogSchema.index({ timestamp: 1 }, { expireAfterSeconds: 7 * 365 * 24 * 60 * 60 });

module.exports = mongoose.model('AuditLog', auditLogSchema);