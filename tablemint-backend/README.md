# 🍽️ TableMint Backend

Production-ready **Node.js + Express + MongoDB** backend for the TableMint restaurant table booking platform, with full role-based access control.

---

## 🏗️ Project Structure

```
tablemint-backend/
├── src/
│   ├── server.js              # Entry point
│   ├── app.js                 # Express app (middleware, routes)
│   ├── config/
│   │   └── db.js              # MongoDB connection
│   ├── models/
│   │   ├── User.js            # Customer / Captain / Admin
│   │   ├── Restaurant.js      # Restaurant + tables + menu
│   │   ├── Reservation.js     # Instant & scheduled bookings
│   │   └── Review.js          # Reviews with auto avg-rating
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── restaurantController.js
│   │   ├── reservationController.js
│   │   ├── reviewController.js
│   │   └── adminController.js
│   ├── middleware/
│   │   ├── auth.js            # protect / restrictTo / captainBelongsToRestaurant
│   │   ├── errorHandler.js    # Global error handler
│   │   └── validate.js        # express-validator schemas
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── restaurantRoutes.js
│   │   ├── reservationRoutes.js
│   │   ├── reviewRoutes.js
│   │   └── adminRoutes.js
│   └── utils/
│       ├── AppError.js        # Custom operational error class
│       ├── catchAsync.js      # Async error wrapper
│       ├── email.js           # Nodemailer + email templates
│       ├── logger.js          # Winston logger
│       └── seeder.js          # DB seed script
├── package.json
├── .env.example
└── .gitignore
```

---

## 🚀 Quick Start

### 1. Install dependencies
```bash
cd tablemint-backend
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
# Fill in: MONGO_URI, JWT_SECRET, email credentials
```

### 3. Seed the database
```bash
npm run seed
# Creates: admin@tablemint.com / Admin@1234
#          priya@example.com / Customer@1234
#          captain@tablemint.com / Captain@1234
```

### 4. Start the server
```bash
npm run dev    # Development (nodemon)
npm start      # Production
```

---

## 👥 Roles & Capabilities

| Capability | Customer | Captain | Admin |
|---|---|---|---|
| Browse & search restaurants | ✅ | ✅ | ✅ |
| Make reservations (instant/scheduled) | ✅ | ❌ | ❌ |
| Cancel own reservations | ✅ | ❌ | ❌ |
| View own reservation history | ✅ | ❌ | ❌ |
| Write & edit reviews | ✅ | ❌ | ❌ |
| View restaurant reservations | ❌ | ✅ (own) | ✅ (all) |
| Update reservation status (seat/complete) | ❌ | ✅ | ✅ |
| Manage menu & tables | ❌ | ✅ (own) | ✅ (all) |
| Create/manage restaurants | ❌ | ❌ | ✅ |
| Create staff accounts | ❌ | ❌ | ✅ |
| Admin dashboard & all users | ❌ | ❌ | ✅ |

---

## 📡 API Reference

### Auth — `/api/auth`
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/register` | Public | Customer registration |
| POST | `/login` | Public | Login (returns JWT) |
| POST | `/logout` | Auth | Logout |
| GET | `/me` | Auth | Get current user profile |
| PATCH | `/update-profile` | Auth | Update name/phone |
| PATCH | `/change-password` | Auth | Change password (invalidates sessions) |
| POST | `/forgot-password` | Public | Send password reset email |
| PATCH | `/reset-password/:token` | Public | Reset password with token |
| POST | `/admin/create-staff` | Admin | Create captain or admin account |

### Restaurants — `/api/restaurants`
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/` | Public | List with filters: `?search=&cuisine=&priceRange=&features=&lat=&lng=&radius=&instantBook=&minRating=&sort=&page=&limit=` |
| GET | `/:id` | Public | Single restaurant (by ID or slug) |
| GET | `/:id/menu` | Public | Restaurant menu |
| POST | `/` | Admin | Create restaurant |
| PATCH | `/:id` | Admin | Update restaurant |
| DELETE | `/:id` | Admin | Soft-delete restaurant |
| POST | `/:id/menu` | Admin/Captain | Add menu item |
| PATCH | `/:id/menu/:itemId` | Admin/Captain | Update menu item |
| DELETE | `/:id/menu/:itemId` | Admin/Captain | Remove menu item |
| GET | `/:id/tables` | Admin/Captain | List tables |
| POST | `/:id/tables` | Admin/Captain | Add table |
| PATCH | `/:id/tables/:tableId` | Admin/Captain | Update table |
| POST | `/:id/captains` | Admin | Assign captain to restaurant |

### Reservations — `/api/reservations`
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/` | Customer | Create reservation (instant or scheduled) |
| GET | `/my` | Customer | My reservations |
| PATCH | `/:id/cancel` | Customer | Cancel reservation |
| GET | `/restaurant/:restaurantId` | Admin/Captain | Restaurant's reservations |
| PATCH | `/:id/status` | Admin/Captain | Update status (confirmed/seated/completed/no_show) |
| GET | `/admin/all` | Admin | All reservations |
| GET | `/admin/stats` | Admin | Reservation stats |
| GET | `/:id` | Auth | Single reservation |

### Reviews — `/api/reviews`
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/restaurants/:restaurantId/reviews` | Public | Restaurant's reviews |
| POST | `/` | Customer | Create review |
| PATCH | `/:id` | Customer (own) | Edit review |
| DELETE | `/:id` | Customer (own) / Admin | Delete review |
| POST | `/:id/respond` | Admin/Owner | Respond to review |

### Admin — `/api/admin`
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/dashboard` | Admin | Stats overview |
| GET | `/users` | Admin | All users (filterable) |
| GET | `/users/:id` | Admin | Single user |
| PATCH | `/users/:id` | Admin | Update user |
| DELETE | `/users/:id` | Admin | Deactivate user |

---

## 🔒 Security Features
- JWT with token versioning (invalidate all sessions on password change)
- HTTP-only cookie support
- bcrypt password hashing (12 rounds)
- Rate limiting (100 req/15min global, 20 req/15min on auth)
- MongoDB injection sanitization
- Helmet security headers
- CORS configured for frontend origin

---

## 📧 Email Notifications
Emails are sent on reservation creation (confirmation) and password reset. Configure SMTP in `.env` — works with Gmail App Passwords, SendGrid, or any SMTP provider.

---

## 🌱 Seed Credentials
| Role | Email | Password |
|---|---|---|
| Admin | `admin@tablemint.com` | `Admin@1234` |
| Customer | `priya@example.com` | `Customer@1234` |
| Captain | `captain@tablemint.com` | `Captain@1234` |

