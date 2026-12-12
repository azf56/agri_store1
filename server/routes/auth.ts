import { Router } from 'express';
import {
  loginRateLimiter,
  registerRateLimiter,
  otpSendRateLimiter,
  otpVerifyRateLimiter,
} from '../middleware/rateLimiter.js';
import * as authController from '../controllers/authController.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';
import { validate, registerUserSchema, loginUserSchema, updateProfileSchema } from '../middleware/validator.js';

const router = Router();

// 1. POST /api/auth/register - Register new user (rate limited)
router.post('/register', registerRateLimiter, validate(registerUserSchema), authController.register);

// 2. POST /api/auth/login - Login user with password (rate limited)
router.post('/login', loginRateLimiter, validate(loginUserSchema), authController.login);

// 3. POST /api/auth/otp/send - Send OTP SMS to farmer mobile (dedicated rate limit)
router.post('/otp/send', otpSendRateLimiter, authController.sendOtp);

// 4. POST /api/auth/otp/verify - Verify OTP and login/register farmer (dedicated rate limit)
router.post('/otp/verify', otpVerifyRateLimiter, authController.verifyOtp);



// 3. GET /api/auth/me - Get current user profile (Requires Authorization: Bearer <token>)
router.get('/me', authenticateToken, authController.getMe);

// 4. PUT /api/auth/profile - Update user profile in MySQL (Requires Authorization: Bearer <token>)
router.put('/profile', authenticateToken, validate(updateProfileSchema), authController.updateProfile);

// 5. GET /api/auth/users - Protected Admin endpoint to view user list in database
router.get('/users', authenticateToken, requireAdmin, authController.listUsers);

export default router;
