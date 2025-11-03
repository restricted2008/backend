import express from 'express';
import * as fraudController from '../controllers/fraudController.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { celebrate, Joi } from 'celebrate';

const router = express.Router();

// Flag fraud route - requires authentication
router.post('/flag', authenticate, celebrate({
  body: Joi.object({
    type: Joi.string().valid('batch', 'user', 'review', 'transaction').required(),
    entityId: Joi.string().required(),
    reason: Joi.string().required().min(10).max(500),
    severity: Joi.string().valid('low', 'medium', 'high', 'critical').optional(),
    evidence: Joi.array().items(Joi.object({
      type: Joi.string(),
      description: Joi.string(),
    })).optional(),
  }),
}), fraudController.flagFraud);

// Admin routes
router.use(authenticate);
router.use(authorize('admin'));

router.get('/flags', fraudController.getFraudFlags);
router.patch('/flags/:flagId', celebrate({
  body: Joi.object({
    status: Joi.string().valid('pending', 'under_review', 'resolved', 'confirmed', 'false_positive').required(),
    resolutionNotes: Joi.string().max(1000).optional(),
  }),
}), fraudController.updateFraudFlagStatus);

export default router;

