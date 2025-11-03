import express from 'express';
import * as reviewController from '../controllers/reviewController.js';
import { authenticate } from '../middlewares/auth.js';
import { celebrate, Joi } from 'celebrate';

const router = express.Router();

// All review routes require authentication
router.use(authenticate);

// Validation schemas
const createReviewValidation = celebrate({
  body: Joi.object({
    batchId: Joi.string().required(),
    rating: Joi.number().integer().min(1).max(5).required(),
    comment: Joi.string().max(1000).optional(),
    emoji: Joi.string().optional(),
  }),
});

// Routes
router.post('/', createReviewValidation, reviewController.createReview);
router.get('/batch/:batchId', reviewController.getBatchReviews);
router.get('/user/:userId', reviewController.getUserReviews);
router.delete('/:reviewId', reviewController.deleteReview);

export default router;

