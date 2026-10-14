import express from 'express';
import {
  initiateReturn,
  confirmReturn,
  getReturnDetails,
  getMyReturns,
} from '../controllers/returnController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect); // All return endpoints require authentication

router.post('/initiate', initiateReturn);
router.post('/:id/confirm', confirmReturn);
router.get('/:id', getReturnDetails);
router.get('/', getMyReturns);

export default router;
