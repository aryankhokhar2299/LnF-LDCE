/**
 * Transparent Rule-Based Similarity Algorithm
 * 
 * Compares a LostItem against a FoundItem using weighted scoring
 * across 7 metadata dimensions.
 * 
 * NOTE: This is NOT machine learning. It is an explainable heuristic
 * similarity model designed for easy replacement with a future backend/ML engine.
 */

import { MATCH_THRESHOLD, MATCH_WEIGHTS } from './constants.js';

const STOP_WORDS = new Set([
  'the', 'and', 'with', 'for', 'from', 'this', 'that', 'item', 'found',
  'lost', 'near', 'after', 'today', 'desk', 'room', 'bench', 'into', 'under'
]);

/**
 * Normalizes text to lowercase alphanumeric tokens
 */
export const tokenize = (text) => {
  if (!text || typeof text !== 'string') return [];
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length >= 2 && !STOP_WORDS.has(token));
};

/**
 * Checks category compatibility
 */
export const compareCategories = (catA, catB) => {
  if (!catA || !catB) return 0;
  const a = catA.toLowerCase().trim();
  const b = catB.toLowerCase().trim();

  if (a === b) return 1.0;

  // Semantic category equivalences across campus items
  const equivalences = [
    ['electronics', 'laptop', 'mobile'],
    ['books', 'stationery', 'books & stationery'],
    ['id card', 'id cards & documents', 'wallet'],
    ['accessories', 'bags & bottles', 'bags', 'water bottle', 'bottle']
  ];

  for (const group of equivalences) {
    if (group.some((g) => a.includes(g)) && group.some((g) => b.includes(g))) {
      return 0.85;
    }
  }

  return 0.0;
};

/**
 * Compares Item Name / Title using token overlap
 */
export const compareItemName = (nameA, nameB) => {
  const cleanA = (nameA || '').toLowerCase().trim();
  const cleanB = (nameB || '').toLowerCase().trim();

  if (!cleanA || !cleanB) return 0;

  // 1. Exact match
  if (cleanA === cleanB) return 1.0;

  // 2. Exact substring match
  if (cleanA.includes(cleanB) || cleanB.includes(cleanA)) {
    const shorter = Math.min(cleanA.length, cleanB.length);
    const longer = Math.max(cleanA.length, cleanB.length);
    if (longer > 0 && shorter / longer >= 0.4) {
      return 0.95;
    }
    return 0.85;
  }

  const tokensA = tokenize(nameA);
  const tokensB = tokenize(nameB);

  if (tokensA.length === 0 || tokensB.length === 0) return 0;

  const setB = new Set(tokensB);
  const common = tokensA.filter((t) => setB.has(t));

  const jaccard = common.length / Math.max(tokensA.length, tokensB.length);

  return Math.min(1.0, jaccard * 1.5);
};

/**
 * Compares Brand / Manufacturer
 */
export const compareBrand = (brandA, brandB, titleA = '', titleB = '') => {
  const bA = (brandA || '').toLowerCase().trim();
  const bB = (brandB || '').toLowerCase().trim();

  // If both have specific brands
  if (bA && bB && bA !== 'general' && bB !== 'general' && bA !== 'standard' && bB !== 'standard') {
    if (bA === bB) return 1.0;
    if (bA.includes(bB) || bB.includes(bA)) return 0.85;
    return 0.0; // Conflicting brand names
  }

  // Check if brand from one is mentioned in the other's title
  const tA = (titleA || '').toLowerCase();
  const tB = (titleB || '').toLowerCase();
  if (bA && bA !== 'general' && bA !== 'standard' && tB.includes(bA)) return 0.9;
  if (bB && bB !== 'general' && bB !== 'standard' && tA.includes(bB)) return 0.9;

  // If one or both are unspecified
  return 0.5;
};

/**
 * Compares Color
 */
export const compareColor = (colorA, colorB, titleA = '', titleB = '') => {
  const cA = (colorA || '').toLowerCase().trim();
  const cB = (colorB || '').toLowerCase().trim();

  const isGeneric = (c) => !c || c === 'standard' || c === 'not specified' || c === 'general';

  // 1. Direct match if both provided and non-generic
  if (!isGeneric(cA) && !isGeneric(cB)) {
    if (cA === cB) return 1.0;
    if (cA.includes(cB) || cB.includes(cA)) return 0.85;
  }

  const PRIMARY_COLORS = [
    'black', 'white', 'blue', 'silver', 'grey', 'gray', 'red', 'green',
    'yellow', 'brown', 'maroon', 'pink', 'purple', 'orange', 'gold', 'golden',
    'navy', 'cyan', 'teal', 'beige', 'bronze'
  ];

  const extractColors = (str) => {
    return PRIMARY_COLORS.filter((color) => str.includes(color));
  };

  const colorsA = extractColors(`${cA} ${(titleA || '').toLowerCase()}`);
  const colorsB = extractColors(`${cB} ${(titleB || '').toLowerCase()}`);

  if (colorsA.length === 0 || colorsB.length === 0) {
    if (isGeneric(cA) || isGeneric(cB)) {
      return 0.5; // Neutral when color isn't explicitly known
    }
    return 0.0;
  }

  const setB = new Set(colorsB);
  const matched = colorsA.filter((c) => setB.has(c));

  if (matched.length > 0) return 1.0;
  return 0.0; // Conflicting explicit colors
};

