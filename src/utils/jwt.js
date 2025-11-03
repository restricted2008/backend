import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import logger from './logger.js';

const algorithm = process.env.JWT_ALGORITHM || 'HS256';
const accessTokenTTL = process.env.ACCESS_TOKEN_TTL || '15m';
const refreshTokenTTL = process.env.REFRESH_TOKEN_TTL || '7d';

let privateKey, publicKey, secret;

// Initialize JWT keys
if (algorithm === 'RS256') {
  try {
    privateKey = process.env.JWT_PRIVATE_KEY?.replace(/\\n/g, '\n');
    publicKey = process.env.JWT_PUBLIC_KEY?.replace(/\\n/g, '\n');
    if (!privateKey || !publicKey) {
      logger.warn('RS256 keys not provided, falling back to HS256');
      algorithm = 'HS256';
      secret = process.env.JWT_SECRET || crypto.randomBytes(64).toString('hex');
    }
  } catch (error) {
    logger.warn('Error loading RS256 keys, falling back to HS256:', error);
    algorithm = 'HS256';
    secret = process.env.JWT_SECRET || crypto.randomBytes(64).toString('hex');
  }
} else {
  secret = process.env.JWT_SECRET || crypto.randomBytes(64).toString('hex');
  if (!process.env.JWT_SECRET) {
    logger.warn('JWT_SECRET not set, using generated secret (not recommended for production)');
  }
}

export const generateAccessToken = (payload) => {
  const options = {
    expiresIn: accessTokenTTL,
    issuer: 'krishiraksha-backend',
    audience: 'krishiraksha-frontend',
  };

  if (algorithm === 'RS256') {
    return jwt.sign(payload, privateKey, { ...options, algorithm });
  }
  return jwt.sign(payload, secret, { ...options, algorithm });
};

export const generateRefreshToken = () => {
  return crypto.randomBytes(64).toString('hex');
};

export const verifyToken = (token) => {
  try {
    if (algorithm === 'RS256') {
      return jwt.verify(token, publicKey, {
        algorithms: [algorithm],
        issuer: 'krishiraksha-backend',
        audience: 'krishiraksha-frontend',
      });
    }
    return jwt.verify(token, secret, {
      algorithms: [algorithm],
      issuer: 'krishiraksha-backend',
      audience: 'krishiraksha-frontend',
    });
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw new Error('Token expired');
    }
    if (error.name === 'JsonWebTokenError') {
      throw new Error('Invalid token');
    }
    throw error;
  }
};

export const decodeToken = (token) => {
  return jwt.decode(token);
};

