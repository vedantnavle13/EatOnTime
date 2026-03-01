const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Name is required'],
            trim: true,
            maxlength: [60, 'Name cannot exceed 60 characters'],
        },
        email: {
            type: String,
            required: [true, 'Email is required'],
            unique: true,
            lowercase: true,
            trim: true,
            match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
        },
        phone: {
            type: String,
            trim: true,
            match: [/^[+]?[\d\s\-]{7,15}$/, 'Please provide a valid phone number'],
        },
        password: {
            type: String,
            required: [true, 'Password is required'],
            minlength: [8, 'Password must be at least 8 characters'],
            select: false, // Never return password in queries by default
        },
        role: {
            type: String,
            enum: ['customer', 'captain', 'admin', 'owner'],
            default: 'customer',
        },
        // Captain-specific: which restaurant they belong to
        assignedRestaurant: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Restaurant',
            default: null,
        },
        // Owner-specific: all restaurants they own (supports multiple)
        restaurants: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'Restaurant',
            },
        ],
        avatar: {
            type: String,
            default: null,
        },
        isEmailVerified: {
            type: Boolean,
            default: false,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
        // Password reset
        passwordResetToken: String,
        passwordResetExpires: Date,
        // Token versioning – increment to invalidate all existing JWTs
        tokenVersion: {
            type: Number,
            default: 0,
        },
        lastLogin: Date,
    },
    {
        timestamps: true,
        toJSON: { virtuals: true },
        toObject: { virtuals: true },
    }
);

// ─── Indexes ────────────────────────────────────────────────────────────────
// Note: email index is already created by unique:true in the schema field above
userSchema.index({ role: 1 });
userSchema.index({ assignedRestaurant: 1 });

// ─── Pre-save hook: hash password ────────────────────────────────────────────
userSchema.pre('save', async function (next) {
    if (!this.isModified('password')) return next();
    this.password = await bcrypt.hash(this.password, 12);
    next();
});

// ─── Instance methods ────────────────────────────────────────────────────────
userSchema.methods.comparePassword = async function (candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.generateJWT = function () {
    return jwt.sign(
        {
            id: this._id,
            role: this.role,
            version: this.tokenVersion,
        },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );
};

userSchema.methods.generatePasswordResetToken = function () {
    const resetToken = crypto.randomBytes(32).toString('hex');
    this.passwordResetToken = crypto
        .createHash('sha256')
        .update(resetToken)
        .digest('hex');
    this.passwordResetExpires = Date.now() + 10 * 60 * 1000; // 10 minutes
    return resetToken; // Return plain token (sent via email)
};

// ─── Safe public profile (no sensitive fields) ───────────────────────────────
userSchema.methods.toPublicJSON = function () {
    return {
        id: this._id,
        name: this.name,
        email: this.email,
        phone: this.phone,
        role: this.role,
        avatar: this.avatar,
        assignedRestaurant: this.assignedRestaurant,
        isEmailVerified: this.isEmailVerified,
        createdAt: this.createdAt,
    };
};

module.exports = mongoose.model('User', userSchema);