/**
 * Compares Campus Location
 */
export const compareLocation = (locA, subA, locB, subB) => {
  const mainA = (locA || '').toLowerCase().trim();
  const mainB = (locB || '').toLowerCase().trim();
  const detailA = (subA || '').toLowerCase().trim();
  const detailB = (subB || '').toLowerCase().trim();

  let score = 0;

  // Same main block / department
  if (mainA && mainB && (mainA === mainB || mainA.includes(mainB) || mainB.includes(mainA))) {
    score = 0.8;
  }

  // Same sublocation exactly or contained
  if (detailA && detailB && (detailA === detailB || detailA.includes(detailB) || detailB.includes(detailA))) {
    if (score >= 0.8) {
      return 1.0;
    }
    score = 0.6;
  }

  // Cross-reference subLocation / landmark tokens (e.g. 'Lab 204', 'Room 204', 'Nescafe')
  const tokensA = tokenize(`${mainA} ${detailA}`);
  const tokensB = tokenize(`${mainB} ${detailB}`);
  const setB = new Set(tokensB);
  const common = tokensA.filter((t) => setB.has(t));

  if (common.length >= 2) {
    score = Math.max(score, 1.0);
  } else if (common.length === 1 && score === 0) {
    score = 0.5;
  }

  return score;
};

/**
 * Compares Unique Identifying Characteristics
 */
export const compareCharacteristics = (marksA, marksB, descA = '', descB = '') => {
  const mA = (marksA || '').toLowerCase().trim();
  const mB = (marksB || '').toLowerCase().trim();

  // If both have explicit unique marks and they match
  if (mA && mB) {
    if (mA === mB) return 1.0;
    if (mA.includes(mB) || mB.includes(mA)) return 0.85;
  }

  // If neither item specified unique marks, don't penalize
  if (!mA && !mB) {
    return 0.5;
  }

  const combinedA = `${marksA || ''} ${descA || ''}`.toLowerCase();
  const combinedB = `${marksB || ''} ${descB || ''}`.toLowerCase();

  const tokensA = tokenize(combinedA);
  const tokensB = tokenize(combinedB);

  if (tokensA.length === 0 || tokensB.length === 0) return 0.4;

  // Look for salient distinct characteristics keywords
  const SALIENT_MARKS = [
    'sticker', 'scratch', 'initial', 'initials', 'barcode', 'engraved',
    'cover', 'case', 'blue', 'red', 'yellow', 'tape', 'scuff', 'damaged',
    'cracked', 'photo', 'serial', 'lanyard', 'strap', 'keychain', 'logo', 'ribbon', 'dent'
  ];

  const salientA = tokensA.filter((t) => SALIENT_MARKS.includes(t));
  const setB = new Set(tokensB);
  const matchedSalient = salientA.filter((t) => setB.has(t));

  if (matchedSalient.length >= 2) return 1.0;
  if (matchedSalient.length === 1) return 0.75;

  if (!mA || !mB) {
    return 0.4;
  }

  return 0.2;
};

/**
 * Compares Description Keywords
 */
export const compareDescription = (descA, descB) => {
  const dA = (descA || '').toLowerCase().trim();
  const dB = (descB || '').toLowerCase().trim();

  if (dA && dB && (dA === dB || dA.includes(dB) || dB.includes(dA))) return 1.0;

  const tokensA = tokenize(descA);
  const tokensB = tokenize(descB);

  if (tokensA.length === 0 || tokensB.length === 0) return 0.4;

  const setB = new Set(tokensB);
  const common = tokensA.filter((t) => setB.has(t));

  const ratio = common.length / Math.max(3, Math.min(tokensA.length, tokensB.length));
  return Math.min(1.0, ratio);
};

/**
 * Main Comparison Function: Calculates similarity score between LostItem and FoundItem
 */
