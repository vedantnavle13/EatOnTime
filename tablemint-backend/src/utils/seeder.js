require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const connectDB = require('../config/db');
const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const Reservation = require('../models/Reservation');
const Review = require('../models/Review');

const seed = async () => {
  await connectDB();
  console.log('🌱 Starting database seeder...');

  // ── Clean up ────────────────────────────────────────────────────────────────
  await Promise.all([
    User.deleteMany({}),
    Restaurant.deleteMany({}),
    Reservation.deleteMany({}),
    Review.deleteMany({}),
  ]);
  console.log('🗑️  Cleared existing data');

  // ── Users ───────────────────────────────────────────────────────────────────
  const adminUser = await User.create({
    name: 'Admin User',
    email: 'admin@tablemint.com',
    password: 'Admin@1234',
    role: 'admin',
    isEmailVerified: true,
  });

  const customerUser = await User.create({
    name: 'Priya Sharma',
    email: 'priya@example.com',
    password: 'Customer@1234',
    role: 'customer',
    phone: '+91 98765 43210',
    isEmailVerified: true,
  });

  const captainUser = await User.create({
    name: 'Rahul Kapoor',
    email: 'captain@tablemint.com',
    password: 'Captain@1234',
    role: 'captain',
    isEmailVerified: true,
  });

  console.log('👥 Created users');

  // ── Restaurants ─────────────────────────────────────────────────────────────
  const restaurants = await Restaurant.create([
    {
      name: 'Ember & Oak',
      description: 'Ember & Oak brings together the authentic flavors of contemporary Indian cuisine with a modern twist. Our chefs blend traditional recipes with innovative techniques to create unforgettable dining experiences.',
      cuisine: ['Indian', 'Contemporary'],
      owner: adminUser._id,
      captains: [captainUser._id],
      address: {
        street: 'Lane 5, North Main Road',
        area: 'Koregaon Park',
        city: 'Pune',
        pincode: '411001',
      },
      location: { type: 'Point', coordinates: [73.8959, 18.5362] },
      phone: '+91 98765 43210',
      priceRange: 'moderate',
      features: ['Live Music', 'Outdoor Seating', 'Private Dining Room', 'Bar Available'],
      dietaryOptions: ['Vegetarian', 'Vegan Options', 'Gluten-Free Available'],
      specialties: ['Tandoori Platter', 'Butter Chicken', 'Dal Makhani', 'Naan Varieties'],
      reservationFee: 300,
      instantBookingEnabled: true,
      isFeatured: true,
      avgRating: 4.7,
      totalReviews: 234,
      tables: [
        { tableNumber: 'T1', capacity: 2, location: 'indoor' },
        { tableNumber: 'T2', capacity: 4, location: 'indoor' },
        { tableNumber: 'T3', capacity: 4, location: 'outdoor' },
        { tableNumber: 'T4', capacity: 6, location: 'private' },
        { tableNumber: 'T5', capacity: 2, location: 'outdoor' },
      ],
      menu: [
        { name: 'Tandoori Platter', description: 'Assorted tandoor specialties', price: 680, category: 'starter', isVeg: false },
        { name: 'Paneer Tikka', description: 'Marinated cottage cheese', price: 420, category: 'starter', isVeg: true },
        { name: 'Butter Chicken', description: 'Classic creamy tomato gravy', price: 520, category: 'main', isVeg: false },
        { name: 'Dal Makhani', description: 'Slow-cooked black lentils', price: 380, category: 'main', isVeg: true },
        { name: 'Gulab Jamun', description: 'Soft dumplings in rose syrup', price: 180, category: 'dessert', isVeg: true },
        { name: 'Mango Lassi', description: 'Chilled yogurt drink', price: 150, category: 'beverage', isVeg: true },
      ],
      operatingHours: [
        { day: 'monday', open: '11:00', close: '23:00' },
        { day: 'tuesday', open: '11:00', close: '23:00' },
        { day: 'wednesday', open: '11:00', close: '23:00' },
        { day: 'thursday', open: '11:00', close: '23:00' },
        { day: 'friday', open: '11:00', close: '00:00' },
        { day: 'saturday', open: '11:00', close: '00:00' },
        { day: 'sunday', open: '12:00', close: '23:00' },
      ],
      tags: ['indian', 'tandoor', 'live music', 'koregaon park'],
    },
    {
      name: 'The Olive Garden Pune',
      description: 'Authentic Mediterranean flavors in the heart of Pune. Fresh ingredients, wood-fired oven, and a relaxed ambience for a perfect evening.',
      cuisine: ['Mediterranean', 'Italian'],
      owner: adminUser._id,
      address: {
        street: '101, Baner Road',
        area: 'Baner',
        city: 'Pune',
        pincode: '411045',
      },
      location: { type: 'Point', coordinates: [73.7781, 18.5590] },
      phone: '+91 98765 11111',
      priceRange: 'expensive',
      features: ['Outdoor Seating', 'WiFi', 'Valet Parking'],
      dietaryOptions: ['Vegetarian', 'Vegan Options'],
      specialties: ['Wood-fired Pizza', 'Pasta Arrabiata', 'Tiramisu'],
      reservationFee: 500,
      instantBookingEnabled: false,
      isFeatured: true,
      avgRating: 4.5,
      totalReviews: 189,
      tables: [
        { tableNumber: 'T1', capacity: 2, location: 'indoor' },
        { tableNumber: 'T2', capacity: 4, location: 'outdoor' },
        { tableNumber: 'T3', capacity: 6, location: 'indoor' },
      ],
      menu: [
        { name: 'Bruschetta', description: 'Toasted bread with fresh tomatoes', price: 280, category: 'starter', isVeg: true },
        { name: 'Margherita Pizza', description: 'Classic tomato and mozzarella', price: 580, category: 'main', isVeg: true },
        { name: 'Tiramisu', description: 'Classic Italian dessert', price: 320, category: 'dessert', isVeg: true },
      ],
      tags: ['italian', 'mediterranean', 'pizza', 'baner'],
    },
    {
      name: 'Spice Route',
      description: 'A culinary journey through Southeast Asia. From Thai curries to Vietnamese pho, every dish tells a story.',
      cuisine: ['Thai', 'Vietnamese', 'Pan-Asian'],
      owner: adminUser._id,
      address: {
        street: '22, FC Road',
        area: 'Shivajinagar',
        city: 'Pune',
        pincode: '411005',
      },
      location: { type: 'Point', coordinates: [73.8394, 18.5284] },
      phone: '+91 98765 22222',
      priceRange: 'moderate',
      features: ['WiFi', 'Outdoor Seating'],
      dietaryOptions: ['Vegetarian', 'Vegan Options', 'Gluten-Free Available'],
      specialties: ['Pad Thai', 'Green Curry', 'Pho', 'Dim Sum'],
      reservationFee: 200,
      instantBookingEnabled: true,
      avgRating: 4.3,
      totalReviews: 156,
      tables: [
        { tableNumber: 'T1', capacity: 2 },
        { tableNumber: 'T2', capacity: 4 },
        { tableNumber: 'T3', capacity: 4 },
        { tableNumber: 'T4', capacity: 8 },
      ],
      menu: [
        { name: 'Spring Rolls', description: 'Crispy vegetable rolls', price: 220, category: 'starter', isVeg: true },
        { name: 'Pad Thai', description: 'Stir-fried rice noodles', price: 380, category: 'main', isVeg: false },
        { name: 'Green Curry', description: 'Authentic Thai green curry', price: 420, category: 'main', isVeg: false },
      ],
      tags: ['thai', 'asian', 'pan-asian', 'shivajinagar'],
    },
  ]);

  // Assign captain to restaurant
  captainUser.assignedRestaurant = restaurants[0]._id;
  await captainUser.save({ validateBeforeSave: false });

  console.log(`🍽️  Created ${restaurants.length} restaurants`);

  // ── Reservations ─────────────────────────────────────────────────────────────
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(19, 30, 0, 0);

  const completedDate = new Date();
  completedDate.setDate(completedDate.getDate() - 3);
  completedDate.setHours(20, 0, 0, 0);

  const reservations = await Reservation.create([
    {
      customer: customerUser._id,
      restaurant: restaurants[0]._id,
      type: 'scheduled',
      scheduledAt: tomorrow,
      numberOfGuests: 2,
      status: 'confirmed',
      reservationFee: 300,
      totalAmount: 300,
      specialRequests: 'Window seat please',
    },
    {
      customer: customerUser._id,
      restaurant: restaurants[1]._id,
      type: 'scheduled',
      scheduledAt: completedDate,
      numberOfGuests: 4,
      status: 'completed',
      reservationFee: 500,
      totalAmount: 500,
    },
  ]);

  console.log(`📅 Created ${reservations.length} reservations`);

  // ── Reviews ──────────────────────────────────────────────────────────────────
  await Review.create([
    {
      customer: customerUser._id,
      restaurant: restaurants[1]._id,
      reservation: reservations[1]._id,
      rating: 5,
      title: 'Absolutely wonderful experience',
      comment: 'The wood-fired pizza was out of this world. The service was impeccable and the outdoor seating area is beautiful. Will definitely be back!',
      foodRating: 5,
      serviceRating: 5,
      ambienceRating: 4,
      valueRating: 4,
    },
  ]);

  console.log('⭐ Created reviews');

  console.log('\n✅ Seeding complete!\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('📧 Test Accounts:');
  console.log('  Admin:    admin@tablemint.com  / Admin@1234');
  console.log('  Customer: priya@example.com   / Customer@1234');
  console.log('  Captain:  captain@tablemint.com / Captain@1234');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  await mongoose.disconnect();
  process.exit(0);
};

seed().catch((err) => {
  console.error('Seeder failed:', err);
  process.exit(1);
});
