const User = require('../models/User');
const { asyncHandler } = require('../middleware/errorHandler');
const { formatResponse, getPaginationMeta } = require('../utils/helpers');

/**
 * Get all users (admin only)
 */
const getUsers = asyncHandler(async (req, res) => {
  const { userType, isActive, page, limit } = req.query;

  const query = {};
  if (userType) query.userType = userType;
  if (isActive !== undefined) query.isActive = isActive === 'true';

  const skip = (parseInt(page) || 0) * (parseInt(limit) || 10);

  const [users, totalCount] = await Promise.all([
    User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit) || 10),
    User.countDocuments(query),
  ]);

  const pagination = getPaginationMeta(totalCount, parseInt(page) || 1, parseInt(limit) || 10);

  res.json(
    formatResponse(true, users, 'Users retrieved successfully', pagination)
  );
});

/**
 * Get user by ID
 */
const getUserById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const user = await User.findById(id).select('-password');

  if (!user) {
    return res.status(404).json(
      formatResponse(false, null, 'User not found')
    );
  }

  res.json(
    formatResponse(true, user, 'User retrieved successfully')
  );
});

/**
 * Update user (admin only)
 */
const updateUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const updates = req.body;

  const user = await User.findById(id);

  if (!user) {
    return res.status(404).json(
      formatResponse(false, null, 'User not found')
    );
  }

  // Update allowed fields
  if (updates.userType) user.userType = updates.userType;
  if (updates.permissions) user.permissions = updates.permissions;
  if (updates.isActive !== undefined) user.isActive = updates.isActive;
  if (updates.verification) {
    user.verification = { ...user.verification, ...updates.verification };
  }

  await user.save();

  res.json(
    formatResponse(true, user.toJSON(), 'User updated successfully')
  );
});

/**
 * Deactivate user (admin only)
 */
const deactivateUser = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const user = await User.findById(id);

  if (!user) {
    return res.status(404).json(
      formatResponse(false, null, 'User not found')
    );
  }

  user.isActive = false;
  await user.save();

  res.json(
    formatResponse(true, user.toJSON(), 'User deactivated successfully')
  );
});

/**
 * Activate user (admin only)
 */
const activateUser = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const user = await User.findById(id);

  if (!user) {
    return res.status(404).json(
      formatResponse(false, null, 'User not found')
    );
  }

  user.isActive = true;
  await user.save();

  res.json(
    formatResponse(true, user.toJSON(), 'User activated successfully')
  );
});

module.exports = {
  getUsers,
  getUserById,
  updateUser,
  deactivateUser,
  activateUser,
};
