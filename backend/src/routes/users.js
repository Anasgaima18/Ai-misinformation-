const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authenticate, authorize } = require('../middleware/auth');
const { queryValidation, handleValidationErrors } = require('../utils/validators');

// All routes require authentication and admin access
router.use(authenticate);
router.use(authorize('government'));

// Get all users
router.get(
  '/',
  queryValidation.pagination,
  handleValidationErrors,
  userController.getUsers
);

// Get user by ID
router.get('/:id', userController.getUserById);

// Update user
router.put('/:id', userController.updateUser);

// Deactivate user
router.post('/:id/deactivate', userController.deactivateUser);

// Activate user
router.post('/:id/activate', userController.activateUser);

module.exports = router;
