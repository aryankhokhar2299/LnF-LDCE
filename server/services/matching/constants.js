/**
 * Similarity Matching Configuration
 * 
 * NOTE: This is a transparent, explainable rule-based similarity algorithm.
 * It uses weighted heuristics across core metadata attributes.
 * Do NOT describe this as machine learning or AI.
 * The algorithm is isolated so it can later be replaced by an ML/embedding model.
 */

export const MATCH_THRESHOLD = process.env.MATCH_THRESHOLD
  ? parseFloat(process.env.MATCH_THRESHOLD)
  : 0.70;

export const MATCH_WEIGHTS = {
  category: 0.25,        // 25% - Category classification compatibility
  itemName: 0.20,        // 20% - Name / Title token overlap
  brand: 0.15,           // 15% - Brand / manufacturer match
  location: 0.15,        // 15% - Campus department / block proximity
  color: 0.10,           // 10% - Exterior color agreement
  characteristics: 0.10, // 10% - Unique identifying marks & distinctive features
  description: 0.05,     // 5%  - Contextual description keywords
};
