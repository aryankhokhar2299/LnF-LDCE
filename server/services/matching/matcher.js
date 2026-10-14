/**
 * Isolated Similarity Matching Algorithm
 * 
 * Compares a LostItem and a FoundItem using weighted similarity
 * across 7 metadata dimensions:
 * - Category
 * - Item Name (Title)
 * - Brand
 * - Color
 * - Location
 * - Description
 * - Identifying Characteristics (unique marks)
 * 
 * NOTE: This is a transparent rule-based similarity calculation.
 * It is completely isolated so it can later be replaced by an ML/embedding model.
 */

import { MATCH_THRESHOLD, MATCH_WEIGHTS } from './constants.js';

const STOP_WORDS = new Set([
  'the', 'and', 'with', 'for', 'from', 'this', 'that', 'item', 'found',
  'lost', 'near', 'after', 'today', 'desk', 'room', 'bench', 'into', 'under',
  'left', 'behind', 'please', 'contact', 'gate', 'campus'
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
 * 1. Checks Category Compatibility (Weight: 25%)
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
 * 2. Compares Item Name / Title using token overlap (Weight: 20%)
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
 * 3. Compares Brand / Manufacturer (Weight: 15%)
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
 * 4. Compares Exterior Color (Weight: 10%)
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
 * 5. Compares Campus Location & Sub-location (Weight: 15%)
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

  // Cross-reference sub-location tokens (e.g. 'Lab 204', 'Room 204', 'Nescafe', 'Reading Hall')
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
 * 6. Compares Identifying Characteristics / Unique Marks (Weight: 10%)
 */
export const compareCharacteristics = (marksA, marksB, descA = '', descB = '') => {
  const mA = (marksA || '').toLowerCase().trim();
  const mB = (marksB || '').toLowerCase().trim();

  // If both have explicit unique marks and they match
  if (mA && mB) {
    if (mA === mB) return 1.0;
    if (mA.includes(mB) || mB.includes(mA)) return 0.85;
  }

  // If neither item has any unique marks specified
  if (!mA && !mB) {
    return 0.5;
  }

  const combinedA = `${marksA || ''} ${descA || ''}`.toLowerCase();
  const combinedB = `${marksB || ''} ${descB || ''}`.toLowerCase();

  const tokensA = tokenize(combinedA);
  const tokensB = tokenize(combinedB);

  if (tokensA.length === 0 || tokensB.length === 0) return 0.4;

  // Salient distinctive markings keywords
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
 * 7. Compares Description Keywords (Weight: 5%)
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
 * Calculates weighted similarity between a LostItem and a FoundItem
 * 
 * @param {Object} lostItem 
 * @param {Object} foundItem 
 * @param {Object} options 
 * @returns {{
 *   score: number,
 *   percentage: number,
 *   isMatch: boolean,
 *   matchedFields: string[],
 *   lostItem: Object,
 *   foundItem: Object,
 *   fieldBreakdown: Object
 * }}
 */
export const calculateItemSimilarity = (lostItem, foundItem, options = {}) => {
  const threshold = options.threshold || MATCH_THRESHOLD;

  if (!lostItem || !foundItem) {
    return {
      score: 0,
      percentage: 0,
      isMatch: false,
      matchedFields: [],
      lostItem: lostItem || null,
      foundItem: foundItem || null,
      fieldBreakdown: {},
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

  // Weighted raw score
  let rawScore =
    catScore * MATCH_WEIGHTS.category +
    nameScore * MATCH_WEIGHTS.itemName +
    brandScore * MATCH_WEIGHTS.brand +
    colorScore * MATCH_WEIGHTS.color +
    locScore * MATCH_WEIGHTS.location +
    charScore * MATCH_WEIGHTS.characteristics +
    descScore * MATCH_WEIGHTS.description;

  // Gating rule: Incompatible category caps max score at 0.25
  if (catScore === 0) {
    rawScore = Math.min(rawScore, 0.25);
  }

  const normalizedScore = Math.max(0, Math.min(1.0, rawScore));
  const roundedScore = Number(normalizedScore.toFixed(2));
  const percentage = Math.round(normalizedScore * 100);

  // Determine which fields contributed strongly (score >= 0.60 on field)
  const matchedFields = [];
  if (catScore >= 0.7) matchedFields.push('Category');
  if (nameScore >= 0.6) matchedFields.push('Item Name');
  if (brandScore >= 0.7) matchedFields.push('Brand');
  if (colorScore >= 0.7) matchedFields.push('Color');
  if (locScore >= 0.7) matchedFields.push('Location');
  if (charScore >= 0.7) matchedFields.push('Identifying Characteristics');
  if (descScore >= 0.6) matchedFields.push('Description');

  return {
    score: roundedScore,
    percentage,
    isMatch: roundedScore >= threshold,
    matchedFields,
    lostItem,
    foundItem,
    fieldBreakdown: {
      category: { score: Number(catScore.toFixed(2)), weight: MATCH_WEIGHTS.category },
      itemName: { score: Number(nameScore.toFixed(2)), weight: MATCH_WEIGHTS.itemName },
      brand: { score: Number(brandScore.toFixed(2)), weight: MATCH_WEIGHTS.brand },
      color: { score: Number(colorScore.toFixed(2)), weight: MATCH_WEIGHTS.color },
      location: { score: Number(locScore.toFixed(2)), weight: MATCH_WEIGHTS.location },
      characteristics: { score: Number(charScore.toFixed(2)), weight: MATCH_WEIGHTS.characteristics },
      description: { score: Number(descScore.toFixed(2)), weight: MATCH_WEIGHTS.description },
    },
  };
};

export default {
  calculateItemSimilarity,
  compareCategories,
  compareItemName,
  compareBrand,
  compareColor,
  compareLocation,
  compareCharacteristics,
  compareDescription,
  tokenize,
};
