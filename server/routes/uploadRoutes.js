import express from 'express';
import { uploadImage } from '../controllers/uploadController.js';
import { uploadMiddleware, handleUploadErrors } from '../middleware/upload.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

/**
 * Route: POST /api/upload
 * Requires authentication
 * Accepts multipart/form-data with field 'image'
 * Applies type validation and 5MB size limit
 */
router.post(
  '/',
  protect,
  (req, res, next) => {
    uploadMiddleware.single('image')(req, res, (err) => {
      if (err) {
        return handleUploadErrors(err, req, res, next);
      }
      next();
    });
  },
  uploadImage
);

export default router;
