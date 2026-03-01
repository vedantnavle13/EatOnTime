const Joi = require('joi');
const AppError = require('../utils/AppError');

/**
 * Factory: returns express middleware that validates req.body against a Joi schema
 */
const validate = (schema) => (req, res, next) => {
  const { error } = schema.validate(req.body, { abortEarly: false, stripUnknown: true });
  if (error) {
    const message = error.details.map((d) => d.message.replace(/['"]/g, '')).join('. ');
    return next(new AppError(message, 400));
  }
  next();
};

// ─── Auth schemas ─────────────────────────────────────────────────────────────

const registerSchema = Joi.object({
  name: Joi.string().min(2).max(60).required(),
  email: Joi.string().email().required(),
  phone: Joi.string().pattern(/^[+]?[\d\s\-]{7,15}$/).optional(),
  password: Joi.string().min(8).required(),
  role: Joi.string().valid('customer', 'owner').default('customer'),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

const forgotPasswordSchema = Joi.object({
  email: Joi.string().email().required(),
});

const resetPasswordSchema = Joi.object({
  password: Joi.string().min(8).required(),
  passwordConfirm: Joi.string().valid(Joi.ref('password')).required().messages({
    'any.only': 'Passwords do not match',
  }),
});

const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: Joi.string().min(8).required(),
  newPasswordConfirm: Joi.string().valid(Joi.ref('newPassword')).required().messages({
    'any.only': 'Passwords do not match',
  }),
});

// ─── Reservation schemas ──────────────────────────────────────────────────────

const createReservationSchema = Joi.object({
  restaurantId: Joi.string().hex().length(24).required(),
  type: Joi.string().valid('instant', 'scheduled').required(),
  scheduledAt: Joi.when('type', {
    is: 'scheduled',
    then: Joi.date().min('now').required(),
    otherwise: Joi.date().optional(),
  }),
  arrivalInMinutes: Joi.when('type', {
    is: 'instant',
    then: Joi.number().min(5).max(120).required(),
    otherwise: Joi.number().optional(),
  }),
  numberOfGuests: Joi.number().integer().min(1).max(20).required(),
  specialRequests: Joi.string().max(500).optional().allow(''),
  preOrderItems: Joi.array()
      .items(
          Joi.object({
            menuItem: Joi.string().hex().length(24).required(),
            quantity: Joi.number().integer().min(1).required(),
            // name & price are optional here — backend enriches from restaurant menu
            name: Joi.string().optional(),
            price: Joi.number().min(0).optional(),
          })
      )
      .optional()
      .default([]),
  // Also support preOrder.items format from frontend
  preOrder: Joi.object({
    items: Joi.array().items(
        Joi.object({
          menuItem: Joi.string().hex().length(24).required(),
          quantity: Joi.number().integer().min(1).required(),
        })
    ).optional(),
  }).optional(),
});

const updateReservationStatusSchema = Joi.object({
  status: Joi.string().valid('confirmed', 'seated', 'completed', 'cancelled', 'no_show').required(),
  captainNotes: Joi.string().max(500).optional().allow(''),
  cancellationReason: Joi.string().max(300).optional().allow(''),
  tableId: Joi.string().hex().length(24).optional(),
});

// ─── Review schemas ───────────────────────────────────────────────────────────

const createReviewSchema = Joi.object({
  restaurantId: Joi.string().hex().length(24).required(),
  reservationId: Joi.string().hex().length(24).optional(),
  rating: Joi.number().integer().min(1).max(5).required(),
  title: Joi.string().max(100).optional().allow(''),
  comment: Joi.string().max(1000).optional().allow(''),
  foodRating: Joi.number().integer().min(1).max(5).optional(),
  serviceRating: Joi.number().integer().min(1).max(5).optional(),
  ambienceRating: Joi.number().integer().min(1).max(5).optional(),
  valueRating: Joi.number().integer().min(1).max(5).optional(),
});

// ─── Restaurant schemas ───────────────────────────────────────────────────────

const createRestaurantSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  description: Joi.string().max(1000).optional().allow(''),
  cuisine: Joi.array().items(Joi.string()).optional(),
  phone: Joi.string().optional(),
  email: Joi.string().email().optional(),
  address: Joi.object({
    street: Joi.string().optional(),
    area: Joi.string().optional(),
    city: Joi.string().optional(),
    state: Joi.string().optional(),
    pincode: Joi.string().optional(),
  }).optional(),
  priceRange: Joi.string().valid('budget', 'moderate', 'expensive', 'luxury').optional(),
  reservationFee: Joi.number().min(0).optional(),
  instantBookingEnabled: Joi.boolean().optional(),
  features: Joi.array().items(Joi.string()).optional(),
  dietaryOptions: Joi.array().items(Joi.string()).optional(),
  specialties: Joi.array().items(Joi.string()).optional(),
});

module.exports = {
  validate,
  schemas: {
    registerSchema,
    loginSchema,
    forgotPasswordSchema,
    resetPasswordSchema,
    changePasswordSchema,
    createReservationSchema,
    updateReservationStatusSchema,
    createReviewSchema,
    createRestaurantSchema,
  },
};
