import express from 'express';
import healthRoutes from './healthRoutes.js';
import authRoutes from './authRoutes.js';
import userRoutes from './userRoutes.js';
import foundRoutes from './foundRoutes.js';
import lostRoutes from './lostRoutes.js';
import uploadRoutes from './uploadRoutes.js';
import imageRoutes from './imageRoutes.js';
import matchRoutes from './matchRoutes.js';
import notificationRoutes from './notificationRoutes.js';
import returnRoutes from './returnRoutes.js';
import myPostsRoutes from './myPostsRoutes.js';

const router = express.Router();

// Mount Health Route: /api/health
router.use('/health', healthRoutes);

// Mount Auth Routes: /api/auth
router.use('/auth', authRoutes);

// Mount User Routes: /api/users
router.use('/users', userRoutes);

// Mount Found Items Routes: /api/found
router.use('/found', foundRoutes);

// Mount Lost Items Routes: /api/lost
router.use('/lost', lostRoutes);

// Mount My Posts Route: /api/my-posts
router.use('/my-posts', myPostsRoutes);

// Mount Upload Routes: /api/upload
router.use('/upload', uploadRoutes);

// Mount GridFS Image Streaming Routes: /api/images
router.use('/images', imageRoutes);

// Mount Matching Routes: /api/matches
router.use('/matches', matchRoutes);

// Mount Notification Routes: /api/notifications
router.use('/notifications', notificationRoutes);

// Mount Return & Resolution Routes: /api/returns
router.use('/returns', returnRoutes);

export default router;
