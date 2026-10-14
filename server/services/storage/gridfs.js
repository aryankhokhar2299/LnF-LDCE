import mongoose from 'mongoose';
import { Readable } from 'stream';

let gridFSBucket = null;

/**
 * Get or initialize the MongoDB GridFSBucket using the existing Mongoose connection.
 * Does NOT create a second connection.
 */
export const getGridFSBucket = () => {
  if (!mongoose.connection.db) {
    throw new Error('MongoDB database connection is not ready yet');
  }

  if (!gridFSBucket) {
    gridFSBucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
      bucketName: 'fs',
    });
    console.log('[GridFS Service] Initialized MongoDB GridFSBucket on active connection.');
  }

  return gridFSBucket;
};

/**
 * Upload image buffer to MongoDB GridFS
 * @param {Buffer} buffer - File buffer
 * @param {string} filename - Original filename
 * @param {string} mimetype - Image MIME type (e.g. image/jpeg, image/png)
 * @returns {Promise<{ fileId: mongoose.Types.ObjectId, filename: string, contentType: string, size: number }>}
 */
export const uploadImageToGridFS = async (buffer, filename, mimetype) => {
  const bucket = getGridFSBucket();

  return new Promise((resolve, reject) => {
    // Generate clean filename
    const safeFilename = `${Date.now()}-${filename.replace(/[^a-zA-Z0-9_.-]/g, '_')}`;

    const uploadStream = bucket.openUploadStream(safeFilename, {
      contentType: mimetype,
      metadata: {
        originalName: filename,
        uploadedAt: new Date(),
      },
    });

    const readable = new Readable();
    readable.push(buffer);
    readable.push(null);

    readable
      .pipe(uploadStream)
      .on('error', (err) => {
        reject(new Error(`GridFS upload failed: ${err.message}`));
      })
      .on('finish', () => {
        resolve({
          fileId: uploadStream.id,
          filename: safeFilename,
          contentType: mimetype,
          size: buffer.length,
        });
      });
  });
};

/**
 * Retrieve image file metadata and download stream from GridFS
 * @param {string|mongoose.Types.ObjectId} fileId - GridFS file ObjectId
 * @returns {Promise<{ file: Object, stream: ReadableStream } | null>}
 */
export const getImageStreamById = async (fileId) => {
  if (!fileId || !mongoose.Types.ObjectId.isValid(fileId)) {
    return null;
  }

  const bucket = getGridFSBucket();
  const objectId = new mongoose.Types.ObjectId(fileId);

  const files = await bucket.find({ _id: objectId }).toArray();
  if (!files || files.length === 0) {
    return null;
  }

  const file = files[0];
  const downloadStream = bucket.openDownloadStream(objectId);

  return {
    file,
    stream: downloadStream,
  };
};

/**
 * Delete image file and all its chunks from GridFS
 * @param {string|mongoose.Types.ObjectId} fileId - GridFS file ObjectId
 * @returns {Promise<boolean>}
 */
export const deleteImageFromGridFS = async (fileId) => {
  if (!fileId || !mongoose.Types.ObjectId.isValid(fileId)) {
    return false;
  }

  const bucket = getGridFSBucket();
  const objectId = new mongoose.Types.ObjectId(fileId);

  try {
    const exists = await imageExistsInGridFS(objectId);
    if (!exists) return false;

    await bucket.delete(objectId);
    return true;
  } catch (err) {
    console.warn(`[GridFS Service] Failed to delete file ${fileId}:`, err.message);
    return false;
  }
};

/**
 * Check whether a GridFS file exists
 * @param {string|mongoose.Types.ObjectId} fileId
 * @returns {Promise<boolean>}
 */
export const imageExistsInGridFS = async (fileId) => {
  if (!fileId || !mongoose.Types.ObjectId.isValid(fileId)) {
    return false;
  }

  const bucket = getGridFSBucket();
  const objectId = new mongoose.Types.ObjectId(fileId);

  const files = await bucket.find({ _id: objectId }).limit(1).toArray();
  return files.length > 0;
};

export default {
  getGridFSBucket,
  uploadImageToGridFS,
  getImageStreamById,
  deleteImageFromGridFS,
  imageExistsInGridFS,
};
