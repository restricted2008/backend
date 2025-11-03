import rateLimit from 'express-rate-limit';
import { getRedis } from '../config/redis.js';

const windowMs = parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10); // 15 minutes
const max = parseInt(process.env.RATE_LIMIT_MAX || '100', 10);

const defaultLimiter = rateLimit({
  windowMs,
  max,
  message: {
    success: false,
    code: 'RATE_LIMIT_EXCEEDED',
    message: 'Too many requests, please try again later',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Stricter limiter for auth endpoints
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 requests per window
  message: {
    success: false,
    code: 'AUTH_RATE_LIMIT',
    message: 'Too many authentication attempts, please try again later',
  },
  skipSuccessfulRequests: true,
});

// Stricter limiter for scan endpoints
export const scanLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: parseInt(process.env.SCAN_RATE_LIMIT_PER_HOUR || '100', 10),
  message: {
    success: false,
    code: 'SCAN_RATE_LIMIT',
    message: 'Too many scan requests, please try again later',
  },
});

export default defaultLimiter;

