import { MATCH_THRESHOLD, MATCH_WEIGHTS } from './constants.js';
import { calculateItemSimilarity, tokenize } from './matcher.js';
import {
  findMatchesForLostItem,
  findMatchesForFoundItem,
  processMatchesForNewLostItem,
  processMatchesForNewFoundItem,
} from './matchingService.js';

export {
  MATCH_THRESHOLD,
  MATCH_WEIGHTS,
  calculateItemSimilarity,
  tokenize,
  findMatchesForLostItem,
  findMatchesForFoundItem,
  processMatchesForNewLostItem,
  processMatchesForNewFoundItem,
};

export default {
  MATCH_THRESHOLD,
  MATCH_WEIGHTS,
  calculateItemSimilarity,
  tokenize,
  findMatchesForLostItem,
  findMatchesForFoundItem,
  processMatchesForNewLostItem,
  processMatchesForNewFoundItem,
};
