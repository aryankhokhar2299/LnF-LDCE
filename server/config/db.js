import mongoose from 'mongoose';

/**
 * Connect to MongoDB database instance using Mongoose
 * Handles connection success, failure, and exposes graceful disconnection.
 */
export const connectDB = async () => {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    console.warn('[LnF LDCE Database] MONGODB_URI not specified. Skipping database connection.');
    return false;
  }

  // Setup connection event listeners
  mongoose.connection.on('connected', () => {
    console.log('[LnF LDCE Database] Mongoose connected to MongoDB cluster.');
  });

  mongoose.connection.on('error', (err) => {
    console.error(`[LnF LDCE Database] Mongoose runtime connection error: ${err.message}`);
  });

  mongoose.connection.on('disconnected', () => {
    console.log('[LnF LDCE Database] Mongoose disconnected from MongoDB.');
  });

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`[LnF LDCE Database] Successfully connected: ${conn.connection.host} (Database: ${conn.connection.name})`);
    return true;
  } catch (error) {
    console.warn(`[LnF LDCE Database] Initial MongoDB connection failed (${error.message}). Running server without active database connection.`);
    return false;
  }
};

/**
 * Gracefully close MongoDB connection
 */
export const closeDB = async () => {
  try {
    await mongoose.connection.close();
    console.log('[LnF LDCE Database] MongoDB connection closed gracefully.');
  } catch (error) {
    console.error(`[LnF LDCE Database] Error closing MongoDB connection: ${error.message}`);
  }
};

export default {
  connectDB,
  closeDB
};
