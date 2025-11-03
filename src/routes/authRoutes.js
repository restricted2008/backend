import express from 'express';
import * as authController from '../controllers/authController.js';
import { authenticate } from '../middlewares/auth.js';
import { authLimiter } from '../middlewares/rateLimiter.js';
import {
  registerValidation,
  loginValidation,
  refreshTokenValidation,
} from '../middlewares/validator.js';

const router = express.Router();

router.post('/register', authLimiter, registerValidation, authController.register);
router.post('/login', authLimiter, loginValidation, authController.login);
router.post('/verify-otp', authLimiter, authController.verifyOTP);
router.post('/token/refresh', authenticate, refreshTokenValidation, authController.refreshToken);
router.post('/logout', authenticate, authController.logout);

export default router;

