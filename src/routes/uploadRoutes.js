import express from 'express';
import * as uploadController from '../controllers/uploadController.js';
import { authenticate } from '../middlewares/auth.js';
import { upload } from '../services/storage.js';

const router = express.Router();

router.use(authenticate);
router.post('/', upload.single('file'), uploadController.upload);
router.post('/multiple', upload.array('files', 10), uploadController.upload);

export default router;

