import { successResponse, errorResponse } from '../utils/response.js';
import * as authService from '../services/authService.js';
import logger from '../utils/logger.js';

export const register = async (req, res) => {
  try {
    const result = await authService.registerUser(req.body);
    return successResponse(res, result, 'User registered successfully', 'REGISTER_SUCCESS', 201);
  } catch (error) {
    logger.error('Registration error:', error);
    if (error.message === 'Phone number already registered') {
      return errorResponse(res, error.message, 'DUPLICATE_PHONE', 409);
    }
    return errorResponse(res, error.message || 'Registration failed', 'REGISTER_ERROR', 400);
  }
};

export const login = async (req, res) => {
  try {
    const { phone, password } = req.body;
    const result = await authService.loginUser(phone, password);
    return successResponse(res, result, 'Login successful', 'LOGIN_SUCCESS');
  } catch (error) {
    logger.error('Login error:', error);
    return errorResponse(res, error.message || 'Invalid credentials', 'LOGIN_ERROR', 401);
  }
};

export const verifyOTP = async (req, res) => {
  try {
    // OTP verification logic - placeholder for now
    // In production, integrate with SMS provider (Twilio, AWS SNS, etc.)
    const { phone, otp } = req.body;
    
    // Placeholder - implement actual OTP verification
    return successResponse(res, { verified: true }, 'OTP verified successfully', 'OTP_VERIFIED');
  } catch (error) {
    logger.error('OTP verification error:', error);
    return errorResponse(res, error.message || 'OTP verification failed', 'OTP_ERROR', 400);
  }
};

export const refreshToken = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    const userId = req.userId || req.user?._id?.toString();
    
    if (!userId) {
      return errorResponse(res, 'User not authenticated', 'AUTH_ERROR', 401);
    }

    const result = await authService.refreshAccessToken(userId, refreshToken);
    return successResponse(res, result, 'Token refreshed successfully', 'TOKEN_REFRESHED');
  } catch (error) {
    logger.error('Token refresh error:', error);
    return errorResponse(res, error.message || 'Token refresh failed', 'REFRESH_ERROR', 401);
  }
};

export const logout = async (req, res) => {
  try {
    const userId = req.userId || req.user?._id?.toString();
    const { refreshToken } = req.body;
    
    await authService.logoutUser(userId, refreshToken);
    return successResponse(res, null, 'Logged out successfully', 'LOGOUT_SUCCESS');
  } catch (error) {
    logger.error('Logout error:', error);
    return errorResponse(res, error.message || 'Logout failed', 'LOGOUT_ERROR', 400);
  }
};

