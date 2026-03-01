const Reservation = require('../models/Reservation');
const Restaurant = require('../models/Restaurant');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');
const { sendEmail, emailTemplates } = require('../utils/email');

// ── @POST /api/reservations ───────────────────────────────────────────────────
exports.createReservation = catchAsync(async (req, res, next) => {
  const {
    restaurantId,
    type,
    scheduledAt,
    arrivalInMinutes,
    numberOfGuests,
    specialRequests,
    preOrderItems,
  } = req.body;

  const restaurant = await Restaurant.findById(restaurantId);
  if (!restaurant) return next(new AppError('Restaurant not found.', 404));
  if (!restaurant.isActive) return next(new AppError('This restaurant is not currently accepting reservations.', 400));

  // Instant booking check
  if (type === 'instant' && !restaurant.instantBookingEnabled) {
    return next(new AppError('This restaurant does not support instant booking.', 400));
  }

  // Calculate scheduledAt for instant bookings
  let bookingTime = scheduledAt;
  if (type === 'instant') {
    bookingTime = new Date(Date.now() + arrivalInMinutes * 60 * 1000);
  }

  // Check for guest capacity conflict (simple check against total available seats)
  const tables = Array.isArray(restaurant.tables) ? restaurant.tables : [];
  const totalSeats = tables
    .filter((t) => t.isAvailable)
    .reduce((sum, t) => sum + t.capacity, 0);

  // Only enforce capacity check if tables are actually configured
  if (totalSeats > 0 && numberOfGuests > totalSeats) {
    return next(new AppError(`Not enough seats available. Maximum capacity is ${totalSeats}.`, 400));
  }

  // Support both preOrderItems (direct array) and preOrder.items (from frontend)
  const rawItems = preOrderItems || req.body.preOrder?.items || [];
  const safeRawItems = Array.isArray(rawItems) ? rawItems : [];

  // Enrich each item with name & price from the restaurant's menu
  const safePreOrderItems = safeRawItems.reduce((acc, item) => {
    const menuItem = (Array.isArray(restaurant.menu) ? restaurant.menu : [])
      .find(m => m._id.toString() === (item.menuItem || item._id || item.id)?.toString());
    if (menuItem) {
      acc.push({
        menuItem: menuItem._id,
        name: menuItem.name,
        price: menuItem.price,
        quantity: item.quantity || 1,
      });
    }
    return acc;
  }, []);

  const reservation = await Reservation.create({
    customer: req.user.id,
    restaurant: restaurantId,
    type,
    scheduledAt: bookingTime,
    arrivalInMinutes,
    numberOfGuests,
    specialRequests,
    preOrderItems: safePreOrderItems,
    reservationFee: restaurant.reservationFee,
    status: type === 'instant' ? 'confirmed' : 'pending',
  });

  // Send confirmation email (non-blocking)
  try {
    const populated = await reservation.populate([
      { path: 'customer', select: 'name email' },
      { path: 'restaurant', select: 'name' },
    ]);
    const template = emailTemplates.reservationConfirmation(
      populated,
      populated.restaurant,
      populated.customer
    );
    await sendEmail({ to: req.user.email, ...template });
  } catch (err) {
    // Email failure should NOT block reservation creation
    console.error('Email send failed:', err.message);
  }

  res.status(201).json({
    status: 'success',
    data: { reservation },
  });
});

// ── @GET /api/reservations/my ─────────────────────────────────────────────────
// Customer: their own reservations
exports.getMyReservations = catchAsync(async (req, res, next) => {
  const { status, page = 1, limit = 10 } = req.query;

  const query = { customer: req.user.id };
  if (status) query.status = status;

  const skip = (parseInt(page) - 1) * parseInt(limit);

  const [reservations, total] = await Promise.all([
    Reservation.find(query)
      .populate('restaurant', 'name coverImage address')
      .sort('-scheduledAt')
      .skip(skip)
      .limit(parseInt(limit)),
    Reservation.countDocuments(query),
  ]);

  res.status(200).json({
    status: 'success',
    total,
    totalPages: Math.ceil(total / parseInt(limit)),
    currentPage: parseInt(page),
    data: { reservations },
  });
});

// ── @GET /api/reservations/:id ────────────────────────────────────────────────
exports.getReservation = catchAsync(async (req, res, next) => {
  const reservation = await Reservation.findById(req.params.id)
    .populate('customer', 'name email phone')
    .populate('restaurant', 'name address phone')
    .populate('assignedCaptain', 'name');

  if (!reservation) return next(new AppError('Reservation not found.', 404));

  // Authorization: customer sees only own, captain sees own restaurant's, admin sees all
  if (
    req.user.role === 'customer' &&
    reservation.customer._id.toString() !== req.user.id
  ) {
    return next(new AppError('You are not authorized to view this reservation.', 403));
  }

  if (
    req.user.role === 'captain' &&
    reservation.restaurant._id.toString() !== req.user.assignedRestaurant?.toString()
  ) {
    return next(new AppError('You are not authorized to view this reservation.', 403));
  }

  res.status(200).json({
    status: 'success',
    data: { reservation },
  });
});

