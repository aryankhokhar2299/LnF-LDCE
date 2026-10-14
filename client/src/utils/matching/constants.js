/**
 * Rule-Based Similarity Matching Configuration
 * 
 * NOTE: This is a transparent rule-based similarity algorithm.
 * It uses weighted heuristics across core metadata attributes.
 * Do NOT refer to this as machine learning or AI.
 */

export const MATCH_THRESHOLD = 0.70; // 70% minimum confidence threshold for candidate match

export const MATCH_WEIGHTS = {
  category: 0.25,      // 25% - Category classification compatibility
  itemName: 0.20,      // 20% - Name/title token similarity
  brand: 0.15,         // 15% - Brand / manufacturer match
  location: 0.15,      // 15% - Campus department / block proximity
  color: 0.10,         // 10% - Exterior color agreement
  characteristics: 0.10, // 10% - Unique identifying marks & distinctive features
  description: 0.05,   // 5%  - Contextual description keywords
};
