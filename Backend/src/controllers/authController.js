/**
 * controllers/authController.js
 *
 * Handles: register, login, getMe, refresh, logout
 *
 * WHY CONTROLLERS EXIST:
 * The controller's job is to:
 *   1. Read from req (body, params, user)
 *   2. Execute business logic (validate, hash, create, query)
 *   3. Write to res (send the response)
 *
 * Controllers do NOT touch the router. They do NOT import express.
 * They do NOT define URL paths. That's the routes/ layer's job.
 * This separation means you can test controller logic without an HTTP server.
 *
 * TOKEN STRATEGY (access + refresh):
 *   - Access token: 15min TTL, sent in JSON body
 *     Client stores in memory (not localStorage — XSS risk)
 *     Sent as "Authorization: Bearer <token>" on every API call
 *   - Refresh token: 7d TTL, sent as httpOnly cookie
 *     Client CANNOT read it (XSS protection)
 *     Sent automatically by browser on /api/auth/refresh
 *     Used ONLY to get a new access token
 *
 * TIMING ATTACK PREVENTION (login):
 * We run bcrypt.compare even when the user doesn't exist.
 * WHY: bcrypt.compare takes ~300ms. If we returned immediately for
 * "user not found", an attacker could distinguish "user doesn't exist"
 * (fast response) from "wrong password" (slow response) by measuring
 * response time. Running compare with a dummy hash prevents this.
 */

const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { validationResult } = require('express-validator');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendError } = require('../utils/response');
const sendEmail = require('../utils/sendEmail');
const sendSMS = require('../utils/sendSMS');

// ── HELPERS ───────────────────────────────────────────────────────────────────

/**
 * generateAccessToken(userId)
 * Signs a short-lived JWT with the user's ID as the payload.
 * The payload is minimal — we don't put the whole user in the token.
 * WHY: Tokens can be decoded (not decrypted) by anyone. Put minimal data.
 */
const generateAccessToken = (userId) => {
  return jwt.sign(
    { userId },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: process.env.JWT_ACCESS_EXPIRE || '15m' }
  );
};

/**
 * generateRefreshToken(userId)
 * Signs a long-lived JWT used only to issue new access tokens.
 */
const generateRefreshToken = (userId) => {
  return jwt.sign(
    { userId },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRE || '7d' }
  );
};

/**
 * setRefreshCookie(res, token)
 * Sets the refresh token as an httpOnly cookie.
 * httpOnly: true → JavaScript cannot read this cookie (XSS protection)
 * secure: true in production → cookie only sent over HTTPS
 * sameSite: 'strict' → cookie not sent on cross-site requests (CSRF protection)
 */
const setRefreshCookie = (res, token) => {
  const isProduction = process.env.NODE_ENV === 'production';
  res.cookie('refreshToken', token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'strict' : 'lax', // 'lax' allows localhost dev
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in milliseconds
  });
};

// ── CONTROLLERS ───────────────────────────────────────────────────────────────

/**
 * POST /api/auth/register
 * Validates registration, creates unverified account, and sends OTP for verification.
 * Does NOT issue tokens until OTP is verified.
 */
