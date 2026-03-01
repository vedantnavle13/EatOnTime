// src/api/services.js
// ─────────────────────────────────────────────────────────────────────────────
// All API service functions. Import what you need in each component.
// Usage: import { restaurantService } from '../api/services';
// ─────────────────────────────────────────────────────────────────────────────
import API from './axios';

// ══════════════════════════════════════════════════════════════════════════════
// AUTH SERVICES
// ══════════════════════════════════════════════════════════════════════════════
export const authService = {
  // Register a new customer account
  register: (data) =>
    API.post('/auth/register', data),

  // Login with email + password
  login: (email, password) =>
    API.post('/auth/login', { email, password }),

  // Logout current user
  logout: () =>
    API.post('/auth/logout'),

  // Get current logged-in user's profile
  getMe: () =>
    API.get('/auth/me'),

  // Update name/phone
  updateProfile: (data) =>
    API.patch('/auth/update-profile', data),

  // Change password (invalidates all sessions)
  changePassword: (currentPassword, newPassword) =>
    API.patch('/auth/change-password', { currentPassword, newPassword }),

  // Send password reset email
  forgotPassword: (email) =>
    API.post('/auth/forgot-password', { email }),

  // Reset password with token from email link
  resetPassword: (token, password) =>
    API.patch(`/auth/reset-password/${token}`, { password }),

  // Admin: create captain or admin account
  createStaff: (data) =>
    API.post('/auth/admin/create-staff', data),
};

// ══════════════════════════════════════════════════════════════════════════════
// RESTAURANT SERVICES
// ══════════════════════════════════════════════════════════════════════════════
export const restaurantService = {
  // Get all restaurants with optional filters
  // params: { search, cuisine, priceRange, features, lat, lng, radius,
  //           instantBook, minRating, sort, page, limit }
  getAll: (params = {}) =>
    API.get('/restaurants', { params }),

  // Get single restaurant by ID or slug
  getById: (idOrSlug) =>
    API.get(`/restaurants/${idOrSlug}`),

  // Get restaurant menu
  getMenu: (id) =>
    API.get(`/restaurants/${id}/menu`),

  // Admin: create restaurant
  create: (data) =>
    API.post('/restaurants', data),

  // Admin: update restaurant
  update: (id, data) =>
    API.patch(`/restaurants/${id}`, data),

  // Admin: delete restaurant (soft delete)
  delete: (id) =>
    API.delete(`/restaurants/${id}`),

  // Admin/Captain: add menu item
  addMenuItem: (id, item) =>
    API.post(`/restaurants/${id}/menu`, item),

  // Admin/Captain: update menu item
  updateMenuItem: (id, itemId, data) =>
    API.patch(`/restaurants/${id}/menu/${itemId}`, data),

  // Admin/Captain: remove menu item
  removeMenuItem: (id, itemId) =>
    API.delete(`/restaurants/${id}/menu/${itemId}`),

  // Admin/Captain: get tables
  getTables: (id) =>
    API.get(`/restaurants/${id}/tables`),

  // Admin/Captain: add table
  addTable: (id, table) =>
    API.post(`/restaurants/${id}/tables`, table),

  // Admin/Captain: update table
  updateTable: (id, tableId, data) =>
    API.patch(`/restaurants/${id}/tables/${tableId}`, data),

  // Admin: assign captain to restaurant
  assignCaptain: (id, captainId) =>
    API.post(`/restaurants/${id}/captains`, { captainId }),
};

// ══════════════════════════════════════════════════════════════════════════════
// RESERVATION SERVICES
// ══════════════════════════════════════════════════════════════════════════════
export const reservationService = {
  // Customer: create a new reservation
  // data: { restaurantId, type, scheduledAt, arrivalInMinutes,
  //         numberOfGuests, specialRequests, preOrderItems }
  create: (data) =>
    API.post('/reservations', data),

  // Customer: get my reservations
  // params: { status, page, limit }
  getMy: (params = {}) =>
    API.get('/reservations/my', { params }),

  // Customer: cancel a reservation
  cancel: (id, reason) =>
    API.patch(`/reservations/${id}/cancel`, { reason }),

  // Get single reservation by ID
  getById: (id) =>
    API.get(`/reservations/${id}`),

  // Captain/Admin: get reservations for a restaurant
  // params: { status, date, page, limit }
  getByRestaurant: (restaurantId, params = {}) =>
    API.get(`/reservations/restaurant/${restaurantId}`, { params }),

  // Captain/Admin: update reservation status
  // status: 'confirmed' | 'seated' | 'completed' | 'cancelled' | 'no_show'
  updateStatus: (id, status, extras = {}) =>
    API.patch(`/reservations/${id}/status`, { status, ...extras }),

  // Admin: get all reservations
  // params: { status, restaurant, dateFrom, dateTo, page, limit }
  getAll: (params = {}) =>
    API.get('/reservations/admin/all', { params }),

  // Admin: get reservation stats
  getStats: () =>
    API.get('/reservations/admin/stats'),
};

// ══════════════════════════════════════════════════════════════════════════════
// REVIEW SERVICES
// ══════════════════════════════════════════════════════════════════════════════
export const reviewService = {
  // Get reviews for a restaurant
  // params: { page, limit, sort }
  getByRestaurant: (restaurantId, params = {}) =>
    API.get(`/restaurants/${restaurantId}/reviews`, { params }),

  // Customer: create a review
  // data: { restaurantId, reservationId, rating, title, comment,
  //         foodRating, serviceRating, ambienceRating, valueRating }
  create: (data) =>
    API.post('/reviews', data),

  // Customer: edit own review
  update: (id, data) =>
    API.patch(`/reviews/${id}`, data),

  // Customer/Admin: delete review
  delete: (id) =>
    API.delete(`/reviews/${id}`),

  // Admin/Owner: respond to a review
  respond: (id, text) =>
    API.post(`/reviews/${id}/respond`, { text }),
};

// ══════════════════════════════════════════════════════════════════════════════
// ADMIN SERVICES
// ══════════════════════════════════════════════════════════════════════════════
export const adminService = {
  // Get dashboard stats
  getDashboard: () =>
    API.get('/admin/dashboard'),

  // Get all users
  // params: { role, page, limit, search, isActive }
  getUsers: (params = {}) =>
    API.get('/admin/users', { params }),

  // Get single user
  getUser: (id) =>
    API.get(`/admin/users/${id}`),

  // Update user
  updateUser: (id, data) =>
    API.patch(`/admin/users/${id}`, data),

  // Deactivate user (soft delete)
  deactivateUser: (id) =>
    API.delete(`/admin/users/${id}`),
};
