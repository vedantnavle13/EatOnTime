const express = require('express');
const router = express.Router();
const rc = require('../controllers/restaurantController');
const reviewController = require('../controllers/reviewController');
const { protect, restrictTo } = require('../middleware/auth');
const { validate, schemas } = require('../middleware/validate');

// ─── Public routes ────────────────────────────────────────────────────────────
router.get('/', rc.getAllRestaurants);
router.get('/:id', rc.getRestaurant);
router.get('/:id/menu', rc.getMenu);
router.get('/:restaurantId/reviews', reviewController.getRestaurantReviews);

// ─── Protected routes ─────────────────────────────────────────────────────────
router.use(protect);

// Owner's own restaurants list
router.get('/my/all', restrictTo('admin', 'owner'), rc.getMyRestaurants);

// Create restaurant — owner or admin
router.post(
    '/',
    restrictTo('admin', 'owner'),
    validate(schemas.createRestaurantSchema),
    rc.createRestaurant
);

// Update / delete — admin or owner (ownership checked inside controller)
router.patch('/:id', restrictTo('admin', 'owner'), rc.updateRestaurant);
router.delete('/:id', restrictTo('admin', 'owner'), rc.deleteRestaurant);

// Menu management — admin, owner, or captain
router.post('/:id/menu',           restrictTo('admin', 'owner', 'captain'), rc.addMenuItem);
router.patch('/:id/menu/:itemId',  restrictTo('admin', 'owner', 'captain'), rc.updateMenuItem);
router.delete('/:id/menu/:itemId', restrictTo('admin', 'owner', 'captain'), rc.removeMenuItem);

// Table management — admin or owner
router.get('/:id/tables',            restrictTo('admin', 'owner', 'captain'), rc.getTables);
router.post('/:id/tables',           restrictTo('admin', 'owner'), rc.addTable);
router.patch('/:id/tables/:tableId', restrictTo('admin', 'owner'), rc.updateTable);

// Captain assignment — admin or owner
router.post('/:id/captains', restrictTo('admin', 'owner'), rc.assignCaptain);

// Verification — admin uses OTP given by staff visit
router.post('/:id/verify',          restrictTo('admin'), rc.verifyRestaurant);
// Regenerate OTP — owner can request new OTP if old expired
router.post('/:id/regenerate-otp',  restrictTo('admin', 'owner'), rc.regenerateOtp);

module.exports = router;