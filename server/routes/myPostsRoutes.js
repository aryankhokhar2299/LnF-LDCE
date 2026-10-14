import express from 'express';
import { getMyPosts } from '../controllers/myPostsController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Protected: GET /api/my-posts
router.get('/', protect, getMyPosts);

export default router;
