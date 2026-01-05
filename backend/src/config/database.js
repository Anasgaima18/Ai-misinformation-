const mongoose = require('mongoose');
const logger = require('../utils/logger');

let useInMemory = false;
let dbInstance = null;
let mongoServer = null;

const connectDatabase = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/ai_misinformation_reviewer';
    const useMemoryDB = process.env.USE_IN_MEMORY_DB === 'true';
    
    let connectionUri = mongoUri;

    // Use MongoDB Memory Server for development
    if (useMemoryDB) {
      logger.warn('⚠️  Using In-Memory MongoDB (Development Mode)');
      logger.info('💡 To use real MongoDB, set USE_IN_MEMORY_DB=false in .env');
      
      const { MongoMemoryServer } = require('mongodb-memory-server');
      mongoServer = await MongoMemoryServer.create();
      connectionUri = mongoServer.getUri();
      useInMemory = true;
      
      logger.info('✅ MongoDB Memory Server started');
    }

    const options = {
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
    };

    await mongoose.connect(connectionUri, options);
    
    logger.info('✅ MongoDB connected successfully');
    dbInstance = mongoose.connection;

    // Seed default users for in-memory mode
    if (useInMemory) {
      await seedDefaultUsers();
    }
    
    mongoose.connection.on('error', (err) => {
      logger.error('MongoDB connection error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB disconnected');
    });

    process.on('SIGINT', async () => {
      await mongoose.connection.close();
      if (mongoServer) {
        await mongoServer.stop();
      }
      logger.info('MongoDB connection closed through app termination');
      process.exit(0);
    });

  } catch (error) {
    logger.error('❌ Error connecting to MongoDB:', error.message);
    logger.error('💡 Make sure MongoDB is running or set USE_IN_MEMORY_DB=true in .env');
    process.exit(1);
  }
};

const seedDefaultUsers = async () => {
  const User = require('../models/User');
  
  try {
    const existingUsers = await User.countDocuments();
    if (existingUsers > 0) {
      logger.info(`Found ${existingUsers} existing users, skipping seed`);
      return;
    }

    // Use simple passwords for development (password hashing happens in pre-save middleware)
    const defaultUsers = [
      {
        username: 'admin',
        email: 'admin@example.com',
        password: 'Password123!', // Will be hashed by model
        userType: 'admin',
        profile: { 
          firstName: 'Admin', 
          lastName: 'User', 
          organization: 'System Administration',
          location: { state: 'Telangana', city: 'Hyderabad' }
        },
        permissions: ['submit_reports', 'review_content', 'access_analytics', 'manage_users', 'manage_reports', 'admin_access'],
        isActive: true,
        emailVerification: { isVerified: true, verifiedAt: new Date() }
      },
      {
        username: 'reviewer',
        email: 'reviewer@example.com',
        password: 'Password123!',
        userType: 'reviewer',
        profile: { 
          firstName: 'Reviewer', 
          lastName: 'User', 
          organization: 'Fact-Checking Org',
          location: { state: 'Telangana', city: 'Hyderabad' }
        },
        permissions: ['submit_reports', 'review_content', 'access_analytics'],
        isActive: true,
        emailVerification: { isVerified: true, verifiedAt: new Date() }
      },
      {
        username: 'journalist',
        email: 'journalist@example.com',
        password: 'Password123!',
        userType: 'journalist',
        profile: { 
          firstName: 'Journalist', 
          lastName: 'User', 
          organization: 'News Media',
          location: { state: 'Andhra Pradesh', city: 'Vijayawada' }
        },
        permissions: ['submit_reports', 'access_analytics'],
        isActive: true,
        emailVerification: { isVerified: true, verifiedAt: new Date() }
      },
      {
        username: 'citizen',
        email: 'citizen@example.com',
        password: 'Password123!',
        userType: 'citizen',
        profile: { 
          firstName: 'Citizen', 
          lastName: 'User', 
          organization: 'Public',
          location: { state: 'Telangana', city: 'Warangal' }
        },
        permissions: ['submit_reports'],
        isActive: true,
        emailVerification: { isVerified: true, verifiedAt: new Date() }
      }
    ];

    // Create users one by one to trigger pre-save hooks
    for (const userData of defaultUsers) {
      const user = new User(userData);
      await user.save();
    }
    
    logger.info(`✅ Seeded ${defaultUsers.length} default users`);
    logger.info('📝 Default credentials:');
    logger.info('   admin@example.com / Password123!');
    logger.info('   reviewer@example.com / Password123!');
    logger.info('   journalist@example.com / Password123!');
    logger.info('   citizen@example.com / Password123!');
  } catch (error) {
    logger.error('Error seeding default users:', error.message);
    logger.debug('Seed error details:', error);
  }
};

const getDB = () => {
  return dbInstance;
};

const isUsingInMemory = () => {
  return useInMemory;
};

module.exports = connectDatabase;
module.exports.getDB = getDB;
module.exports.isUsingInMemory = isUsingInMemory;