const register = asyncHandler(async (req, res) => {
  // Check express-validator results
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return sendError(res, 400, errors.array()[0].msg, 'VALIDATION_ERROR');
  }

  const { name, email, password, phone, location, otpChannel = 'email', signupMethod } = req.body;
  const isMobileSignup = signupMethod === 'mobile' || otpChannel === 'sms';

  const cleanPhone = phone ? phone.replace(/\D/g, '').slice(-10) : undefined;
  const normalizedEmail = email && email.trim() ? email.toLowerCase().trim() : undefined;

  // Validation based on chosen signup method
  if (isMobileSignup) {
    if (!cleanPhone || cleanPhone.length < 10) {
      return sendError(res, 400, 'A valid 10-digit mobile phone number is required.', 'VALIDATION_ERROR');
    }
  } else {
    if (!normalizedEmail || !/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
      return sendError(res, 400, 'A valid email address is required.', 'VALIDATION_ERROR');
    }
  }

  // Check if verified user already exists by email or phone
  const searchConditions = [];
  if (normalizedEmail) searchConditions.push({ email: normalizedEmail });
  if (cleanPhone) searchConditions.push({ phone: cleanPhone });

  const existingUser = searchConditions.length > 0 
    ? await User.findOne({ $or: searchConditions }).select('+passwordHash')
    : null;

  if (existingUser && existingUser.isVerified) {
    const conflict = existingUser.phone === cleanPhone ? 'mobile number' : 'email address';
    return sendError(res, 400, `An account with this ${conflict} already exists. Please sign in.`, 'USER_EXISTS');
  }

  // Hash the password BEFORE saving to DB
  const passwordHash = await bcrypt.hash(password, 12);

  // Generate 6 digit OTP
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const otpHash = await bcrypt.hash(otp, 12);
  const otpExpire = Date.now() + 10 * 60 * 1000; // 10 minutes

  let user = existingUser;
  if (user) {
    // Re-registering unverified account: update credentials and issue fresh OTP
    user.name = name;
    user.passwordHash = passwordHash;
    if (normalizedEmail) user.email = normalizedEmail;
    if (cleanPhone) user.phone = cleanPhone;
    if (location) user.location = location;
    user.otpHash = otpHash;
    user.otpExpire = otpExpire;
    user.isVerified = false;
    await user.save();
  } else {
    user = await User.create({
      name,
      email: normalizedEmail || undefined,
      phone: cleanPhone || undefined,
      passwordHash,
      location: location || null,
      isVerified: false,
      otpHash,
      otpExpire,
    });
  }

  const message = `Your CirculateX account verification OTP is: ${otp}. Valid for 10 minutes.`;
  let deliverySuccess = true;
  let deliveryError = null;

  // Send OTP based on selected channel
  if (isMobileSignup) {
    try {
      await sendSMS({
        phone: user.phone,
        message,
        otp,
      });
    } catch (err) {
      deliverySuccess = false;
      deliveryError = err.message;
      console.error('Failed to send Mobile SMS OTP:', err.message);
    }
  } else {
    // Default to Email OTP
    try {
      await sendEmail({
        email: user.email,
        subject: 'Verify Your CirculateX Account - OTP',
        message,
      });
    } catch (err) {
      deliverySuccess = false;
      deliveryError = err.message;
      console.error('Failed to send Email OTP:', err.message);
    }
  }

  console.log(`\n========================================`);
  console.log(`🔐 [CIRCULATEX REGISTRATION OTP] Method: ${isMobileSignup ? 'MOBILE SMS' : 'EMAIL'}`);
  console.log(`👤 Target: ${isMobileSignup ? `+91 ${user.phone}` : user.email}`);
  console.log(`👉 OTP CODE: ${otp}`);
  console.log(`========================================\n`);

  if (!deliverySuccess && deliveryError && !deliveryError.includes('simulated')) {
    return sendError(res, 500, deliveryError, 'OTP_DELIVERY_FAILED');
  }

  const destination = isMobileSignup ? `+91 ${user.phone}` : user.email;

  return sendSuccess(
    res,
    200,
    {
      requireOtp: true,
      otpChannel: isMobileSignup ? 'sms' : 'email',
      destination,
      identifier: isMobileSignup ? user.phone : user.email,
      email: user.email,
      phone: user.phone,
    },
    `Verification OTP sent to ${destination}. Please verify to activate your account.`
  );
});

/**
 * POST /api/auth/login
 * Verifies credentials and returns tokens.
 * Supports login using either Email OR Phone number!
 */
const login = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return sendError(res, 400, errors.array()[0].msg, 'VALIDATION_ERROR');
  }

  const { email, phone, identifier, password, otpChannel } = req.body;
  const rawIdentifier = (identifier || email || phone || '').trim();

  if (!rawIdentifier) {
    return sendError(res, 400, 'Email or Phone is required', 'VALIDATION_ERROR');
  }

  const cleanDigits = rawIdentifier.replace(/\D/g, '');
  const searchPhone = cleanDigits.length >= 10 ? cleanDigits.slice(-10) : null;
  const searchEmail = rawIdentifier.includes('@') ? rawIdentifier.toLowerCase() : null;

  const queryConditions = [];
  if (searchEmail) queryConditions.push({ email: searchEmail });
  if (searchPhone) queryConditions.push({ phone: searchPhone });
  queryConditions.push({ phone: rawIdentifier });
  queryConditions.push({ email: rawIdentifier.toLowerCase() });

  const user = await User.findOne({ $or: queryConditions }).select('+passwordHash +refreshToken');

  const DUMMY_HASH = '$2b$12$dummy.hash.to.prevent.timing.attack.on.user.enumeration';
  const isMatch = user
    ? await user.comparePassword(password)
    : await bcrypt.compare(password, DUMMY_HASH);

  if (!user || !isMatch) {
    return sendError(res, 401, 'Invalid credentials', 'INVALID_CREDENTIALS');
  }

  // Determine OTP delivery channel
  // If user explicitly chose or if user only has one of phone/email
  let channel = otpChannel;
  if (!channel) {
    channel = searchPhone && user.phone ? 'sms' : 'email';
  }
  if (channel === 'sms' && !user.phone) {
    channel = 'email';
  }
  if (channel === 'email' && !user.email) {
    channel = 'sms';
  }

  // Generate 6 digit OTP
  const otp = Math.floor(100000 + Math.random() * 900000).toString();

  // Hash OTP and set expiry (10 mins)
  user.otpHash = await bcrypt.hash(otp, 12);
  user.otpExpire = Date.now() + 10 * 60 * 1000;
  await user.save();

  const message = `Your CirculateX login OTP is: ${otp}. Valid for 10 minutes.`;

  // Deliver OTP via chosen channel
  if (channel === 'sms') {
    try {
      await sendSMS({
        phone: user.phone,
        message,
        otp,
      });
    } catch (err) {
      console.error('Failed to send Mobile SMS OTP:', err.message);
      return sendError(res, 500, err.message || 'Failed to deliver SMS OTP', 'SMS_FAILED');
    }
  } else {
    try {
      await sendEmail({
        email: user.email,
        subject: 'Your Login OTP - CirculateX',
        message
      });
    } catch (err) {
      console.error('Failed to send Email OTP:', err.message);
      return sendError(res, 500, 'Failed to send email OTP', 'EMAIL_FAILED');
    }
  }

  console.log(`\n========================================`);
  console.log(`🔐 [CIRCULATEX LOGIN OTP] Channel: ${channel.toUpperCase()} | User ID: ${user._id}`);
  console.log(`👤 Target: ${channel === 'sms' ? `+91 ${user.phone}` : user.email}`);
  console.log(`👉 OTP CODE: ${otp}`);
  console.log(`========================================\n`);

  const destination = channel === 'sms' ? `+91 ${user.phone}` : user.email;

  return sendSuccess(
    res,
    200,
    {
      requireOtp: true,
      otpChannel: channel,
      destination,
      identifier: channel === 'sms' ? user.phone : user.email,
      email: user.email,
      phone: user.phone,
    },
    `OTP sent to ${destination}. Please verify to login.`
  );
});

