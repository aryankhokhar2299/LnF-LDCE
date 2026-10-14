import express from 'express';
import {
  createLostItem,
  getLostItems,
  getMyLostItems,
  getLostItemById,
  updateLostItem,
  deleteLostItem,
} from '../controllers/lostController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Current user's lost items (protected, must be defined before /:id)
router.get('/my', protect, getMyLostItems);

// Public routes: list & single read
router.get('/', getLostItems);
router.get('/:id', getLostItemById);

// Protected routes: create, update, delete
router.post('/', protect, createLostItem);
router.put('/:id', protect, updateLostItem);
router.delete('/:id', protect, deleteLostItem);

export default router;
