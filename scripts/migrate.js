import { connectDB, disconnectDB } from '../src/config/database.js';
import logger from '../src/utils/logger.js';

const runMigrations = async () => {
  try {
    await connectDB();
    logger.info('Migrations started');

    // Add your migration logic here
    // Example: Add indexes, update schemas, etc.

    logger.info('Migrations completed');
    await disconnectDB();
    process.exit(0);
  } catch (error) {
    logger.error('Migration error:', error);
    await disconnectDB();
    process.exit(1);
  }
};

runMigrations();

