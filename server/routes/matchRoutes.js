import express from 'express';
import {
  getMatchesForLost,
  getMatchesForFound,
  getStoredMatches,
} from '../controllers/matchController.js';

const router = express.Router();

router.get('/lost/:id', getMatchesForLost);
router.get('/found/:id', getMatchesForFound);
router.get('/', getStoredMatches);

export default router;
