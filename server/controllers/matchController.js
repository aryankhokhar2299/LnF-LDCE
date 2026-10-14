import mongoose from 'mongoose';
import LostItem from '../models/LostItem.js';
import FoundItem from '../models/FoundItem.js';
import PossibleMatch from '../models/PossibleMatch.js';
import { findMatchesForLostItem, findMatchesForFoundItem } from '../services/matching/index.js';

/**
 * Get matches for a Lost Item
 * GET /api/matches/lost/:id
 */
export const getMatchesForLost = async (req, res, next) => {
  try {
    const { id } = req.params;
    const threshold = req.query.threshold ? parseFloat(req.query.threshold) : undefined;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid item ID format' });
    }

    const lostItem = await LostItem.findById(id).lean();
    if (!lostItem) {
      return res.status(404).json({ success: false, message: 'Lost item not found' });
    }

    console.log(`[MATCH] Retrieving matches for Lost Item ID: ${id}`);
    const matches = await findMatchesForLostItem(lostItem, { threshold });
    console.log(`[MATCH] Found ${matches.length} matches for Lost Item ID: ${id}`);

    // Ensure PossibleMatch records are persisted
    for (const match of matches) {
      if (match.foundItem?._id) {
        await PossibleMatch.findOneAndUpdate(
          { lostItem: lostItem._id, foundItem: match.foundItem._id },
          {
            lostItem: lostItem._id,
            foundItem: match.foundItem._id,
            score: match.score,
            percentage: match.percentage,
            matchedFields: match.matchedFields,
            fieldBreakdown: match.fieldBreakdown,
            status: 'pending',
          },
          { upsert: true, setDefaultsOnInsert: true }
        );
      }
    }

    return res.status(200).json({
      success: true,
      lostItemId: id,
      matches,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get matches for a Found Item
 * GET /api/matches/found/:id
 */
export const getMatchesForFound = async (req, res, next) => {
  try {
    const { id } = req.params;
    const threshold = req.query.threshold ? parseFloat(req.query.threshold) : undefined;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid item ID format' });
    }

    const foundItem = await FoundItem.findById(id).lean();
    if (!foundItem) {
      return res.status(404).json({ success: false, message: 'Found item not found' });
    }

    console.log(`[MATCH] Retrieving matches for Found Item ID: ${id}`);
    const matches = await findMatchesForFoundItem(foundItem, { threshold });
    console.log(`[MATCH] Found ${matches.length} matches for Found Item ID: ${id}`);

    // Ensure PossibleMatch records are persisted
    for (const match of matches) {
      if (match.lostItem?._id) {
        await PossibleMatch.findOneAndUpdate(
          { lostItem: match.lostItem._id, foundItem: foundItem._id },
          {
            lostItem: match.lostItem._id,
            foundItem: foundItem._id,
            score: match.score,
            percentage: match.percentage,
            matchedFields: match.matchedFields,
            fieldBreakdown: match.fieldBreakdown,
            status: 'pending',
          },
          { upsert: true, setDefaultsOnInsert: true }
        );
      }
    }

    return res.status(200).json({
      success: true,
      foundItemId: id,
      matches,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all stored possible matches with pagination
 * GET /api/matches
 */
export const getStoredMatches = async (req, res, next) => {
  try {
    const matches = await PossibleMatch.find()
      .populate('lostItem')
      .populate('foundItem')
      .sort({ score: -1, createdAt: -1 })
      .limit(50);

    return res.status(200).json({
      success: true,
      matches,
    });
  } catch (error) {
    next(error);
  }
};

export default {
  getMatchesForLost,
  getMatchesForFound,
  getStoredMatches,
};
