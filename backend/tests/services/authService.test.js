const authService = require('../../src/services/authService');
const User = require('../../src/models/User');
const bcrypt = require('bcryptjs');

jest.mock('../../src/models/User');
jest.mock('../../src/models/AuditLog');
jest.mock('bcryptjs');

describe('AuthService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('registerUser', () => {
    it('should register a new user successfully', async () => {
      const userData = {
        username: 'testuser',
        email: 'test@example.com',
        password: 'password123',
        userType: 'citizen',
      };

      User.findOne = jest.fn().mockResolvedValue(null);
      bcrypt.hash = jest.fn().mockResolvedValue('hashedpassword');
      
      const mockSave = jest.fn().mockResolvedValue({
        _id: '123',
        ...userData,
        password: 'hashedpassword',
        toJSON: () => ({ _id: '123', ...userData }),
      });

      User.mockImplementation(() => ({
        save: mockSave,
      }));

      const result = await authService.registerUser(userData);

      expect(result.user).toBeDefined();
      expect(result.token).toBeDefined();
      expect(bcrypt.hash).toHaveBeenCalledWith('password123', 12);
    });

    it('should throw error if user already exists', async () => {
      User.findOne = jest.fn().mockResolvedValue({ email: 'test@example.com' });

      await expect(
        authService.registerUser({
          username: 'testuser',
          email: 'test@example.com',
          password: 'password123',
          userType: 'citizen',
        })
      ).rejects.toThrow('User with this email or username already exists');
    });
  });

  describe('loginUser', () => {
    it('should login user with valid credentials', async () => {
      const mockUser = {
        _id: '123',
        email: 'test@example.com',
        password: 'hashedpassword',
        isActive: true,
        lastLogin: new Date(),
        save: jest.fn().mockResolvedValue(true),
        toJSON: () => ({ _id: '123', email: 'test@example.com' }),
      };

      User.findOne = jest.fn().mockResolvedValue(mockUser);
      bcrypt.compare = jest.fn().mockResolvedValue(true);

      const result = await authService.loginUser('test@example.com', 'password123');

      expect(result.user).toBeDefined();
      expect(result.token).toBeDefined();
      expect(result.refreshToken).toBeDefined();
    });

    it('should throw error for invalid credentials', async () => {
      User.findOne = jest.fn().mockResolvedValue(null);

      await expect(
        authService.loginUser('test@example.com', 'wrongpassword')
      ).rejects.toThrow('Invalid email or password');
    });

    it('should throw error for inactive account', async () => {
      const mockUser = {
        email: 'test@example.com',
        password: 'hashedpassword',
        isActive: false,
      };

      User.findOne = jest.fn().mockResolvedValue(mockUser);

      await expect(
        authService.loginUser('test@example.com', 'password123')
      ).rejects.toThrow('Account is deactivated');
    });
  });
});
