const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: [true, 'Username is required'],
    unique: true,
    trim: true,
    minlength: [3, 'Username must be at least 3 characters'],
    maxlength: [50, 'Username cannot exceed 50 characters'],
    match: [/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please provide a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters'],
    select: false // Don't include password in queries by default
  },
  userType: {
    type: String,
    required: true,
    enum: {
      values: ['citizen', 'journalist', 'government', 'reviewer', 'admin'],
      message: '{VALUE} is not a valid user type'
    },
    default: 'citizen'
  },
  profile: {
    firstName: {
      type: String,
      trim: true,
      maxlength: 50
    },
    lastName: {
      type: String,
      trim: true,
      maxlength: 50
    },
    displayName: String,
    avatar: String,
    organization: {
      type: String,
      trim: true,
      maxlength: 100
    },
    location: {
      state: {
        type: String,
        enum: ['Telangana', 'Andhra Pradesh', 'Other']
      },
      city: String,
      country: {
        type: String,
        default: 'India'
      }
    },
    phoneNumber: {
      type: String,
      match: [/^\+?[\d\s-]{10,}$/, 'Please provide a valid phone number']
    },
    bio: {
      type: String,
      maxlength: 500
    },
    timezone: {
      type: String,
      default: 'Asia/Kolkata'
    }
  },
  
  // Security & Authentication
  security: {
    mfaEnabled: {
      type: Boolean,
      default: false
    },
    mfaSecret: {
      type: String,
      select: false
    },
    mfaBackupCodes: [{
      code: String,
      used: Boolean,
      usedAt: Date
    }],
    passwordChangedAt: Date,
    passwordHistory: [{
      hash: String,
      changedAt: Date
    }],
    failedLoginAttempts: {
      type: Number,
      default: 0
    },
    lockoutUntil: Date,
    lastPasswordReset: Date
  },
  
  // Email Verification
  emailVerification: {
    isVerified: {
      type: Boolean,
      default: false
    },
    token: String,
    tokenExpires: Date,
    verifiedAt: Date
  },
  
  // Professional Verification (for journalists, government)
  professionalVerification: {
    isVerified: {
      type: Boolean,
      default: false
    },
    document: String,
    documentType: {
      type: String,
      enum: ['press_card', 'government_id', 'organization_letter', 'other']
    },
    status: {
      type: String,
      enum: ['pending', 'under_review', 'approved', 'rejected'],
      default: 'pending'
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    reviewedAt: Date,
    notes: String
  },
  
  // Permissions & Roles
  permissions: [{
    type: String,
    enum: [
      'submit_reports',
      'review_content', 
      'access_analytics',
      'manage_users',
      'manage_reports',
      'manage_classifications',
      'admin_access',
      'api_access'
    ]
  }],
  
  // Account Status
  isActive: {
    type: Boolean,
    default: true
  },
  isDeleted: {
    type: Boolean,
    default: false
  },
  deletedAt: Date,
  deactivationReason: String,
  
  // Activity Tracking
  activity: {
    lastLogin: Date,
    lastActive: Date,
    loginCount: {
      type: Number,
      default: 0
    },
    lastLoginIp: String,
    lastUserAgent: String
  },
  
  // Sessions & Tokens
  refreshTokens: [{
    token: {
      type: String,
      select: false
    },
    device: String,
    browser: String,
    ip: String,
    createdAt: {
      type: Date,
      default: Date.now
    },
    expiresAt: Date,
    lastUsed: Date
  }],
  
  // Notification Preferences
  preferences: {
    emailNotifications: {
      type: Boolean,
      default: true
    },
    pushNotifications: {
      type: Boolean,
      default: true
    },
    reportUpdates: {
      type: Boolean,
      default: true
    },
    weeklyDigest: {
      type: Boolean,
      default: false
    },
    language: {
      type: String,
      default: 'en'
    },
    theme: {
      type: String,
      enum: ['light', 'dark', 'system'],
      default: 'system'
    }
  },
  
  // Metadata
  metadata: {
    source: {
      type: String,
      enum: ['web', 'mobile', 'api', 'import'],
      default: 'web'
    },
    referrer: String,
    campaign: String
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for performance
userSchema.index({ email: 1 });
userSchema.index({ username: 1 });
userSchema.index({ userType: 1 });
userSchema.index({ 'activity.lastLogin': -1 });
userSchema.index({ isActive: 1, isDeleted: 1 });
userSchema.index({ createdAt: -1 });

// Virtual for full name
userSchema.virtual('fullName').get(function() {
  if (this.profile?.firstName && this.profile?.lastName) {
    return `${this.profile.firstName} ${this.profile.lastName}`;
  }
  return this.profile?.displayName || this.username;
});

// Virtual for account age
userSchema.virtual('accountAge').get(function() {
  return Math.floor((Date.now() - this.createdAt) / (1000 * 60 * 60 * 24));
});

// Pre-save middleware
userSchema.pre('save', async function(next) {
  try {
    // Hash password if modified
    if (this.isModified('password')) {
      // Initialize security object if not exists
      if (!this.security) {
        this.security = {};
      }
      if (!this.security.passwordHistory) {
        this.security.passwordHistory = [];
      }
      
      // Store in password history (keep last 5)
      if (this.security.passwordHistory.length >= 5) {
        this.security.passwordHistory.shift();
      }
      
      const salt = await bcrypt.genSalt(12);
      this.password = await bcrypt.hash(this.password, salt);
      this.security.passwordChangedAt = Date.now();
      
      this.security.passwordHistory.push({
        hash: this.password,
        changedAt: Date.now()
      });
    }
    
    next();
  } catch (error) {
    next(error);
  }
});

// Instance Methods

/**
 * Compare password
 */
userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

/**
 * Check if password was changed after token was issued
 */
userSchema.methods.changedPasswordAfter = function(jwtTimestamp) {
  if (this.security.passwordChangedAt) {
    const changedTimestamp = parseInt(this.security.passwordChangedAt.getTime() / 1000, 10);
    return jwtTimestamp < changedTimestamp;
  }
  return false;
};

/**
 * Generate password reset token
 */
userSchema.methods.createPasswordResetToken = function() {
  const resetToken = crypto.randomBytes(32).toString('hex');
  
  this.security.passwordResetToken = crypto
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');
  
  this.security.passwordResetExpires = Date.now() + 10 * 60 * 1000; // 10 minutes
  
  return resetToken;
};

/**
 * Generate email verification token
 */
userSchema.methods.createEmailVerificationToken = function() {
  const verifyToken = crypto.randomBytes(32).toString('hex');
  
  this.emailVerification.token = crypto
    .createHash('sha256')
    .update(verifyToken)
    .digest('hex');
  
  this.emailVerification.tokenExpires = Date.now() + 24 * 60 * 60 * 1000; // 24 hours
  
  return verifyToken;
};

/**
 * Check if account is locked
 */
userSchema.methods.isLocked = function() {
  return this.security?.lockoutUntil && this.security.lockoutUntil > Date.now();
};

/**
 * Increment failed login attempts
 */
userSchema.methods.incLoginAttempts = async function() {
  // Initialize security if not exists
  const failedAttempts = this.security?.failedLoginAttempts || 0;
  const lockoutUntil = this.security?.lockoutUntil;
  
  // Reset if lock has expired
  if (lockoutUntil && lockoutUntil < Date.now()) {
    return this.updateOne({
      $set: { 'security.failedLoginAttempts': 1 },
      $unset: { 'security.lockoutUntil': 1 }
    });
  }
  
  const updates = { $inc: { 'security.failedLoginAttempts': 1 } };
  
  // Lock account after 5 failed attempts
  if (failedAttempts + 1 >= 5) {
    updates.$set = { 'security.lockoutUntil': Date.now() + 30 * 60 * 1000 }; // 30 minutes
  }
  
  return this.updateOne(updates);
};

/**
 * Reset login attempts on successful login
 */
userSchema.methods.resetLoginAttempts = function() {
  return this.updateOne({
    $set: { 'security.failedLoginAttempts': 0 },
    $unset: { 'security.lockoutUntil': 1 }
  });
};

/**
 * Check if user has permission
 */
userSchema.methods.hasPermission = function(permission) {
  return this.permissions.includes(permission) || 
         this.permissions.includes('admin_access');
};

/**
 * Check if user has any of the permissions
 */
userSchema.methods.hasAnyPermission = function(permissions) {
  return permissions.some(p => this.hasPermission(p));
};

/**
 * Record login activity
 */
userSchema.methods.recordLogin = async function(ip, userAgent) {
  return this.updateOne({
    $set: {
      'activity.lastLogin': Date.now(),
      'activity.lastActive': Date.now(),
      'activity.lastLoginIp': ip,
      'activity.lastUserAgent': userAgent
    },
    $inc: { 'activity.loginCount': 1 }
  });
};

/**
 * Soft delete user
 */
userSchema.methods.softDelete = async function(reason) {
  return this.updateOne({
    $set: {
      isDeleted: true,
      deletedAt: Date.now(),
      deactivationReason: reason,
      isActive: false
    }
  });
};

// Remove sensitive fields from JSON output
userSchema.methods.toJSON = function() {
  const userObject = this.toObject();
  delete userObject.password;
  delete userObject.security?.mfaSecret;
  delete userObject.security?.mfaBackupCodes;
  delete userObject.security?.passwordHistory;
  delete userObject.refreshTokens;
  delete userObject.emailVerification?.token;
  delete userObject.__v;
  return userObject;
};

// Static Methods

/**
 * Find user by credentials
 */
userSchema.statics.findByCredentials = async function(email, password) {
  const user = await this.findOne({ email, isActive: true, isDeleted: false })
    .select('+password');
  
  if (!user) {
    return null;
  }
  
  if (user.isLocked()) {
    throw new Error('Account is temporarily locked. Please try again later.');
  }
  
  const isMatch = await user.comparePassword(password);
  
  if (!isMatch) {
    await user.incLoginAttempts();
    return null;
  }
  
  await user.resetLoginAttempts();
  return user;
};

/**
 * Find active users
 */
userSchema.statics.findActive = function(query = {}) {
  return this.find({ ...query, isActive: true, isDeleted: false });
};

const User = mongoose.model('User', userSchema);

module.exports = User;