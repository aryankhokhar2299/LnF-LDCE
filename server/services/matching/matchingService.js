import mongoose from 'mongoose';
import LostItem from '../../models/LostItem.js';
import FoundItem from '../../models/FoundItem.js';
import PossibleMatch from '../../models/PossibleMatch.js';
import Notification from '../../models/Notification.js';
import { calculateItemSimilarity } from './matcher.js';
import { MATCH_THRESHOLD } from './constants.js';

/**
 * Find matching FoundItems for a given LostItem
 * @param {Object} lostItem - LostItem document or plain object
 * @param {Object} [options]
 * @param {number} [options.threshold] - Custom match threshold (defaults to MATCH_THRESHOLD=0.70)
 * @returns {Promise<Array>} List of matches sorted by score descending
 */
export const findMatchesForLostItem = async (lostItem, options = {}) => {
  const threshold = options.threshold !== undefined ? options.threshold : MATCH_THRESHOLD;

  if (!lostItem) return [];

  // Query active found items
  const foundItems = await FoundItem.find({
    status: { $in: ['active', 'in_custody'] },
  }).lean();

  const matches = [];

  for (const foundItem of foundItems) {
    const result = calculateItemSimilarity(lostItem, foundItem, { threshold });
    if (result.score >= threshold) {
      matches.push(result);
    }
  }

  // Sort highest score first
  matches.sort((a, b) => b.score - a.score);
  return matches;
};

/**
 * Find matching LostItems for a given FoundItem
 * @param {Object} foundItem - FoundItem document or plain object
 * @param {Object} [options]
 * @param {number} [options.threshold] - Custom match threshold (defaults to MATCH_THRESHOLD=0.70)
 * @returns {Promise<Array>} List of matches sorted by score descending
 */
export const findMatchesForFoundItem = async (foundItem, options = {}) => {
  const threshold = options.threshold !== undefined ? options.threshold : MATCH_THRESHOLD;

  if (!foundItem) return [];

  // Query active lost items
  const lostItems = await LostItem.find({
    status: { $in: ['active', 'possible_match'] },
  }).lean();

  const matches = [];

  for (const lostItem of lostItems) {
    const result = calculateItemSimilarity(lostItem, foundItem, { threshold });
    if (result.score >= threshold) {
      matches.push(result);
    }
  }

  // Sort highest score first
  matches.sort((a, b) => b.score - a.score);
  return matches;
};

/**
 * Process matches when a new LostItem is created.
 * Compares against relevant FoundItems, persists PossibleMatch records,
 * and creates notifications for the lost-item owner.
 * 
 * @param {Object} lostItem - The newly created LostItem document
 * @returns {Promise<Array>} Array of created matches
 */
