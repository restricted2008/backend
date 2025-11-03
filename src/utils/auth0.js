/**
 * Auth0 JWT Verification
 * 
 * Handles Auth0 JWT token verification using JWKS (JSON Web Key Set)
 */

import jwt from 'jsonwebtoken';
import jwksClient from 'jwks-rsa';
import logger from './logger.js';

const auth0Domain = process.env.AUTH0_DOMAIN;
const auth0Audience = process.env.AUTH0_AUDIENCE || process.env.AUTH0_CLIENT_ID;

// Initialize JWKS client
const client = jwksClient({
  jwksUri: `https://${auth0Domain}/.well-known/jwks.json`,
  cache: true,
  cacheMaxAge: 86400000, // 24 hours
  rateLimit: true,
  jwksRequestsPerMinute: 5,
});

/**
 * Get signing key for JWT verification
 */
function getKey(header, callback) {
  client.getSigningKey(header.kid, (err, key) => {
    if (err) {
      logger.error('Error getting signing key:', err);
      return callback(err);
    }
    const signingKey = key.getPublicKey();
    callback(null, signingKey);
  });
}

/**
 * Verify Auth0 JWT token
 */
export const verifyAuth0Token = (token) => {
  return new Promise((resolve, reject) => {
    if (!auth0Domain) {
      return reject(new Error('AUTH0_DOMAIN not configured'));
    }

    const options = {
      audience: auth0Audience,
      issuer: `https://${auth0Domain}/`,
      algorithms: ['RS256'],
    };

    jwt.verify(token, getKey, options, (err, decoded) => {
      if (err) {
        if (err.name === 'TokenExpiredError') {
          return reject(new Error('Token expired'));
        }
        if (err.name === 'JsonWebTokenError') {
          return reject(new Error('Invalid token'));
        }
        return reject(err);
      }
      resolve(decoded);
    });
  });
};

/**
 * Decode Auth0 token (without verification)
 */
export const decodeAuth0Token = (token) => {
  return jwt.decode(token);
};

/**
 * Check if Auth0 is configured
 */
export const isAuth0Configured = () => {
  return !!auth0Domain;
};

