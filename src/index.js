import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import 'express-async-errors';

// Config
dotenv.config();

// Import configs
import { connectDB } from './config/database.js';
import { connectRedis } from './config/redis.js';
import { initStorage } from './services/storage.js';
import { initBlockchain } from './config/blockchain.js';

// Import routes
import authRoutes from './routes/authRoutes.js';
import batchRoutes from './routes/batchRoutes.js';
import syncRoutes from './routes/syncRoutes.js';
import webhookRoutes from './routes/webhookRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import walletRoutes from './routes/walletRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import fraudRoutes from './routes/fraudRoutes.js';
import mockRoutes from './routes/mockRoutes.js';
import blockchainRoutes from './routes/blockchainRoutes.js';

// Import middlewares
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import defaultLimiter from './middlewares/rateLimiter.js';
import { i18nMiddleware } from './utils/i18n.js';

import logger from './utils/logger.js';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:3000', 'http://localhost:5173', 'http://127.0.0.1:3000', 'http://127.0.0.1:5173'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Language', 'Accept-Language'],
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// i18n middleware - must be before routes
app.use(i18nMiddleware);

// Rate limiting
app.use('/api/v1', defaultLimiter);

// Health check endpoints
app.get('/healthz', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/metrics', (req, res) => {
  // Basic metrics - in production, use Prometheus client
  res.status(200).json({
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    memory: process.memoryUsage(),
  });
});

// API Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/batches', batchRoutes);
app.use('/api/v1/sync', syncRoutes);
app.use('/api/v1/webhooks', webhookRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/wallet', walletRoutes);
app.use('/api/v1/uploads', uploadRoutes);
app.use('/api/v1/reviews', reviewRoutes);
app.use('/api/v1/fraud', fraudRoutes);
app.use('/api/v1/mock', mockRoutes);
app.use('/api/v1/blockchain', blockchainRoutes);

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

// Start server
const startServer = async () => {
  try {
    // Connect to databases (non-blocking - app continues even if DBs fail)
    try {
      await connectDB();
    } catch (dbError) {
      logger.warn('Database connection failed (continuing without DB):', dbError.message);
    }
    
    try {
      await connectRedis();
    } catch (redisError) {
      logger.warn('Redis connection failed (continuing without Redis):', redisError.message);
    }
    
    initStorage();
    
    // Initialize blockchain (non-blocking, continues if blockchain not configured)
    try {
      initBlockchain();
    } catch (error) {
      logger.warn('Blockchain initialization failed (continuing without blockchain):', error.message);
    }

    const server = app.listen(PORT, () => {
      logger.info(`Server running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
      logger.info(`Health check: http://localhost:${PORT}/healthz`);
      logger.info(`API base: http://localhost:${PORT}/api/v1`);
    });

    // Handle port already in use gracefully
    server.on('error', (error) => {
      if (error.code === 'EADDRINUSE') {
        logger.error(`Port ${PORT} is already in use. Please stop the process using this port or change PORT in .env`);
        logger.info('Attempting to find and kill process on port 3000...');
        // Log instructions instead of auto-killing to avoid permission issues
        process.exit(1);
      } else {
        throw error;
      }
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received, shutting down gracefully');
  process.exit(0);
});

export default app;