/**
 * POST /api/auth/verify-otp
 * Verifies the OTP and issues access/refresh tokens.
 */
const verifyOtpLogin = asyncHandler(async (req, res) => {
  const { email, phone, identifier, otp } = req.body;
  const rawIdentifier = (identifier || email || phone || '').trim();

  if (!rawIdentifier || !otp) {
    return sendError(res, 400, 'Email/Phone and OTP are required', 'VALIDATION_ERROR');
  }

  const cleanDigits = rawIdentifier.replace(/\D/g, '');
  const searchPhone = cleanDigits.length >= 10 ? cleanDigits.slice(-10) : null;
  const searchEmail = rawIdentifier.includes('@') ? rawIdentifier.toLowerCase() : null;

  const queryConditions = [];
  if (searchEmail) queryConditions.push({ email: searchEmail });
  if (searchPhone) queryConditions.push({ phone: searchPhone });
  queryConditions.push({ phone: rawIdentifier });
  queryConditions.push({ email: rawIdentifier.toLowerCase() });

  const user = await User.findOne({ $or: queryConditions }).select('+otpHash +otpExpire');

  if (!user) {
    return sendError(res, 400, 'User not found', 'INVALID_CREDENTIALS');
  }

  if (!user.otpHash || !user.otpExpire || Date.now() > user.otpExpire) {
    return sendError(res, 400, 'OTP is invalid or has expired', 'OTP_EXPIRED');
  }

  const isMatch = await bcrypt.compare(otp, user.otpHash);
  if (!isMatch) {
    return sendError(res, 400, 'Invalid OTP', 'INVALID_OTP');
  }

  // OTP verified, clear it out and mark account as verified
  user.otpHash = null;
  user.otpExpire = null;
  user.isVerified = true;

  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id);

  // Update stored refresh token hash
  user.refreshToken = await bcrypt.hash(refreshToken, 8);
  await user.save();

  setRefreshCookie(res, refreshToken);

  return sendSuccess(
    res,
    200,
    { accessToken, user: user.toSafeObject() },
    'Logged in successfully'
  );
});

/**
 * GET /api/auth/me
 * Returns the currently authenticated user's profile.
 * req.user is already set by the protect middleware.
 */
const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, 200, req.user.toSafeObject());
});

/**
 * POST /api/auth/refresh
 * Uses the refresh token cookie to issue a new access token.
 * This is called silently by the frontend when the access token expires.
 */
const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken;

  if (!token) {
    return sendError(res, 401, 'Refresh token not provided', 'NO_REFRESH_TOKEN');
  }

  // Verify the refresh token
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
  } catch {
    return sendError(res, 401, 'Invalid or expired refresh token', 'INVALID_REFRESH_TOKEN');
  }

  // Find the user and check their stored refresh token hash
  const user = await User.findById(decoded.userId).select('+refreshToken');

  if (!user || !user.refreshToken) {
    return sendError(res, 401, 'Session expired, please log in again', 'SESSION_EXPIRED');
  }

  // Verify that the cookie token matches the stored hash
  // This check ensures logout invalidates old refresh tokens
  const isValidRefresh = await bcrypt.compare(token, user.refreshToken);
  if (!isValidRefresh) {
    return sendError(res, 401, 'Invalid refresh token', 'INVALID_REFRESH_TOKEN');
  }

  // Issue a new access token
  const newAccessToken = generateAccessToken(user._id);

  return sendSuccess(res, 200, { accessToken: newAccessToken });
});

/**
 * POST /api/auth/logout
 * Clears the refresh token cookie and invalidates the stored token.
 * After this, the refresh token is useless even if it was stolen.
 */
const logout = asyncHandler(async (req, res) => {
  // Clear the refresh token from DB
  await User.findByIdAndUpdate(req.user._id, { refreshToken: null });

  // Clear the cookie
  res.clearCookie('refreshToken', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
  });

  return sendSuccess(res, 200, null, 'Logged out successfully');
});

module.exports = { register, login, verifyOtpLogin, getMe, refresh, logout };
