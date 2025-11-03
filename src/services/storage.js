import { Client as MinioClient } from 'minio';
import path from 'path';
import logger from '../utils/logger.js';
import multer from 'multer';

let minioClient = null;
const bucketName = process.env.S3_BUCKET || 'krishiraksha-uploads';

// Initialize storage client (MinIO only)
export const initStorage = () => {
  // MinIO Configuration
  minioClient = new MinioClient({
    endPoint: process.env.S3_ENDPOINT?.replace('http://', '').replace('https://', '').split(':')[0] || 'localhost',
    port: parseInt(process.env.S3_ENDPOINT?.split(':')[2] || '9000', 10),
    useSSL: process.env.S3_USE_SSL === 'true',
    accessKey: process.env.MINIO_ACCESS_KEY || 'minioadmin',
    secretKey: process.env.MINIO_SECRET_KEY || 'minioadmin',
  });

  // Ensure bucket exists
  minioClient.bucketExists(bucketName).then((exists) => {
    if (!exists) {
      return minioClient.makeBucket(bucketName, 'us-east-1');
    }
  }).then(() => {
    logger.info(`MinIO bucket ready: ${bucketName}`);
  }).catch((err) => {
    logger.error('Error creating MinIO bucket:', err);
  });

  logger.info('MinIO storage initialized');
};

export const uploadFile = async (file, key, contentType) => {
  try {
    const buffer = Buffer.from(file.buffer || file.data);
    
    if (minioClient) {
      await minioClient.putObject(bucketName, key, buffer, buffer.length, {
        'Content-Type': contentType || file.mimetype,
      });
      return `/${bucketName}/${key}`;
    }
    throw new Error('Storage not initialized');
  } catch (error) {
    logger.error('Error uploading file:', error);
    throw error;
  }
};

export const getFileUrl = async (key, expiresIn = 3600) => {
  try {
    if (minioClient) {
      return await minioClient.presignedGetObject(bucketName, key, expiresIn);
    }
    throw new Error('Storage not initialized');
  } catch (error) {
    logger.error('Error generating file URL:', error);
    throw error;
  }
};

export const deleteFile = async (key) => {
  try {
    if (minioClient) {
      await minioClient.removeObject(bucketName, key);
    }
  } catch (error) {
    logger.error('Error deleting file:', error);
    throw error;
  }
};

// Allowed file types with MIME type mapping for security
const ALLOWED_EXTENSIONS = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/gif': ['.gif'],
  'image/webp': ['.webp'],
  'application/pdf': ['.pdf'],
  'application/msword': ['.doc'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
};

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

/**
 * Validate file extension and MIME type for security
 */
const validateFileType = (file) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const mimeType = file.mimetype;
  
  // Check if MIME type is allowed
  if (!ALLOWED_EXTENSIONS[mimeType]) {
    throw new Error(`File type ${mimeType} is not allowed. Allowed types: ${Object.keys(ALLOWED_EXTENSIONS).join(', ')}`);
  }
  
  // Verify extension matches MIME type
  if (!ALLOWED_EXTENSIONS[mimeType].includes(ext)) {
    throw new Error(`File extension ${ext} does not match MIME type ${mimeType}`);
  }
  
  // Additional security: Check file size
  if (file.size > MAX_FILE_SIZE) {
    throw new Error(`File size exceeds maximum allowed size of ${MAX_FILE_SIZE / 1024 / 1024}MB`);
  }
  
  return true;
};

// Multer configuration with enhanced security
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
  },
  fileFilter: (req, file, cb) => {
    try {
      validateFileType(file);
      cb(null, true);
    } catch (error) {
      cb(error);
    }
  },
});