export const calculateItemSimilarity = (lostItem, foundItem) => {
  if (!lostItem || !foundItem) {
    return {
      score: 0,
      percentage: 0,
      isMatch: false,
      matchedFields: [],
      lostItemId: lostItem?.id || lostItem?._id || null,
      foundItemId: foundItem?.id || foundItem?._id || null,
      fieldBreakdown: {}
    };
  }

  // 1. Category Score (25%)
  const catScore = compareCategories(lostItem.category, foundItem.category);

  // 2. Item Name Score (20%)
  const nameScore = compareItemName(lostItem.title, foundItem.title);

  // 3. Brand Score (15%)
  const brandScore = compareBrand(
    lostItem.brand,
    foundItem.brand,
    lostItem.title,
    foundItem.title
  );

  // 4. Color Score (10%)
  const colorScore = compareColor(
    lostItem.color,
    foundItem.color,
    lostItem.title,
    foundItem.title
  );

  // 5. Location Score (15%)
  const locScore = compareLocation(
    lostItem.location,
    lostItem.subLocation,
    foundItem.location,
    foundItem.subLocation
  );

  // 6. Identifying Characteristics Score (10%)
  const charScore = compareCharacteristics(
    lostItem.uniqueMarks,
    foundItem.uniqueMarks,
    lostItem.description,
    foundItem.description
  );

  // 7. Description Score (5%)
  const descScore = compareDescription(lostItem.description, foundItem.description);

  // Hard gating: If category is completely incompatible (0.0), cap maximum score at 0.20
  let rawScore =
    catScore * MATCH_WEIGHTS.category +
    nameScore * MATCH_WEIGHTS.itemName +
    brandScore * MATCH_WEIGHTS.brand +
    colorScore * MATCH_WEIGHTS.color +
    locScore * MATCH_WEIGHTS.location +
    charScore * MATCH_WEIGHTS.characteristics +
    descScore * MATCH_WEIGHTS.description;

  if (catScore === 0) {
    rawScore = Math.min(rawScore, 0.25);
  }

  const normalizedScore = Math.max(0, Math.min(1.0, rawScore));
  const percentage = Math.round(normalizedScore * 100);

  // Determine list of matched fields for UI display (threshold >= 0.60 on field)
  const matchedFields = [];
  if (catScore >= 0.7) matchedFields.push('Category');
  if (nameScore >= 0.6) matchedFields.push('Item Name');
  if (brandScore >= 0.7) matchedFields.push('Brand');
  if (colorScore >= 0.7) matchedFields.push('Color');
  if (locScore >= 0.7) matchedFields.push('Location');
  if (charScore >= 0.7) matchedFields.push('Identifying Characteristics');
  if (descScore >= 0.6) matchedFields.push('Description');

  return {
    score: Number(normalizedScore.toFixed(2)),
    percentage,
    isMatch: normalizedScore >= MATCH_THRESHOLD,
    matchedFields,
    lostItemId: lostItem.id || lostItem._id,
    foundItemId: foundItem.id || foundItem._id,
    lostItem,
    foundItem,
    fieldBreakdown: {
      category: { score: Number(catScore.toFixed(2)), weight: MATCH_WEIGHTS.category },
      itemName: { score: Number(nameScore.toFixed(2)), weight: MATCH_WEIGHTS.itemName },
      brand: { score: Number(brandScore.toFixed(2)), weight: MATCH_WEIGHTS.brand },
      color: { score: Number(colorScore.toFixed(2)), weight: MATCH_WEIGHTS.color },
      location: { score: Number(locScore.toFixed(2)), weight: MATCH_WEIGHTS.location },
      characteristics: { score: Number(charScore.toFixed(2)), weight: MATCH_WEIGHTS.characteristics },
      description: { score: Number(descScore.toFixed(2)), weight: MATCH_WEIGHTS.description }
    }
  };
};

/**
 * Searches found items for possible matches against a lost item.
 * Supports filtering by custom threshold.
 */
export const findMatchesForLostItem = (
  lostItem,
  foundItems = [],
  threshold = MATCH_THRESHOLD
) => {
  if (!lostItem || !Array.isArray(foundItems)) return [];

  return foundItems
    .map((foundItem) => {
      const matchResult = calculateItemSimilarity(lostItem, foundItem);
      return {
        ...matchResult,
        foundItem
      };
    })
    .filter((candidate) => candidate.score >= threshold)
    .sort((a, b) => b.score - a.score);
};

/**
 * Searches lost items for possible matches against a newly found item.
 */
export const findMatchesForFoundItem = (
  foundItem,
  lostItems = [],
  threshold = MATCH_THRESHOLD
) => {
  if (!foundItem || !Array.isArray(lostItems)) return [];

  return lostItems
    .map((lostItem) => {
      const matchResult = calculateItemSimilarity(lostItem, foundItem);
      return {
        ...matchResult,
        lostItem
      };
    })
    .filter((candidate) => candidate.score >= threshold)
    .sort((a, b) => b.score - a.score);
};
