import { successResponse, errorResponse } from '../utils/response.js';
import { uploadFile, getFileUrl } from '../services/storage.js';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import logger from '../utils/logger.js';

export const upload = async (req, res) => {
  try {
    if (!req.file && !req.files) {
      return errorResponse(
        res,
        req.t?.('NO_FILE') || 'No file uploaded',
        'NO_FILE',
        400,
        null,
        req
      );
    }

    const files = req.files || [req.file];
    const uploadedFiles = [];
    const errors = [];

    for (const file of files) {
      try {
        // Additional validation (double-check)
        const ext = path.extname(file.originalname).toLowerCase();
        const allowedExts = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.pdf', '.doc', '.docx'];
        
        if (!allowedExts.includes(ext)) {
          errors.push(`File ${file.originalname}: Invalid extension`);
          continue;
        }

        const key = `uploads/${req.userId}/${uuidv4()}${ext}`;
        const url = await uploadFile(file, key, file.mimetype);
        
        uploadedFiles.push({
          url,
          key,
          originalName: file.originalname,
          size: file.size,
          contentType: file.mimetype,
        });
      } catch (fileError) {
        logger.error(`Upload error for file ${file.originalname}:`, fileError);
        errors.push(`File ${file.originalname}: ${fileError.message}`);
      }
    }

    if (errors.length > 0 && uploadedFiles.length === 0) {
      return errorResponse(
        res,
        req.t?.('UPLOAD_ERROR') || 'Upload failed',
        'UPLOAD_ERROR',
        400,
        { errors },
        req
      );
    }

    return successResponse(
      res,
      {
        files: uploadedFiles,
        errors: errors.length > 0 ? errors : undefined,
      },
      req.t?.('UPLOAD_SUCCESS') || 'Files uploaded successfully',
      'UPLOAD_SUCCESS',
      201,
      req
    );
  } catch (error) {
    logger.error('Upload error:', error);
    return errorResponse(
      res,
      req.t?.('UPLOAD_ERROR') || error.message || 'Upload failed',
      'UPLOAD_ERROR',
      500,
      null,
      req
    );
  }
};

