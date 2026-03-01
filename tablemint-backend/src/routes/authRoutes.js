const express = require('express');
const router = express.Router();

const authController = require('../controllers/authController');
const { protect, restrictTo } = require('../middleware/auth');
const { validate, schemas } = require('../middleware/validate');

// Public routes
router.post('/register', validate(schemas.registerSchema), authController.register);
router.post('/login', validate(schemas.loginSchema), authController.login);
router.post('/forgot-password', validate(schemas.forgotPasswordSchema), authController.forgotPassword);
router.patch('/reset-password/:token', validate(schemas.resetPasswordSchema), authController.resetPassword);

// Protected routes
router.use(protect);

router.get('/me', authController.getMe);
router.post('/logout', authController.logout);
router.patch('/update-profile', authController.updateProfile);
router.patch('/change-password', validate(schemas.changePasswordSchema), authController.changePassword);

// Admin only
router.post(
  '/admin/create-staff',
  restrictTo('admin'),
  authController.createStaffAccount
);

module.exports = router;
