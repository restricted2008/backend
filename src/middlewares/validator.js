import { celebrate, Joi, Segments } from 'celebrate';

// Common validation schemas
export const objectIdSchema = Joi.string().regex(/^[0-9a-fA-F]{24}$/).message('Invalid ID format');

// Auth validations
export const registerValidation = celebrate({
  [Segments.BODY]: Joi.object({
    name: Joi.string().required().min(2).max(100),
    phone: Joi.string().required().pattern(/^\+[1-9]\d{1,14}$/),
    email: Joi.string().email().optional(),
    password: Joi.string().required().min(6),
    role: Joi.string().valid('farmer', 'distributor', 'retailer', 'consumer', 'admin').required(),
    language: Joi.string().optional(),
    fpoId: Joi.string().optional(),
  }),
});

export const loginValidation = celebrate({
  [Segments.BODY]: Joi.object({
    phone: Joi.string().required().pattern(/^\+[1-9]\d{1,14}$/),
    password: Joi.string().required(),
  }),
});

export const refreshTokenValidation = celebrate({
  [Segments.BODY]: Joi.object({
    refreshToken: Joi.string().required(),
  }),
});

// Batch validations
export const createBatchValidation = celebrate({
  [Segments.BODY]: Joi.object({
    batchId: Joi.string().optional(),
    produceType: Joi.string().valid('wheat', 'rice', 'tomato', 'potato', 'onion', 'pulses', 'other').required(),
    variety: Joi.string().optional(),
    grade: Joi.string().optional(),
    quantity: Joi.number().required().min(0),
    unit: Joi.string().valid('kg', 'tons', 'quintals').default('kg'),
    harvestDate: Joi.date().required(),
    location: Joi.object({
      lat: Joi.number().required().min(-90).max(90),
      lng: Joi.number().required().min(-180).max(180),
      address: Joi.string().optional(),
    }).required(),
    metadata: Joi.object().optional(),
    expiryDate: Joi.date().optional(),
    storageTempRange: Joi.object({
      min: Joi.number().optional(),
      max: Joi.number().optional(),
    }).optional(),
    images: Joi.array().items(Joi.string().uri()).optional(),
  }),
});

export const updateBatchStatusValidation = celebrate({
  [Segments.PARAMS]: Joi.object({
    batchId: objectIdSchema.required(),
  }),
  [Segments.BODY]: Joi.object({
    status: Joi.string().valid('registered', 'in_transit', 'stored', 'inspected', 'sold', 'spoiled').required(),
    notes: Joi.string().optional(),
    location: Joi.object({
      lat: Joi.number().optional(),
      lng: Joi.number().optional(),
      address: Joi.string().optional(),
    }).optional(),
    version: Joi.number().optional(),
  }),
});

// Sync validations
export const syncPushValidation = celebrate({
  [Segments.BODY]: Joi.object({
    deviceId: Joi.string().required(),
    lastSyncAt: Joi.date().optional(),
    operations: Joi.array().items(
      Joi.object({
        opId: Joi.string().required(),
        method: Joi.string().valid('POST', 'PUT', 'PATCH', 'DELETE').required(),
        path: Joi.string().required(),
        body: Joi.object().optional(),
        clientTimestamp: Joi.date().required(),
      })
    ).required(),
  }),
});

export const syncPullValidation = celebrate({
  [Segments.QUERY]: Joi.object({
    deviceId: Joi.string().required(),
    since: Joi.date().optional(),
  }),
});

// Scan validation
export const scanQRValidation = celebrate({
  [Segments.PARAMS]: Joi.object({
    batchId: objectIdSchema.required(),
  }),
  [Segments.BODY]: Joi.object({
    deviceInfo: Joi.object().optional(),
  }),
});

