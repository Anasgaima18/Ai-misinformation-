require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../src/models/User');
const Report = require('../src/models/Report');
const Classification = require('../src/models/Classification');
const AuditLog = require('../src/models/AuditLog');
const logger = require('../src/utils/logger');

const seedDatabase = async () => {
  try {
    // Connect to database
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/ai_misinformation_reviewer');
    console.log('Connected to MongoDB');

    // Clear existing data
    await Promise.all([
      User.deleteMany({}),
      Report.deleteMany({}),
      Classification.deleteMany({}),
      AuditLog.deleteMany({}),
    ]);
    console.log('Cleared existing data');

    // Hash password for all users
    const password = await bcrypt.hash('password123', 12);

    // Create sample users
    const users = await User.insertMany([
      {
        username: 'admin_user',
        email: 'admin@example.com',
        password,
        userType: 'government',
        profile: {
          firstName: 'Admin',
          lastName: 'User',
          organization: 'Government of Telangana',
          location: { state: 'Telangana', city: 'Hyderabad' },
        },
        permissions: ['submit_reports', 'review_content', 'access_analytics', 'admin_access'],
        verification: { isVerified: true, verificationStatus: 'approved' },
      },
      {
        username: 'reviewer_john',
        email: 'reviewer@example.com',
        password,
        userType: 'reviewer',
        profile: {
          firstName: 'John',
          lastName: 'Doe',
          organization: 'Independent Fact Checkers',
          location: { state: 'Andhra Pradesh', city: 'Vijayawada' },
        },
        permissions: ['submit_reports', 'review_content', 'access_analytics'],
        verification: { isVerified: true, verificationStatus: 'approved' },
      },
      {
        username: 'journalist_mary',
        email: 'journalist@example.com',
        password,
        userType: 'journalist',
        profile: {
          firstName: 'Mary',
          lastName: 'Smith',
          organization: 'The Times of Telangana',
          location: { state: 'Telangana', city: 'Hyderabad' },
        },
        permissions: ['submit_reports', 'access_analytics'],
        verification: { isVerified: true, verificationStatus: 'approved' },
      },
      {
        username: 'citizen_raj',
        email: 'citizen@example.com',
        password,
        userType: 'citizen',
        profile: {
          firstName: 'Raj',
          lastName: 'Kumar',
          location: { state: 'Andhra Pradesh', city: 'Visakhapatnam' },
        },
        permissions: ['submit_reports'],
        verification: { isVerified: false, verificationStatus: 'pending' },
      },
    ]);

    console.log(`Created ${users.length} sample users`);

    // Create sample reports
    const sampleReports = [
      {
        reportedBy: users[3]._id, // citizen_raj
        targetAccount: {
          twitterHandle: '@fake_news_handle',
          accountDetails: {
            displayName: 'Fake News Account',
            bio: 'Spreading misinformation',
            followerCount: 5000,
            followingCount: 100,
            verified: false,
          },
        },
        reportDetails: {
          category: 'misinformation',
          description: 'This account is spreading false information about election results.',
          urgencyLevel: 'high',
          evidence: [{
            type: 'tweet',
            url: 'https://twitter.com/fake_news_handle/status/123456',
            description: 'False claim about election',
            timestamp: new Date(),
          }],
        },
        geolocation: {
          state: 'Andhra Pradesh',
          city: 'Visakhapatnam',
        },
        status: 'submitted',
        priority: 8,
      },
      {
        reportedBy: users[2]._id, // journalist_mary
        targetAccount: {
          twitterHandle: '@hate_speech_account',
          accountDetails: {
            displayName: 'Hate Speech Account',
            bio: 'Spreading hatred',
            followerCount: 1200,
            followingCount: 50,
            verified: false,
          },
        },
        reportDetails: {
          category: 'hate_speech',
          description: 'Account posting communal hatred and divisive content.',
          urgencyLevel: 'critical',
        },
        geolocation: {
          state: 'Telangana',
          city: 'Hyderabad',
        },
        status: 'under_review',
        priority: 10,
      },
    ];

    const reports = await Report.insertMany(sampleReports);
    console.log(`Created ${reports.length} sample reports`);

    // Create sample classifications
    const sampleClassifications = reports.map(report => ({
      relatedReport: report._id,
      contentAnalyzed: {
        type: 'tweet',
        tweetId: `tweet_${Date.now()}`,
        content: 'Sample tweet content for analysis',
        metadata: {
          language: 'en',
          length: 100,
          mediaAttached: false,
          hashtagCount: 2,
          mentionCount: 1,
          urlCount: 0,
        },
      },
      nlpAnalysis: {
        sentimentScore: Math.random() * 2 - 1,
        confidenceLevel: 0.7 + Math.random() * 0.3,
        toxicityScore: Math.random() * 0.5,
        misinformationScore: 0.5 + Math.random() * 0.5,
        emotionalManipulationScore: Math.random() * 0.4,
        detectedTopics: [{
          topic: 'politics',
          confidence: 0.8,
          keywords: ['election', 'voting', 'government'],
        }],
        languagePatterns: {
          hasUrgentLanguage: true,
          hasFearMongering: false,
          hasCallToAction: true,
          hasUnverifiableClaims: true,
        },
        sourceCredibility: {
          hasReliableSources: false,
          sourcesProvided: false,
          sourceQualityScore: 0.3,
        },
      },
      automatedClassification: {
        primaryCategory: report.reportDetails.category === 'misinformation' ? 'misinformation' : 'hate_speech',
        subCategories: ['political_misinformation'],
        riskLevel: report.reportDetails.urgencyLevel === 'critical' ? 'critical' : 'high',
        automatedConfidence: 0.75,
      },
      processingMetadata: {
        processedAt: new Date(),
        processingTime: 1500,
        modelVersion: '2.0-hybrid',
        algorithmUsed: 'IndicBERT+RoBERTa',
      },
    }));

    const classifications = await Classification.insertMany(sampleClassifications);
    console.log(`Created ${classifications.length} sample classifications`);

    // Create sample audit logs
    const sampleAuditLogs = [
      {
        actionType: 'user_registration',
        actor: {
          userId: users[0]._id,
          userType: 'government',
          ipAddress: '127.0.0.1',
          isSystemAction: false,
        },
        target: {
          entityType: 'user',
          entityId: users[0]._id.toString(),
        },
        actionDetails: {
          description: 'New admin user registered',
        },
        outcome: { status: 'success' },
      },
      {
        actionType: 'report_submission',
        actor: {
          userId: users[3]._id,
          userType: 'citizen',
          ipAddress: '127.0.0.1',
          isSystemAction: false,
        },
        target: {
          entityType: 'report',
          entityId: reports[0]._id.toString(),
        },
        actionDetails: {
          description: 'New report submitted',
          metadata: { category: 'misinformation' },
        },
        outcome: { status: 'success' },
      },
    ];

    const auditLogs = await AuditLog.insertMany(sampleAuditLogs);
    console.log(`Created ${auditLogs.length} sample audit logs`);

    console.log('\n✅ Database seeded successfully!');
    console.log('\nSample login credentials:');
    console.log('Admin: admin@example.com / password123');
    console.log('Reviewer: reviewer@example.com / password123');
    console.log('Journalist: journalist@example.com / password123');
    console.log('Citizen: citizen@example.com / password123');

    process.exit(0);
  } catch (error) {
    console.error('Seeding error:', error);
    process.exit(1);
  }
};

seedDatabase();
