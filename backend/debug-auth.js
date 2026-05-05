const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

async function debugAuth() {
  // Connect to MongoDB Memory Server directly
  const { MongoMemoryServer } = require('mongodb-memory-server');
  const mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  
  await mongoose.connect(uri);
  console.log('Connected to MongoDB');

  // Define a simple user schema
  const userSchema = new mongoose.Schema({
    email: String,
    password: { type: String, select: false }
  });

  // Hash password on save
  userSchema.pre('save', async function(next) {
    if (this.isModified('password')) {
      console.log('Pre-save: Hashing password:', this.password);
      const salt = await bcrypt.genSalt(12);
      this.password = await bcrypt.hash(this.password, salt);
      console.log('Pre-save: Hashed result:', this.password);
    }
    next();
  });

  userSchema.methods.comparePassword = async function(candidatePassword) {
    console.log('Comparing:', candidatePassword, 'with stored:', this.password);
    return bcrypt.compare(candidatePassword, this.password);
  };

  const User = mongoose.model('TestUser', userSchema);

  // Create a test user
  const testPassword = 'Password123!';
  console.log('\n--- Creating user with password:', testPassword);
  
  const user = new User({
    email: 'test@example.com',
    password: testPassword
  });
  await user.save();
  console.log('User saved with hashed password');

  // Fetch the user WITH password
  const fetchedUser = await User.findOne({ email: 'test@example.com' }).select('+password');
  console.log('\n--- Fetched user:');
  console.log('Email:', fetchedUser.email);
  console.log('Password hash:', fetchedUser.password);
  console.log('Password hash length:', fetchedUser.password?.length);

  // Test password comparison
  console.log('\n--- Testing password comparison:');
  const isValid = await fetchedUser.comparePassword(testPassword);
  console.log('Is password valid?', isValid);

  // Also test direct bcrypt
  console.log('\n--- Direct bcrypt test:');
  const directResult = await bcrypt.compare(testPassword, fetchedUser.password);
  console.log('Direct bcrypt result:', directResult);

  // Cleanup
  await mongoose.disconnect();
  await mongoServer.stop();
  console.log('\nDone!');
}

debugAuth().catch(console.error);
