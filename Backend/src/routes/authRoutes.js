/**
 * routes/authRoutes.js
 *
 * WHY ROUTES ARE SEPARATE FROM CONTROLLERS:
 * Routes define the "contract": URL path + HTTP method + middleware chain.
 * Controllers define the "behavior": what happens for that contract.
 * Separating them means you can read this file and know every auth endpoint
 * without understanding the business logic.
 *
 * express-validator rules are defined inline here (as middleware arrays)
 * so the validation intent is visible at the route level.
 */

const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// ── Validation Middleware ─────────────────────────────────────────────────────

const registerValidation = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required')
    .isLength({ min: 2, max: 50 }).withMessage('Name must be 2-50 characters'),
  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    .matches(/[A-Z]/).withMessage('Password must contain at least one uppercase letter')
    .matches(/[0-9]/).withMessage('Password must contain at least one number'),
  body().custom((body) => {
    const isMobile = body.signupMethod === 'mobile' || body.otpChannel === 'sms';
    if (isMobile) {
      const cleanPhone = (body.phone || '').replace(/\D/g, '');
      if (cleanPhone.length < 10) {
        throw new Error('A valid 10-digit mobile number is required for Mobile signup');
      }
    } else {
      if (!body.email || !/^\S+@\S+\.\S+$/.test(body.email)) {
        throw new Error('A valid email address is required for Email signup');
      }
    }
    return true;
  }),
];

const loginValidation = [
  body('password').notEmpty().withMessage('Password is required'),
  body().custom((body) => {
    if (!body.email && !body.phone && !body.identifier) {
      throw new Error('Please enter either your Email address or Phone number');
    }
    return true;
  }),
];

// ── Routes ────────────────────────────────────────────────────────────────────

router.post('/register', registerValidation, authController.register);
router.post('/login', loginValidation, authController.login);
router.post('/verify-otp', authController.verifyOtpLogin);
router.get('/me', protect, authController.getMe);
router.patch('/profile', protect, authController.updateProfile);
router.post('/refresh', authController.refresh);
router.post('/logout', protect, authController.logout);

module.exports = router;
