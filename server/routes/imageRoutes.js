import express from 'express';
import { streamImage, deleteImage } from '../controllers/imageController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Public: Stream image binary directly from MongoDB GridFS
router.get('/:id', streamImage);

// Protected: Delete image from GridFS
router.delete('/:id', protect, deleteImage);

export default router;
