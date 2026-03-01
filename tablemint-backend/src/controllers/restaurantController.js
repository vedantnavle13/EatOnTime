const Restaurant = require('../models/Restaurant');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');

// ── Helper: API features (filter, sort, paginate) ─────────────────────────────
const buildQuery = (queryStr) => {
  const excludedFields = ['page', 'sort', 'limit', 'fields', 'search', 'lat', 'lng', 'radius'];
  const queryObj = { ...queryStr };
  excludedFields.forEach((f) => delete queryObj[f]);

  // Support gte, gt, lte, lt operators
  let queryString = JSON.stringify(queryObj);
  queryString = queryString.replace(/\b(gte|gt|lte|lt)\b/g, (match) => `$${match}`);

  return JSON.parse(queryString);
};

// ── @GET /api/restaurants ─────────────────────────────────────────────────────
exports.getAllRestaurants = catchAsync(async (req, res, next) => {
  const {
    page = 1,
    limit = 12,
    sort,
    search,
    cuisine,
    priceRange,
    features,
    lat,
    lng,
    radius = 10, // km
    instantBook,
    minRating,
  } = req.query;

  let query = { isActive: true };

  // ── Full-text search ──────────────────────────────────────────────────────
  if (search) {
    query.$text = { $search: search };
  }

  // ── Filters ───────────────────────────────────────────────────────────────
  if (cuisine) query.cuisine = { $in: cuisine.split(',').map((c) => new RegExp(c, 'i')) };
  if (priceRange) query.priceRange = { $in: priceRange.split(',') };
  if (features) query.features = { $all: features.split(',') };
  if (instantBook === 'true') query.instantBookingEnabled = true;
  if (minRating) query.avgRating = { $gte: parseFloat(minRating) };

  // ── Geospatial query (nearby) ─────────────────────────────────────────────
  if (lat && lng) {
    query.location = {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [parseFloat(lng), parseFloat(lat)],
        },
        $maxDistance: parseFloat(radius) * 1000, // convert km to meters
      },
    };
  }

  // ── Sorting ───────────────────────────────────────────────────────────────
  let sortBy = '-isFeatured -avgRating';
  if (sort) {
    const sortMap = {
      rating: '-avgRating',
      newest: '-createdAt',
      priceAsc: 'reservationFee',
      priceDesc: '-reservationFee',
    };
    sortBy = sortMap[sort] || sort.replace(',', ' ');
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);

  const [restaurants, total] = await Promise.all([
    Restaurant.find(query)
        .select('-menu -operatingHours -__v')
        .sort(sortBy)
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
    Restaurant.countDocuments(query),
  ]);

  res.status(200).json({
    status: 'success',
    results: restaurants.length,
    total,
    totalPages: Math.ceil(total / parseInt(limit)),
    currentPage: parseInt(page),
    data: { restaurants },
  });
});

// ── @GET /api/restaurants/:id ─────────────────────────────────────────────────
exports.getRestaurant = catchAsync(async (req, res, next) => {
  const restaurant = await Restaurant.findOne({
    $or: [
      { _id: req.params.id.match(/^[a-f\d]{24}$/i) ? req.params.id : null },
      { slug: req.params.id },
    ],
    isActive: true,
  })
      .populate('owner', 'name email')
      .populate('captains', 'name email');

  if (!restaurant) {
    return next(new AppError('Restaurant not found.', 404));
  }

  res.status(200).json({
    status: 'success',
    data: { restaurant },
  });
});

// ── @POST /api/restaurants ────────────────────────────────────────────────────
const crypto = require('crypto');

// ─── OTP Generator ────────────────────────────────────────────────────────────
const generateOtp = () => Math.floor(100000 + Math.random() * 900000).toString();

exports.createRestaurant = catchAsync(async (req, res, next) => {
  // Generate 6-digit verification OTP for TableMint staff to use on physical visit
  const otp = generateOtp();
  const otpExpires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

  const restaurant = await Restaurant.create({
    ...req.body,
    owner: req.user.id,
    verificationOtp: otp,
    verificationOtpExpires: otpExpires,
    verificationStatus: 'pending',
    isActive: false, // Goes live only after staff verifies
  });

  // Link restaurant to owner's profile so they can access it later
  if (req.user.role === 'owner') {
    await User.findByIdAndUpdate(req.user.id, {
      $addToSet: { restaurants: restaurant._id }, // supports multiple restaurants
    });
  }

  res.status(201).json({
    status: 'success',
    data: {
      restaurant,
      verificationOtp: otp, // Show once at creation — owner saves this for staff visit
      message: 'Restaurant created. A TableMint staff member will visit to verify. Show them the OTP to activate your listing.',
    },
  });
});

