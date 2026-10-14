import express from 'express';
import {
  createFoundItem,
  getFoundItems,
  getMyFoundItems,
  getFoundItemById,
  updateFoundItem,
  deleteFoundItem,
} from '../controllers/foundController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Current user's found items (protected, must be defined before /:id)
router.get('/my', protect, getMyFoundItems);

// Public routes: list & single read
router.get('/', getFoundItems);
router.get('/:id', getFoundItemById);

// Protected routes: create, update, delete
router.post('/', protect, createFoundItem);
router.put('/:id', protect, updateFoundItem);
router.delete('/:id', protect, deleteFoundItem);

export default router;
