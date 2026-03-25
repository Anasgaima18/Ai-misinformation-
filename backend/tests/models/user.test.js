const mongoose = require('mongoose');
const User = require('../../src/models/User');

describe('User Model Test', () => {
  beforeAll(async () => {
    await mongoose.connect('mongodb://localhost:27017/ai_reviewer_test', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  afterEach(async () => {
    await User.deleteMany({});
  });

  it('should create a new user successfully', async () => {
    const userData = {
      username: 'testuser',
      email: 'test@example.com',
      password: 'password123',
      userType: 'citizen',
      permissions: ['submit_reports'],
    };

    const user = new User(userData);
    const savedUser = await user.save();

    expect(savedUser._id).toBeDefined();
    expect(savedUser.username).toBe(userData.username);
    expect(savedUser.email).toBe(userData.email);
    expect(savedUser.userType).toBe(userData.userType);
    expect(savedUser.isActive).toBe(true);
  });

  it('should fail to create user without required fields', async () => {
    const user = new User({
      username: 'testuser',
    });

    let error;
    try {
      await user.save();
    } catch (err) {
      error = err;
    }

    expect(error).toBeDefined();
    expect(error.errors.email).toBeDefined();
    expect(error.errors.password).toBeDefined();
  });

  it('should not expose password in JSON', async () => {
    const user = new User({
      username: 'testuser',
      email: 'test@example.com',
      password: 'password123',
      userType: 'citizen',
    });

    await user.save();
    const userJSON = user.toJSON();

    expect(userJSON.password).toBeUndefined();
  });

  it('should validate email format', async () => {
    const user = new User({
      username: 'testuser',
      email: 'invalid-email',
      password: 'password123',
      userType: 'citizen',
    });

    let error;
    try {
      await user.save();
    } catch (err) {
      error = err;
    }

    expect(error).toBeDefined();
  });
});
