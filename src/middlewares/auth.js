import { verifyToken } from '../utils/jwt.js';
import { verifyAuth0Token, isAuth0Configured } from '../utils/auth0.js';
import User from '../models/User.js';
import { getRedis } from '../config/redis.js';
import { unauthorizedResponse, forbiddenResponse } from '../utils/response.js';
import logger from '../utils/logger.js';

/**
 * Find or create user from Auth0 token
 */
const findOrCreateUserFromAuth0 = async (auth0Payload) => {
  const { sub, email, phone_number, name, nickname } = auth0Payload;
  
  // Try to find user by Auth0 sub or email/phone
  let user = await User.findOne({ 
    $or: [
      { 'auth0.sub': sub },
      { email },
      { phone: phone_number },
    ]
  });

  if (!user) {
    // Create new user from Auth0 data
    user = await User.create({
      name: name || nickname || email || 'User',
      phone: phone_number || `+${sub}`,
      email: email,
      passwordHash: 'auth0-user', // Placeholder - Auth0 users don't have passwords
      roles: auth0Payload['https://krishiraksha.com/roles'] || ['consumer'],
      auth0: {
        sub,
        email,
        email_verified: auth0Payload.email_verified,
      },
      wallet: {
        address: auth0Payload['https://krishiraksha.com/wallet_address'],
      },
    });
    logger.info(`Created new user from Auth0: ${sub}`);
  } else {
    // Update Auth0 info if needed
    if (!user.auth0) {
      user.auth0 = {
        sub,
        email: email || user.email,
        email_verified: auth0Payload.email_verified,
      };
      await user.save();
    }
  }

  return user;
};

export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return unauthorizedResponse(res, req.t?.('AUTHORIZATION_REQUIRED') || 'Authorization token required', req);
    }

    const token = authHeader.substring(7);
    
    let decoded;
    let isAuth0Token = false;

    // Try Auth0 first if configured, then fallback to local JWT
    if (isAuth0Configured()) {
      try {
        decoded = await verifyAuth0Token(token);
        isAuth0Token = true;
      } catch (auth0Error) {
        // If Auth0 verification fails, try local JWT
        logger.debug('Auth0 verification failed, trying local JWT:', auth0Error.message);
        try {
          decoded = verifyToken(token);
          isAuth0Token = false;
        } catch (localError) {
          return unauthorizedResponse(res, req.t?.('INVALID_TOKEN') || 'Invalid token', req);
        }
      }
    } else {
      // Use local JWT verification
      try {
        decoded = verifyToken(token);
      } catch (error) {
        return unauthorizedResponse(res, req.t?.('INVALID_TOKEN') || error.message || 'Invalid token', req);
      }
    }

    // Handle Auth0 token
    if (isAuth0Token && decoded.sub) {
      const user = await findOrCreateUserFromAuth0(decoded);
      
      if (user.blacklisted) {
        return forbiddenResponse(res, req.t?.('USER_BLACKLISTED') || 'User is blacklisted', req);
      }

      req.user = user;
      req.userId = user._id.toString();
      req.auth0 = decoded;
      next();
      return;
    }

    // Handle local JWT token
    // Check token revocation in Redis
    const redis = getRedis();
    if (redis) {
      const revoked = await redis.get(`token:revoked:${decoded.userId}`);
      if (revoked) {
        return unauthorizedResponse(res, req.t?.('TOKEN_REVOKED') || 'Token has been revoked', req);
      }
    }

    // Fetch user
    const user = await User.findById(decoded.userId).select('-passwordHash');
    if (!user) {
      return unauthorizedResponse(res, req.t?.('USER_NOT_FOUND') || 'User not found', req);
    }

    if (user.blacklisted) {
      return forbiddenResponse(res, req.t?.('USER_BLACKLISTED') || 'User is blacklisted', req);
    }

    req.user = user;
    req.userId = user._id.toString();
    next();
  } catch (error) {
    logger.error('Authentication error:', error);
    return unauthorizedResponse(res, req.t?.('AUTH_ERROR') || 'Authentication failed', req);
  }
};

export const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return unauthorizedResponse(res, req.t?.('UNAUTHORIZED') || 'Unauthorized', req);
    }

    const userRoles = req.user.roles || [];
    const hasRole = allowedRoles.some(role => userRoles.includes(role));

    if (!hasRole) {
      const t = req.t || ((key) => key);
      const message = `${t('FORBIDDEN')}. Required roles: ${allowedRoles.join(', ')}`;
      return forbiddenResponse(res, message, req);
    }

    next();
  };
};

export const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      try {
        const decoded = verifyToken(token);
        const user = await User.findById(decoded.userId).select('-passwordHash');
        if (user && !user.blacklisted) {
          req.user = user;
          req.userId = user._id.toString();
        }
      } catch (error) {
        // Silent fail for optional auth
      }
    }
    next();
  } catch (error) {
    // Silent fail for optional auth
    next();
  }
};

