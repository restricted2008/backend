import logger from '../utils/logger.js';
import { errorResponse, validationErrorResponse } from '../utils/response.js';
import mongoose from 'mongoose';

export const errorHandler = (err, req, res, next) => {
  // Never leak internal details in production
  const isDevelopment = process.env.NODE_ENV === 'development';
  
  logger.error('Error:', {
    message: err.message,
    stack: isDevelopment ? err.stack : undefined,
    url: req.url,
    method: req.method,
    userId: req.userId || 'anonymous',
  });

  // Attach request to response for i18n
  res.req = req;

  // Mongoose validation error
  if (err instanceof mongoose.Error.ValidationError) {
    const errors = Object.values(err.errors).map(e => ({
      field: e.path,
      message: e.message,
      ariaLabel: `Field ${e.path}: ${e.message}`,
    }));
    return validationErrorResponse(res, errors, req);
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern)[0];
    const t = req?.t || ((key) => key);
    const message = t('DUPLICATE_ERROR');
    return errorResponse(
      res,
      `${field} ${message}`,
      'DUPLICATE_ERROR',
      409,
      { field, ariaLabel: `Duplicate entry for field: ${field}` },
      req
    );
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    const t = req?.t || ((key) => key);
    return errorResponse(
      res,
      t('INVALID_TOKEN'),
      'AUTH_ERROR',
      401,
      null,
      req
    );
  }

  // Default error - never leak stack traces or internal details
  const statusCode = err.statusCode || 500;
  const t = req?.t || ((key) => key);
  const message = isDevelopment 
    ? err.message 
    : (err.message && !err.message.includes('stack')) 
      ? err.message 
      : t('INTERNAL_ERROR');
  
  // Don't expose internal error codes
  const code = statusCode === 500 ? 'INTERNAL_ERROR' : (err.code || 'ERROR');
  
  return errorResponse(res, message, code, statusCode, null, req);
};

export const notFoundHandler = (req, res) => {
  const t = req?.t || ((key) => key);
  return res.status(404).json({
    success: false,
    code: 'NOT_FOUND',
    message: t('NOT_FOUND'),
    ariaLabel: `Route ${req.method} ${req.path} not found`,
    role: 'alert',
    lang: req?.lang || 'en',
  });
};

