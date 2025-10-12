const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 50
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  userType: {
    type: String,
    required: true,
    enum: ['citizen', 'journalist', 'government', 'reviewer'],
    default: 'citizen'
  },
  profile: {
    firstName: String,
    lastName: String,
    organization: String,
    location: {
      state: {
        type: String,
        enum: ['Telangana', 'Andhra Pradesh']
      },
      city: String
    },
    phoneNumber: String,
    bio: String
  },
  verification: {
    isVerified: {
      type: Boolean,
      default: false
    },
    verificationDocument: String,
    verificationStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending'
    }
  },
  permissions: [{
    type: String,
    enum: ['submit_reports', 'review_content', 'access_analytics', 'admin_access']
  }],
  isActive: {
    type: Boolean,
    default: true
  },
  lastLogin: Date,
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update the updatedAt field before saving
userSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Remove password from JSON output
userSchema.methods.toJSON = function() {
  const userObject = this.toObject();
  delete userObject.password;
  return userObject;
};

module.exports = mongoose.model('User', userSchema);