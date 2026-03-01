const crypto = require('crypto');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');
const { sendEmail, emailTemplates } = require('../utils/email');

// ── Helper: send JWT response ─────────────────────────────────────────────────
const sendTokenResponse = (user, statusCode, res) => {
  const token = user.generateJWT();

  const cookieOptions = {
    expires: new Date(Date.now() + parseInt(process.env.JWT_COOKIE_EXPIRE || 7) * 24 * 60 * 60 * 1000),
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
  };

  res.cookie('jwt', token, cookieOptions);

  res.status(statusCode).json({
    status: 'success',
    token,
    data: { user: user.toPublicJSON() },
  });
};

// ── @POST /api/auth/register ──────────────────────────────────────────────────
exports.register = catchAsync(async (req, res, next) => {
  const { name, email, phone, password, role } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return next(new AppError('An account with this email already exists.', 400));
  }

  // Public registration: customer or owner only. Admin/captain via admin panel.
  const allowedRoles = ['customer', 'owner'];
  const userRole = allowedRoles.includes(role) ? role : 'customer';

  const user = await User.create({
    name,
    email,
    phone,
    password,
    role: userRole,
  });

  sendTokenResponse(user, 201, res);
});

// ── @POST /api/auth/login ─────────────────────────────────────────────────────
exports.login = catchAsync(async (req, res, next) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    return next(new AppError('Invalid email or password.', 401));
  }

  if (!user.isActive) {
    return next(new AppError('Your account has been deactivated. Please contact support.', 401));
  }

  user.lastLogin = new Date();
  await user.save({ validateBeforeSave: false });

  sendTokenResponse(user, 200, res);
});

// ── @POST /api/auth/logout ────────────────────────────────────────────────────
exports.logout = catchAsync(async (req, res, next) => {
  res.cookie('jwt', 'loggedout', {
    expires: new Date(Date.now() + 5 * 1000),
    httpOnly: true,
  });

  res.status(200).json({ status: 'success', message: 'Logged out successfully.' });
});

// ── @GET /api/auth/me ─────────────────────────────────────────────────────────
exports.getMe = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.user.id)
      .populate('assignedRestaurant', 'name slug')
      .populate('restaurants', 'name address verificationStatus isActive avgRating coverImage');

  res.status(200).json({
    status: 'success',
    data: { user: user.toPublicJSON() },
  });
});

// ── @PATCH /api/auth/update-profile ──────────────────────────────────────────
exports.updateProfile = catchAsync(async (req, res, next) => {
  const { name, phone } = req.body;

  // Prevent password update through this route
  if (req.body.password || req.body.role) {
    return next(new AppError('This route is not for password or role updates.', 400));
  }

  const user = await User.findByIdAndUpdate(
      req.user.id,
      { name, phone },
      { new: true, runValidators: true }
  );

  res.status(200).json({
    status: 'success',
    data: { user: user.toPublicJSON() },
  });
});

// ── @PATCH /api/auth/change-password ─────────────────────────────────────────
exports.changePassword = catchAsync(async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user.id).select('+password');

  if (!(await user.comparePassword(currentPassword))) {
    return next(new AppError('Current password is incorrect.', 401));
  }

  user.password = newPassword;
  user.tokenVersion += 1; // Invalidate all existing sessions
  await user.save();

  sendTokenResponse(user, 200, res);
});

// ── @POST /api/auth/forgot-password ──────────────────────────────────────────
exports.forgotPassword = catchAsync(async (req, res, next) => {
  const { email } = req.body;

  const user = await User.findOne({ email });

  // Always return 200 to prevent email enumeration
  if (!user) {
    return res.status(200).json({
      status: 'success',
      message: 'If that email exists in our system, a password reset link has been sent.',
    });
  }

  const resetToken = user.generatePasswordResetToken();
  await user.save({ validateBeforeSave: false });

  const resetURL = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;

  try {
    const template = emailTemplates.passwordReset(resetURL, user);
    await sendEmail({ to: user.email, ...template });

    res.status(200).json({
      status: 'success',
      message: 'If that email exists in our system, a password reset link has been sent.',
    });
  } catch (err) {
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save({ validateBeforeSave: false });

    return next(new AppError('There was an error sending the email. Please try again later.', 500));
  }
});

// ── @PATCH /api/auth/reset-password/:token ────────────────────────────────────
exports.resetPassword = catchAsync(async (req, res, next) => {
  const hashedToken = crypto
      .createHash('sha256')
      .update(req.params.token)
      .digest('hex');

  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: Date.now() },
  });

  if (!user) {
    return next(new AppError('Password reset link is invalid or has expired.', 400));
  }

  user.password = req.body.password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  user.tokenVersion += 1;
  await user.save();

  sendTokenResponse(user, 200, res);
});

// ── @POST /api/auth/admin/create-staff ────────────────────────────────────────
// Admin only: create captain or admin accounts
exports.createStaffAccount = catchAsync(async (req, res, next) => {
  const { name, email, phone, password, role, assignedRestaurant } = req.body;

  if (!['captain', 'admin'].includes(role)) {
    return next(new AppError('Staff role must be captain or admin.', 400));
  }

  if (role === 'captain' && !assignedRestaurant) {
    return next(new AppError('Captain must be assigned to a restaurant.', 400));
  }

  const user = await User.create({
    name,
    email,
    phone,
    password,
    role,
    assignedRestaurant: role === 'captain' ? assignedRestaurant : null,
  });

  res.status(201).json({
    status: 'success',
    data: { user: user.toPublicJSON() },
  });
});