export const processMatchesForNewLostItem = async (lostItem) => {
  try {
    if (!lostItem || !lostItem._id) return [];

    console.log(`[MATCH] Matching started for Lost Item: "${lostItem.title}" (${lostItem._id})`);
    const matches = await findMatchesForLostItem(lostItem);
    console.log(`[MATCH] Found ${matches.length} candidate match(es) above threshold`);

    if (matches.length === 0) return [];

    const createdMatches = [];

    for (const match of matches) {
      const foundItem = match.foundItem;

      console.log(`[MATCH] Comparing Lost Item: "${lostItem.title}" (${lostItem._id}) <-> Found Item: "${foundItem.title}" (${foundItem._id})`);
      console.log(`[MATCH] Score: ${match.score} (${match.percentage}%) | Threshold: ${MATCH_THRESHOLD}`);
      console.log(`[MATCH] Matched fields: ${match.matchedFields.join(', ')}`);
      console.log(`[MATCH] Result: POSSIBLE MATCH`);

      // 1. Create or update PossibleMatch record
      const matchRecord = await PossibleMatch.findOneAndUpdate(
        {
          lostItem: lostItem._id,
          foundItem: foundItem._id,
        },
        {
          lostItem: lostItem._id,
          foundItem: foundItem._id,
          score: match.score,
          percentage: match.percentage,
          matchedFields: match.matchedFields,
          fieldBreakdown: match.fieldBreakdown,
          status: 'pending',
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      createdMatches.push(matchRecord);

      // 2. Update LostItem status to 'possible_match'
      if (lostItem.status === 'active') {
        await LostItem.findByIdAndUpdate(lostItem._id, { status: 'possible_match' });
      }

      // 3. Create Notification for Lost Item Owner (if reportedBy is set)
      if (lostItem.reportedBy) {
        const recipientId = lostItem.reportedBy._id || lostItem.reportedBy;
        const matchedFieldsText = match.matchedFields.length > 0
          ? ` based on ${match.matchedFields.map((f) => f.toLowerCase()).join(', ')}`
          : '';

        console.log(`[NOTIFICATION] Creating notification for Recipient: ${recipientId}`);
        console.log(`[NOTIFICATION] Related Lost Item: ${lostItem._id} ("${lostItem.title}")`);
        console.log(`[NOTIFICATION] Related Found Item: ${foundItem._id} ("${foundItem.title}")`);

        // Prevent duplicate notification for the same match
        const existingNotif = await Notification.findOne({
          recipient: recipientId,
          type: 'possible_match',
          'metadata.lostItemId': lostItem._id,
          'metadata.foundItemId': foundItem._id,
        });

        if (!existingNotif) {
          await Notification.create({
            recipient: recipientId,
            type: 'possible_match',
            title: `Possible Match Detected: "${lostItem.title}"`,
            message: `Someone may have found your ${lostItem.title}. (${match.percentage}% similarity${matchedFieldsText}).`,
            link: `/item/${foundItem._id}`,
            read: false,
            metadata: {
              matchId: matchRecord._id,
              lostItemId: lostItem._id,
              foundItemId: foundItem._id,
              matchScore: match.score,
              percentage: match.percentage,
              matchedFields: match.matchedFields,
            },
          });
          console.log(`[NOTIFICATION] Notification created successfully for user ${recipientId} (${match.percentage}%)`);
        }
      }

      // 4. Create Notification for Found Item Finder (if foundBy is set)
      if (foundItem.foundBy) {
        const finderRecipientId = foundItem.foundBy._id || foundItem.foundBy;
        const matchedFieldsText = match.matchedFields.length > 0
          ? ` based on ${match.matchedFields.map((f) => f.toLowerCase()).join(', ')}`
          : '';

        const existingFinderNotif = await Notification.findOne({
          recipient: finderRecipientId,
          type: 'possible_match',
          'metadata.lostItemId': lostItem._id,
          'metadata.foundItemId': foundItem._id,
        });

        if (!existingFinderNotif) {
          await Notification.create({
            recipient: finderRecipientId,
            type: 'possible_match',
            title: `Possible Match Found for "${foundItem.title}"`,
            message: `A matching lost item report was submitted for your found ${foundItem.title}. (${match.percentage}% similarity${matchedFieldsText}).`,
            link: `/item/${lostItem._id}`,
            read: false,
            metadata: {
              matchId: matchRecord._id,
              lostItemId: lostItem._id,
              foundItemId: foundItem._id,
              matchScore: match.score,
              percentage: match.percentage,
              matchedFields: match.matchedFields,
            },
          });
          console.log(`[NOTIFICATION] Notification created successfully for finder ${finderRecipientId} (${match.percentage}%)`);
        }
      }
    }

    return createdMatches;
  } catch (error) {
    console.error('[MatchingService] Error processing matches for LostItem:', error.message);
    return [];
  }
};

/**
 * Process matches when a new FoundItem is created.
 * Compares against relevant LostItems, persists PossibleMatch records,
 * and creates notifications for each matching lost-item owner.
 * 
 * @param {Object} foundItem - The newly created FoundItem document
 * @returns {Promise<Array>} Array of created matches
 */
export const processMatchesForNewFoundItem = async (foundItem) => {
  try {
    if (!foundItem || !foundItem._id) return [];

    console.log(`[MATCH] Matching started for Found Item: "${foundItem.title}" (${foundItem._id})`);
    const matches = await findMatchesForFoundItem(foundItem);
    console.log(`[MATCH] Found ${matches.length} candidate match(es) above threshold`);

    if (matches.length === 0) return [];

    const createdMatches = [];

    for (const match of matches) {
      const lostItem = match.lostItem;

      console.log(`[MATCH] Comparing Lost Item: "${lostItem.title}" (${lostItem._id}) <-> Found Item: "${foundItem.title}" (${foundItem._id})`);
      console.log(`[MATCH] Score: ${match.score} (${match.percentage}%) | Threshold: ${MATCH_THRESHOLD}`);
      console.log(`[MATCH] Matched fields: ${match.matchedFields.join(', ')}`);
      console.log(`[MATCH] Result: POSSIBLE MATCH`);

      // 1. Create or update PossibleMatch record
      const matchRecord = await PossibleMatch.findOneAndUpdate(
        {
          lostItem: lostItem._id,
          foundItem: foundItem._id,
        },
        {
          lostItem: lostItem._id,
          foundItem: foundItem._id,
          score: match.score,
          percentage: match.percentage,
          matchedFields: match.matchedFields,
          fieldBreakdown: match.fieldBreakdown,
          status: 'pending',
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      createdMatches.push(matchRecord);

      // 2. Update LostItem status to 'possible_match'
      if (lostItem.status === 'active') {
        await LostItem.findByIdAndUpdate(lostItem._id, { status: 'possible_match' });
      }

      // 3. Create Notification for Lost Item Owner (if reportedBy is set)
      if (lostItem.reportedBy) {
        const recipientId = lostItem.reportedBy._id || lostItem.reportedBy;
        const matchedFieldsText = match.matchedFields.length > 0
          ? ` based on ${match.matchedFields.map((f) => f.toLowerCase()).join(', ')}`
          : '';

        console.log(`[NOTIFICATION] Creating notification for Recipient: ${recipientId}`);
        console.log(`[NOTIFICATION] Related Lost Item: ${lostItem._id} ("${lostItem.title}")`);
        console.log(`[NOTIFICATION] Related Found Item: ${foundItem._id} ("${foundItem.title}")`);

        const existingNotif = await Notification.findOne({
          recipient: recipientId,
          type: 'possible_match',
          'metadata.lostItemId': lostItem._id,
          'metadata.foundItemId': foundItem._id,
        });

        if (!existingNotif) {
          await Notification.create({
            recipient: recipientId,
            type: 'possible_match',
            title: `Possible Match Detected: "${lostItem.title}"`,
            message: `Someone may have found your ${lostItem.title}. (${match.percentage}% similarity${matchedFieldsText}).`,
            link: `/item/${foundItem._id}`,
            read: false,
            metadata: {
              matchId: matchRecord._id,
              lostItemId: lostItem._id,
              foundItemId: foundItem._id,
              matchScore: match.score,
              percentage: match.percentage,
              matchedFields: match.matchedFields,
            },
          });
          console.log(`[NOTIFICATION] Notification created successfully for user ${recipientId} (${match.percentage}%)`);
        }
      }

      // 4. Create Notification for Found Item Finder (if foundBy is set)
      if (foundItem.foundBy) {
        const finderRecipientId = foundItem.foundBy._id || foundItem.foundBy;
        const matchedFieldsText = match.matchedFields.length > 0
          ? ` based on ${match.matchedFields.map((f) => f.toLowerCase()).join(', ')}`
          : '';

        const existingFinderNotif = await Notification.findOne({
          recipient: finderRecipientId,
          type: 'possible_match',
          'metadata.lostItemId': lostItem._id,
          'metadata.foundItemId': foundItem._id,
        });

        if (!existingFinderNotif) {
          await Notification.create({
            recipient: finderRecipientId,
            type: 'possible_match',
            title: `Possible Match Found for "${foundItem.title}"`,
            message: `A matching lost item report was found for your ${foundItem.title}. (${match.percentage}% similarity${matchedFieldsText}).`,
            link: `/item/${lostItem._id}`,
            read: false,
            metadata: {
              matchId: matchRecord._id,
              lostItemId: lostItem._id,
              foundItemId: foundItem._id,
              matchScore: match.score,
              percentage: match.percentage,
              matchedFields: match.matchedFields,
            },
          });
          console.log(`[NOTIFICATION] Notification created successfully for finder ${finderRecipientId} (${match.percentage}%)`);
        }
      }
    }

    return createdMatches;
  } catch (error) {
    console.error('[MatchingService] Error processing matches for FoundItem:', error.message);
    return [];
  }
};

export default {
  findMatchesForLostItem,
  findMatchesForFoundItem,
  processMatchesForNewLostItem,
  processMatchesForNewFoundItem,
};
