import { uploadImageToGridFS } from '../services/storage/gridfs.js';

/**
 * Handle Image Upload directly into MongoDB GridFS
 * POST /api/upload
 * Stores image binary in fs.files and fs.chunks collections.
 * Returns the GridFS imageId and streaming URL path.
 */
export const uploadImage = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No image file uploaded. Please select an image.',
      });
    }

    const { buffer, originalname, mimetype } = req.file;

    // Upload directly into MongoDB GridFS
    const uploadResult = await uploadImageToGridFS(buffer, originalname, mimetype);

    return res.status(200).json({
      success: true,
      message: 'Image uploaded to MongoDB GridFS successfully',
      imageId: uploadResult.fileId.toString(),
      url: `/api/images/${uploadResult.fileId.toString()}`,
      filename: uploadResult.filename,
      size: uploadResult.size,
      mimeType: uploadResult.contentType,
    });
  } catch (error) {
    next(error);
  }
};

export default {
  uploadImage,
};