// ── @PATCH /api/restaurants/:id ───────────────────────────────────────────────
exports.updateRestaurant = catchAsync(async (req, res, next) => {
  const restaurant = await Restaurant.findById(req.params.id);
  if (!restaurant) return next(new AppError('Restaurant not found.', 404));

  // Only owner or admin can update
  if (req.user.role !== 'admin' && restaurant.owner.toString() !== req.user.id) {
    return next(new AppError('You are not authorized to update this restaurant.', 403));
  }

  // Prevent changing owner through this route
  delete req.body.owner;

  const updated = await Restaurant.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  res.status(200).json({
    status: 'success',
    data: { restaurant: updated },
  });
});

// ── @DELETE /api/restaurants/:id (admin only) ─────────────────────────────────
exports.deleteRestaurant = catchAsync(async (req, res, next) => {
  const restaurant = await Restaurant.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
  );

  if (!restaurant) return next(new AppError('Restaurant not found.', 404));

  res.status(204).json({ status: 'success', data: null });
});

// ── MENU ──────────────────────────────────────────────────────────────────────

// @GET /api/restaurants/:id/menu
exports.getMenu = catchAsync(async (req, res, next) => {
  const restaurant = await Restaurant.findById(req.params.id).select('name menu');
  if (!restaurant) return next(new AppError('Restaurant not found.', 404));

  res.status(200).json({
    status: 'success',
    results: restaurant.menu.length,
    data: { menu: restaurant.menu },
  });
});

// @POST /api/restaurants/:id/menu
exports.addMenuItem = catchAsync(async (req, res, next) => {
  const restaurant = await Restaurant.findById(req.params.id);
  if (!restaurant) return next(new AppError('Restaurant not found.', 404));

  restaurant.menu.push(req.body);
  await restaurant.save();

  const newItem = restaurant.menu[restaurant.menu.length - 1];

  res.status(201).json({
    status: 'success',
    data: { menuItem: newItem },
  });
});

// @PATCH /api/restaurants/:id/menu/:itemId
exports.updateMenuItem = catchAsync(async (req, res, next) => {
  const restaurant = await Restaurant.findById(req.params.id);
  if (!restaurant) return next(new AppError('Restaurant not found.', 404));

  const item = restaurant.menu.id(req.params.itemId);
  if (!item) return next(new AppError('Menu item not found.', 404));

  Object.assign(item, req.body);
  await restaurant.save();

  res.status(200).json({
    status: 'success',
    data: { menuItem: item },
  });
});

// @DELETE /api/restaurants/:id/menu/:itemId
exports.removeMenuItem = catchAsync(async (req, res, next) => {
  const restaurant = await Restaurant.findById(req.params.id);
  if (!restaurant) return next(new AppError('Restaurant not found.', 404));

  restaurant.menu.pull(req.params.itemId);
  await restaurant.save();

  res.status(204).json({ status: 'success', data: null });
});

// ── TABLES ────────────────────────────────────────────────────────────────────

// @GET /api/restaurants/:id/tables
exports.getTables = catchAsync(async (req, res, next) => {
  const restaurant = await Restaurant.findById(req.params.id).select('tables');
  if (!restaurant) return next(new AppError('Restaurant not found.', 404));

  res.status(200).json({
    status: 'success',
    data: { tables: restaurant.tables },
  });
});

// @POST /api/restaurants/:id/tables
exports.addTable = catchAsync(async (req, res, next) => {
  const restaurant = await Restaurant.findById(req.params.id);
  if (!restaurant) return next(new AppError('Restaurant not found.', 404));

  restaurant.tables.push(req.body);
  await restaurant.save();

  const newTable = restaurant.tables[restaurant.tables.length - 1];
  res.status(201).json({ status: 'success', data: { table: newTable } });
});

