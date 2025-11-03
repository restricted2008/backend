/**
 * Mock/Storybook Data Controller
 * Provides demo/mock data for frontend development even when DB is empty
 */

import { successResponse } from '../utils/response.js';
import Batch from '../models/Batch.js';
import User from '../models/User.js';
import Review from '../models/Review.js';
import logger from '../utils/logger.js';

/**
 * Get mock data for Storybook/frontend development
 * GET /api/v1/mock/data
 */
export const getMockData = async (req, res) => {
  try {
    // Try to get real data first, fallback to mock if empty
    const [realBatches, realUsers, realReviews] = await Promise.all([
      Batch.find().limit(10).lean(),
      User.find().limit(10).select('-passwordHash').lean(),
      Review.find().limit(10).lean(),
    ]);

    // If we have real data, return it
    if (realBatches.length > 0 || realUsers.length > 0) {
      return successResponse(
        res,
        {
          batches: realBatches,
          users: realUsers,
          reviews: realReviews,
          source: 'database',
        },
        req.t?.('SUCCESS') || 'Data retrieved successfully',
        'SUCCESS',
        200,
        req
      );
    }

    // Generate mock data
    const mockBatches = generateMockBatches();
    const mockUsers = generateMockUsers();
    const mockReviews = generateMockReviews();

    logger.info('Returning mock data for Storybook/frontend development');

    return successResponse(
      res,
      {
        batches: mockBatches,
        users: mockUsers,
        reviews: mockReviews,
        source: 'mock',
        note: 'Database is empty. This is mock data for development.',
      },
      req.t?.('SUCCESS') || 'Mock data retrieved successfully',
      'SUCCESS',
      200,
      req
    );
  } catch (error) {
    logger.error('Get mock data error:', error);
    // Even on error, return mock data for development
    return successResponse(
      res,
      {
        batches: generateMockBatches(),
        users: generateMockUsers(),
        reviews: generateMockReviews(),
        source: 'mock',
        error: error.message,
      },
      req.t?.('SUCCESS') || 'Mock data retrieved (fallback)',
      'SUCCESS',
      200,
      req
    );
  }
};

function generateMockBatches() {
  const produceTypes = ['wheat', 'rice', 'tomato', 'potato', 'onion', 'pulses'];
  const statuses = ['registered', 'in_transit', 'stored', 'inspected', 'sold'];
  
  return Array.from({ length: 10 }, (_, i) => ({
    id: `mock-batch-${i + 1}`,
    batchId: `MOCK-BATCH-${String(i + 1).padStart(3, '0')}`,
    produceType: produceTypes[i % produceTypes.length],
    variety: `Variety ${i + 1}`,
    grade: ['A', 'B', 'A+'][i % 3],
    quantity: [100, 250, 500, 750, 1000][i % 5],
    unit: 'kg',
    status: statuses[i % statuses.length],
    harvestDate: new Date(Date.now() - i * 5 * 24 * 60 * 60 * 1000).toISOString(),
    location: {
      lat: 28.6139 + (Math.random() - 0.5) * 0.1,
      lng: 77.2090 + (Math.random() - 0.5) * 0.1,
      address: `Mock Location ${i + 1}`,
    },
    scanCount: Math.floor(Math.random() * 10),
    metadata: {
      averageRating: (3.5 + Math.random() * 1.5).toFixed(2),
      reviewCount: Math.floor(Math.random() * 5),
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }));
}

function generateMockUsers() {
  const roles = ['farmer', 'distributor', 'retailer', 'consumer'];
  const names = [
    'Ram Singh', 'Priya Sharma', 'Amit Patel', 'Rajesh Kumar',
    'Mohammed Ali', 'Sunita Devi', 'Krishna Reddy', 'Anita Joshi',
  ];
  
  return Array.from({ length: 8 }, (_, i) => ({
    id: `mock-user-${i + 1}`,
    name: names[i % names.length],
    phone: `+9112345678${String(i).padStart(2, '0')}`,
    email: `mock${i + 1}@demo.krishiraksha.com`,
    roles: [roles[i % roles.length]],
    profile: {
      village: `Village ${i + 1}`,
      language: ['en', 'hi', 'te', 'ta'][i % 4],
    },
    kyc: {
      status: i < 6 ? 'verified' : 'pending',
    },
    wallet: {
      balance: Math.floor(Math.random() * 10000),
    },
    createdAt: new Date().toISOString(),
  }));
}

function generateMockReviews() {
  const comments = [
    'Great quality produce!', 'Fresh and delicious', 'Good value for money',
    'Excellent quality', 'Satisfied with purchase', 'Highly recommended',
  ];
  
  return Array.from({ length: 10 }, (_, i) => ({
    id: `mock-review-${i + 1}`,
    batchId: `mock-batch-${(i % 5) + 1}`,
    userId: `mock-user-${(i % 3) + 1}`,
    userName: `User ${(i % 3) + 1}`,
    rating: [4, 5, 4, 3, 5, 4, 5, 3, 4, 5][i],
    comment: comments[i % comments.length],
    emoji: ['👍', '⭐', '👍', '😐', '⭐'][i % 5],
    createdAt: new Date().toISOString(),
  }));
}

