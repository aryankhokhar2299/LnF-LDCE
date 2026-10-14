import multer from 'multer';

// Allowed MIME types for campus item photos
export const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
];

// 5 MB file size limit
export const MAX_FILE_SIZE = 5 * 1024 * 1024;

// Use in-memory buffer storage so binary data is streamed to storage provider and never written to MongoDB
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const mime = file.mimetype?.toLowerCase();
  if (ALLOWED_MIME_TYPES.includes(mime)) {
    cb(null, true);
  } else {
    const error = new Error('Invalid file type. Only JPEG, PNG, and WebP images are allowed.');
    error.code = 'INVALID_FILE_TYPE';
    cb(error, false);
  }
};

export const uploadMiddleware = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE,
  },
  fileFilter,
});

/**
 * Express error handler for upload-specific validation errors (file size, format)
 */
export const handleUploadErrors = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File size exceeds 5MB limit. Please upload a smaller photo.',
      });
    }
    return res.status(400).json({
      success: false,
      message: `File upload error: ${err.message}`,
    });
  }

  if (err && err.code === 'INVALID_FILE_TYPE') {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }

  next(err);
};

export default {
  uploadMiddleware,
  handleUploadErrors,
};
