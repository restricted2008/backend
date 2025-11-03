import User from '../models/User.js';
import { generateAccessToken, generateRefreshToken } from '../utils/jwt.js';
import { getRedis } from '../config/redis.js';
import logger from '../utils/logger.js';

const refreshTokenTTL = parseInt(process.env.REFRESH_TOKEN_TTL?.replace('d', '') || '7', 10) * 24 * 60 * 60;

export const registerUser = async (userData) => {
  const { name, phone, email, password, role, language, fpoId } = userData;

  // Check if user exists
  const existingUser = await User.findOne({ phone });
  if (existingUser) {
    throw new Error('Phone number already registered');
  }

  // Hash password
  const passwordHash = await User.hashPassword(password);

  // Create user
  const user = await User.create({
    name,
    phone,
    email,
    passwordHash,
    roles: [role],
    profile: {
      language: language || 'en',
      fpoId,
    },
  });

  // Generate tokens
  const accessToken = generateAccessToken({ userId: user._id.toString(), roles: user.roles });
  const refreshToken = generateRefreshToken();

  // Store refresh token in Redis
  const redis = getRedis();
  if (redis) {
    await redis.setEx(`refresh:${user._id}`, refreshTokenTTL, refreshToken);
  }

  return {
    user: user.toJSON(),
    accessToken,
    refreshToken,
  };
};

export const loginUser = async (phone, password) => {
  const user = await User.findOne({ phone }).select('+passwordHash');
  
  if (!user) {
    throw new Error('Invalid credentials');
  }

  if (user.blacklisted) {
    throw new Error('User is blacklisted');
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new Error('Invalid credentials');
  }

  const accessToken = generateAccessToken({ userId: user._id.toString(), roles: user.roles });
  const refreshToken = generateRefreshToken();

  // Store refresh token
  const redis = getRedis();
  if (redis) {
    await redis.setEx(`refresh:${user._id}`, refreshTokenTTL, refreshToken);
  }

  return {
    user: user.toJSON(),
    accessToken,
    refreshToken,
  };
};

export const refreshAccessToken = async (userId, refreshToken) => {
  const redis = getRedis();
  if (redis) {
    const storedToken = await redis.get(`refresh:${userId}`);
    if (!storedToken || storedToken !== refreshToken) {
      throw new Error('Invalid refresh token');
    }
  }

  const user = await User.findById(userId);
  if (!user || user.blacklisted) {
    throw new Error('User not found or blacklisted');
  }

  const accessToken = generateAccessToken({ userId: user._id.toString(), roles: user.roles });
  return { accessToken };
};

export const logoutUser = async (userId, refreshToken) => {
  const redis = getRedis();
  if (redis && refreshToken) {
    // Remove refresh token
    await redis.del(`refresh:${userId}`);
    
    // Add access token to revocation list (optional, if you have it)
    // For now, we'll just remove refresh token
  }

  return { message: 'Logged out successfully' };
};

