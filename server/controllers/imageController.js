import mongoose from 'mongoose';
import { getImageStreamById, deleteImageFromGridFS, imageExistsInGridFS } from '../services/storage/gridfs.js';

/**
 * Stream image binary directly from MongoDB GridFS
 * GET /api/images/:id
 * Sets appropriate Content-Type and streams chunks to client.
 */
export const streamImage = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid image ID format',
      });
    }

    const imageResult = await getImageStreamById(id);

    if (!imageResult) {
      return res.status(404).json({
        success: false,
        message: 'Image not found in MongoDB GridFS storage',
      });
    }

    const { file, stream } = imageResult;

    // Set headers
    res.setHeader('Content-Type', file.contentType || 'image/jpeg');
    res.setHeader('Content-Length', file.length);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable'); // 1 year cache for immutable GridFS blobs
    res.setHeader('Accept-Ranges', 'bytes');

    // Handle stream errors
    stream.on('error', (err) => {
      console.error(`[Image Streaming Error] ID: ${id}:`, err.message);
      if (!res.headersSent) {
        res.status(500).json({
          success: false,
          message: 'Error streaming image from MongoDB',
        });
      }
    });

    // Pipe directly to response
    stream.pipe(res);
  } catch (error) {
    next(error);
  }
};

/**
 * Delete image from GridFS
 * DELETE /api/images/:id
 */
export const deleteImage = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid image ID format',
      });
    }

    const exists = await imageExistsInGridFS(id);
    if (!exists) {
      return res.status(404).json({
        success: false,
        message: 'Image not found in MongoDB GridFS',
      });
    }

    await deleteImageFromGridFS(id);

    return res.status(200).json({
      success: true,
      message: 'Image deleted from MongoDB GridFS successfully',
      imageId: id,
    });
  } catch (error) {
    next(error);
  }
};

export default {
  streamImage,
  deleteImage,
};
