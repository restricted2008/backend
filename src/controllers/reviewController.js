import Review from '../models/Review.js';
import Batch from '../models/Batch.js';
import { successResponse, errorResponse, notFoundResponse, validationErrorResponse } from '../utils/response.js';
import logger from '../utils/logger.js';

/**
 * Create or update a review for a batch
 * POST /api/v1/reviews
 */
export const createReview = async (req, res) => {
  try {
    const { batchId, rating, comment, emoji } = req.body;
    const userId = req.userId;
    const userName = req.user.name;

    // Check if batch exists
    const batch = await Batch.findById(batchId);
    if (!batch) {
      return notFoundResponse(res, req.t?.('BATCH_NOT_FOUND') || 'Batch not found', req);
    }

    // Check if user has already reviewed this batch
    const existingReview = await Review.findOne({ batchId, userId });
    
    if (existingReview) {
      // Update existing review
      existingReview.rating = rating;
      existingReview.comment = comment;
      existingReview.emoji = emoji;
      await existingReview.save();
      
      // Update batch rating aggregate
      await updateBatchRating(batchId);
      
      return successResponse(
        res,
        existingReview,
        req.t?.('REVIEW_UPDATED') || 'Review updated successfully',
        'REVIEW_UPDATED',
        200,
        req
      );
    }

    // Create new review
    const review = new Review({
      batchId,
      userId,
      userName,
      rating,
      comment,
      emoji,
    });
    await review.save();

    // Update batch rating aggregate
    await updateBatchRating(batchId);

    return successResponse(
      res,
      review,
      req.t?.('REVIEW_SUBMITTED') || 'Review submitted successfully',
      'REVIEW_SUBMITTED',
      201,
      req
    );
  } catch (error) {
    logger.error('Create review error:', error);
    return errorResponse(
      res,
      req.t?.('ERROR') || 'Failed to create review',
      'REVIEW_ERROR',
      500,
      null,
      req
    );
  }
};

/**
 * Get reviews for a batch
 * GET /api/v1/reviews/batch/:batchId
 */
export const getBatchReviews = async (req, res) => {
  try {
    const { batchId } = req.params;
    const { page = 1, limit = 20 } = req.query;

    const reviews = await Review.find({ batchId })
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec();

    const total = await Review.countDocuments({ batchId });

    return successResponse(
      res,
      {
        reviews,
        pagination: {
          page: parseInt(page, 10),
          limit: parseInt(limit, 10),
          total,
          pages: Math.ceil(total / limit),
        },
      },
      req.t?.('SUCCESS') || 'Reviews retrieved successfully',
      'SUCCESS',
      200,
      req
    );
  } catch (error) {
    logger.error('Get batch reviews error:', error);
    return errorResponse(
      res,
      req.t?.('ERROR') || 'Failed to retrieve reviews',
      'REVIEW_ERROR',
      500,
      null,
      req
    );
  }
};

/**
 * Get user's reviews
 * GET /api/v1/reviews/user/:userId
 */
export const getUserReviews = async (req, res) => {
  try {
    const { userId } = req.params;
    const requestingUserId = req.userId;

    // Users can only see their own reviews unless admin
    const isAdmin = req.user?.roles?.includes('admin');
    if (userId !== requestingUserId && !isAdmin) {
      return errorResponse(
        res,
        req.t?.('FORBIDDEN') || 'Access denied',
        'FORBIDDEN',
        403,
        null,
        req
      );
    }

    const reviews = await Review.find({ userId }).sort({ createdAt: -1 }).exec();

    return successResponse(
      res,
      { reviews },
      req.t?.('SUCCESS') || 'Reviews retrieved successfully',
      'SUCCESS',
      200,
      req
    );
  } catch (error) {
    logger.error('Get user reviews error:', error);
    return errorResponse(
      res,
      req.t?.('ERROR') || 'Failed to retrieve reviews',
      'REVIEW_ERROR',
      500,
      null,
      req
    );
  }
};

/**
 * Delete a review (only by owner or admin)
 * DELETE /api/v1/reviews/:reviewId
 */
export const deleteReview = async (req, res) => {
  try {
    const { reviewId } = req.params;
    const userId = req.userId;
    const isAdmin = req.user?.roles?.includes('admin');

    const review = await Review.findById(reviewId);
    if (!review) {
      return notFoundResponse(res, req.t?.('REVIEW_NOT_FOUND') || 'Review not found', req);
    }

    // Check permissions
    if (review.userId.toString() !== userId && !isAdmin) {
      return errorResponse(
        res,
        req.t?.('FORBIDDEN') || 'Access denied',
        'FORBIDDEN',
        403,
        null,
        req
      );
    }

    await review.deleteOne();
    
    // Update batch rating aggregate
    await updateBatchRating(review.batchId);

    return successResponse(
      res,
      null,
      req.t?.('REVIEW_DELETED') || 'Review deleted successfully',
      'REVIEW_DELETED',
      200,
      req
    );
  } catch (error) {
    logger.error('Delete review error:', error);
    return errorResponse(
      res,
      req.t?.('ERROR') || 'Failed to delete review',
      'REVIEW_ERROR',
      500,
      null,
      req
    );
  }
};

/**
 * Update batch rating aggregate
 */
async function updateBatchRating(batchId) {
  try {
    const reviews = await Review.find({ batchId });
    if (reviews.length === 0) {
      await Batch.findByIdAndUpdate(batchId, {
        $unset: { 'metadata.averageRating': 1, 'metadata.reviewCount': 1 },
      });
      return;
    }

    const totalRating = reviews.reduce((sum, r) => sum + r.rating, 0);
    const averageRating = totalRating / reviews.length;

    await Batch.findByIdAndUpdate(batchId, {
      $set: {
        'metadata.averageRating': parseFloat(averageRating.toFixed(2)),
        'metadata.reviewCount': reviews.length,
      },
    });
  } catch (error) {
    logger.error('Update batch rating error:', error);
  }
}