// ── @PATCH /api/reservations/:id/cancel ──────────────────────────────────────
// Customer cancels own reservation
exports.cancelReservation = catchAsync(async (req, res, next) => {
  const reservation = await Reservation.findById(req.params.id).populate('restaurant', 'name');

  if (!reservation) return next(new AppError('Reservation not found.', 404));

  if (reservation.customer.toString() !== req.user.id) {
    return next(new AppError('You are not authorized to cancel this reservation.', 403));
  }

  if (['completed', 'cancelled', 'no_show'].includes(reservation.status)) {
    return next(new AppError(`Cannot cancel a reservation with status: ${reservation.status}.`, 400));
  }

  reservation.status = 'cancelled';
  reservation.cancelledBy = 'customer';
  reservation.cancellationReason = req.body.reason || 'Cancelled by customer';
  reservation.cancelledAt = new Date();
  await reservation.save();

  // Send cancellation email
  try {
    const user = req.user;
    const template = emailTemplates.reservationCancellation(reservation, reservation.restaurant, user);
    await sendEmail({ to: user.email, ...template });
  } catch (err) {
    console.error('Email send failed:', err.message);
  }

  res.status(200).json({
    status: 'success',
    data: { reservation },
  });
});

// ── CAPTAIN ENDPOINTS ─────────────────────────────────────────────────────────

// @GET /api/reservations/restaurant/:restaurantId
// Captain / Admin: get all reservations for a restaurant
exports.getRestaurantReservations = catchAsync(async (req, res, next) => {
  const { restaurantId } = req.params;
  const { status, date, page = 1, limit = 20 } = req.query;

  const query = { restaurant: restaurantId };
  if (status) query.status = { $in: status.split(',') };

  // Filter by date (same calendar day)
  if (date) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);
    query.scheduledAt = { $gte: start, $lte: end };
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);

  const [reservations, total] = await Promise.all([
    Reservation.find(query)
      .populate('customer', 'name email phone')
      .populate('assignedCaptain', 'name')
      .sort('scheduledAt')
      .skip(skip)
      .limit(parseInt(limit)),
    Reservation.countDocuments(query),
  ]);

  res.status(200).json({
    status: 'success',
    total,
    totalPages: Math.ceil(total / parseInt(limit)),
    data: { reservations },
  });
});

// @PATCH /api/reservations/:id/status
// Captain or Admin: update reservation status
exports.updateReservationStatus = catchAsync(async (req, res, next) => {
  const { status, captainNotes, cancellationReason, tableId } = req.body;

  const reservation = await Reservation.findById(req.params.id);
  if (!reservation) return next(new AppError('Reservation not found.', 404));

  // Captains can only manage their restaurant's reservations
  if (
    req.user.role === 'captain' &&
    reservation.restaurant.toString() !== req.user.assignedRestaurant?.toString()
  ) {
    return next(new AppError('You are not authorized to manage this reservation.', 403));
  }

  // Validate status transitions
  const validTransitions = {
    pending: ['confirmed', 'cancelled'],
    confirmed: ['seated', 'cancelled', 'no_show'],
    seated: ['completed'],
    completed: [],
    cancelled: [],
    no_show: [],
  };

  if (!validTransitions[reservation.status]?.includes(status)) {
    return next(
      new AppError(
        `Cannot transition from "${reservation.status}" to "${status}".`,
        400
      )
    );
  }

  reservation.status = status;
  if (captainNotes) reservation.captainNotes = captainNotes;
  if (tableId) reservation.table = tableId;

  if (status === 'cancelled') {
    reservation.cancelledBy = req.user.role === 'admin' ? 'admin' : 'restaurant';
    reservation.cancellationReason = cancellationReason || 'Cancelled by restaurant';
    reservation.cancelledAt = new Date();
  }

  if (status === 'seated') {
    reservation.assignedCaptain = req.user.id;
  }

  await reservation.save();

  res.status(200).json({
    status: 'success',
    data: { reservation },
  });
});

// ── ADMIN ─────────────────────────────────────────────────────────────────────

// @GET /api/reservations (admin only)
exports.getAllReservations = catchAsync(async (req, res, next) => {
  const { status, restaurant, page = 1, limit = 20, dateFrom, dateTo } = req.query;

  const query = {};
  if (status) query.status = { $in: status.split(',') };
  if (restaurant) query.restaurant = restaurant;
  if (dateFrom || dateTo) {
    query.scheduledAt = {};
    if (dateFrom) query.scheduledAt.$gte = new Date(dateFrom);
    if (dateTo) query.scheduledAt.$lte = new Date(dateTo);
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);

  const [reservations, total] = await Promise.all([
    Reservation.find(query)
      .populate('customer', 'name email')
      .populate('restaurant', 'name')
      .sort('-createdAt')
      .skip(skip)
      .limit(parseInt(limit)),
    Reservation.countDocuments(query),
  ]);

  res.status(200).json({
    status: 'success',
    total,
    totalPages: Math.ceil(total / parseInt(limit)),
    data: { reservations },
  });
});

// @GET /api/reservations/stats (admin)
exports.getReservationStats = catchAsync(async (req, res, next) => {
  const stats = await Reservation.aggregate([
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalRevenue: { $sum: '$totalAmount' },
      },
    },
  ]);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayCount = await Reservation.countDocuments({ scheduledAt: { $gte: today } });

  res.status(200).json({
    status: 'success',
    data: { stats, todayCount },
  });
});
