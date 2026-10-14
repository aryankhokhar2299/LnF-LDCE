import express from 'express';
import { getProfile } from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Protected user profile routes
router.get('/profile', protect, getProfile);
router.get('/me', protect, getProfile);

export default router;
