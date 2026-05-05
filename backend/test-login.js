// Quick test script for login
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

async function testLogin() {
  // Connect to MongoDB Memory Server (same as app)
  const { MongoMemoryServer } = require('mongodb-memory-server');
  const mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  
  await mongoose.connect(mongoUri);
  console.log('Connected to MongoDB Memory Server');
  
  // Create a test user
  const User = require('./src/models/User');
  
  const testPassword = 'Password123!';
  
  // Create user
  const user = new User({
    username: 'testuser',
    email: 'test@example.com',
    password: testPassword,
    userType: 'citizen'
  });
  
  await user.save();
  console.log('User created');
  
  // Fetch user with password
  const fetchedUser = await User.findOne({ email: 'test@example.com' }).select('+password');
  
  console.log('Fetched user:', {
    id: fetchedUser._id,
    email: fetchedUser.email,
    hasPassword: !!fetchedUser.password,
    passwordLength: fetchedUser.password?.length
  });
  
  // Test password comparison
  const isValid = await fetchedUser.comparePassword(testPassword);
  console.log('Password comparison result:', isValid);
  
  // Also test direct bcrypt
  const directCompare = await bcrypt.compare(testPassword, fetchedUser.password);
  console.log('Direct bcrypt comparison:', directCompare);
  
  // Cleanup
  await mongoose.disconnect();
  await mongoServer.stop();
  
  console.log('Test completed!');
}

testLogin().catch(console.error);