// @PATCH /api/restaurants/:id/tables/:tableId
exports.updateTable = catchAsync(async (req, res, next) => {
  const restaurant = await Restaurant.findById(req.params.id);
  if (!restaurant) return next(new AppError('Restaurant not found.', 404));

  const table = restaurant.tables.id(req.params.tableId);
  if (!table) return next(new AppError('Table not found.', 404));

  Object.assign(table, req.body);
  await restaurant.save();

  res.status(200).json({ status: 'success', data: { table } });
});

// ── CAPTAINS (admin only) ─────────────────────────────────────────────────────

// @POST /api/restaurants/:id/captains
exports.assignCaptain = catchAsync(async (req, res, next) => {
  const { captainId } = req.body;

  const [restaurant, captain] = await Promise.all([
    Restaurant.findById(req.params.id),
    User.findById(captainId),
  ]);

  if (!restaurant) return next(new AppError('Restaurant not found.', 404));
  if (!captain || captain.role !== 'captain') {
    return next(new AppError('Captain not found or user is not a captain.', 404));
  }

  if (!restaurant.captains.includes(captainId)) {
    restaurant.captains.push(captainId);
    await restaurant.save();
  }

  captain.assignedRestaurant = restaurant._id;
  await captain.save({ validateBeforeSave: false });

  res.status(200).json({
    status: 'success',
    message: `Captain ${captain.name} assigned to ${restaurant.name}.`,
  });
});

// ── @GET /api/restaurants/my — Owner's own restaurants ───────────────────────
exports.getMyRestaurants = catchAsync(async (req, res, next) => {
  const restaurants = await Restaurant.find({ owner: req.user.id })
      .select('name address verificationStatus isActive avgRating totalReviews coverImage createdAt')
      .sort('-createdAt');

  res.status(200).json({
    status: 'success',
    results: restaurants.length,
    data: { restaurants },
  });
});

// ── @POST /api/restaurants/:id/verify — TableMint staff verifies with OTP ────
exports.verifyRestaurant = catchAsync(async (req, res, next) => {
  const { otp } = req.body;
  if (!otp) return next(new AppError('OTP is required.', 400));

  // Fetch restaurant WITH otp field (normally hidden)
  const restaurant = await Restaurant.findById(req.params.id).select('+verificationOtp +verificationOtpExpires');
  if (!restaurant) return next(new AppError('Restaurant not found.', 404));

  if (restaurant.verificationStatus === 'verified') {
    return next(new AppError('Restaurant is already verified.', 400));
  }

  if (!restaurant.verificationOtp || restaurant.verificationOtp !== otp) {
    return next(new AppError('Invalid OTP.', 400));
  }

  if (restaurant.verificationOtpExpires < new Date()) {
    return next(new AppError('OTP has expired. Please contact the restaurant owner to regenerate.', 400));
  }

  // Activate restaurant
  restaurant.verificationStatus = 'verified';
  restaurant.isActive = true;
  restaurant.verifiedAt = new Date();
  restaurant.verifiedBy = req.user.id;
  restaurant.verificationOtp = null;
  restaurant.verificationOtpExpires = null;
  await restaurant.save({ validateBeforeSave: false });

  res.status(200).json({
    status: 'success',
    message: `Restaurant "${restaurant.name}" has been verified and is now live!`,
    data: { restaurant },
  });
});

// ── @POST /api/restaurants/:id/regenerate-otp — Owner regenerates OTP ────────
exports.regenerateOtp = catchAsync(async (req, res, next) => {
  const restaurant = await Restaurant.findById(req.params.id);
  if (!restaurant) return next(new AppError('Restaurant not found.', 404));

  if (restaurant.owner.toString() !== req.user.id && req.user.role !== 'admin') {
    return next(new AppError('Not authorized.', 403));
  }

  if (restaurant.verificationStatus === 'verified') {
    return next(new AppError('Restaurant is already verified.', 400));
  }

  const otp = generateOtp();
  restaurant.verificationOtp = otp;
  restaurant.verificationOtpExpires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await restaurant.save({ validateBeforeSave: false });

  res.status(200).json({
    status: 'success',
    data: { verificationOtp: otp },
    message: 'New OTP generated. Valid for 7 days.',
  });
});