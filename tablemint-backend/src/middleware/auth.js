const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');

/**
 * Protect routes – verifies JWT and attaches user to req.user
 */
const protect = catchAsync(async (req, res, next) => {
  let token;

  // 1. Get token from header or cookie
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies && req.cookies.jwt) {
    token = req.cookies.jwt;
  }

  if (!token) {
    return next(new AppError('You are not logged in. Please sign in to access this resource.', 401));
  }

  // 2. Verify token
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new AppError('Your session has expired. Please log in again.', 401));
    }
    return next(new AppError('Invalid token. Please log in again.', 401));
  }

  // 3. Check if user still exists
  const user = await User.findById(decoded.id).select('+tokenVersion');
  if (!user) {
    return next(new AppError('The account associated with this token no longer exists.', 401));
  }

  // 4. Check if account is active
  if (!user.isActive) {
    return next(new AppError('Your account has been deactivated. Please contact support.', 401));
  }

  // 5. Check token version (invalidated on password change / logout-all)
  if (decoded.version !== user.tokenVersion) {
    return next(new AppError('Your session has been invalidated. Please log in again.', 401));
  }

  req.user = user;
  next();
});

/**
 * Restrict access to specified roles
 * Usage: restrictTo('admin', 'captain')
 */
const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(
        new AppError(`Access denied. This resource requires one of these roles: ${roles.join(', ')}.`, 403)
      );
    }
    next();
  };
};

/**
 * Optional auth – attach user if token present, but don't block if not
 */
const optionalAuth = catchAsync(async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) return next();

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (user && user.isActive) {
      req.user = user;
    }
  } catch {
    // Invalid token – silently continue as unauthenticated
  }

  next();
});

/**
 * Ensure captain belongs to the restaurant in question
 * Must be used after protect + restrictTo('captain', 'admin')
 */
const captainBelongsToRestaurant = catchAsync(async (req, res, next) => {
  if (req.user.role === 'admin') return next(); // Admins bypass

  const restaurantId = req.params.restaurantId || req.body.restaurantId;
  if (!restaurantId) {
    return next(new AppError('Restaurant ID is required.', 400));
  }

  if (
    !req.user.assignedRestaurant ||
    req.user.assignedRestaurant.toString() !== restaurantId
  ) {
    return next(new AppError('You are not authorized to manage this restaurant.', 403));
  }

  next();
});

module.exports = { protect, restrictTo, optionalAuth, captainBelongsToRestaurant };
