import express from 'express';
import { register, login, getMe, getProfile } from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Public auth endpoints
router.post('/register', register);
router.post('/login', login);

// Protected auth endpoints
router.get('/me', protect, getMe);
router.get('/profile', protect, getProfile);

export default router;
