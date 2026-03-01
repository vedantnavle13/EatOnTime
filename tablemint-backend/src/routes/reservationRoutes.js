const express = require('express');
const router = express.Router();

const rc = require('../controllers/reservationController');
const { protect, restrictTo } = require('../middleware/auth');
const { validate, schemas } = require('../middleware/validate');

// All reservation routes require auth
router.use(protect);

// Customer routes
router.post('/', restrictTo('customer'), validate(schemas.createReservationSchema), rc.createReservation);
router.get('/my', restrictTo('customer'), rc.getMyReservations);
router.patch('/:id/cancel', restrictTo('customer'), rc.cancelReservation);

// Admin routes
router.get('/admin/all', restrictTo('admin'), rc.getAllReservations);
router.get('/admin/stats', restrictTo('admin'), rc.getReservationStats);

// Captain + Admin: restaurant-specific reservations
router.get(
  '/restaurant/:restaurantId',
  restrictTo('admin', 'captain'),
  rc.getRestaurantReservations
);

// Captain + Admin: update reservation status
router.patch(
  '/:id/status',
  restrictTo('admin', 'captain'),
  validate(schemas.updateReservationStatusSchema),
  rc.updateReservationStatus
);

// Shared: get single reservation (auth checked inside controller)
router.get('/:id', rc.getReservation);

module.exports = router;
