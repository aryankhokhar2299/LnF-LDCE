import mongoose from 'mongoose';
import Resolution from '../../models/Resolution.js';
import LostItem from '../../models/LostItem.js';
import FoundItem from '../../models/FoundItem.js';
import User from '../../models/User.js';
import PointsActivity from '../../models/PointsActivity.js';
import Notification from '../../models/Notification.js';
import PossibleMatch from '../../models/PossibleMatch.js';

const FINDER_POINTS_REWARD = 50; // Points awarded to finder upon verified return
const OWNER_POINTS_BONUS = 10;   // Appreciation points awarded to owner

/**
 * Initiate an item return workflow between a LostItem owner and a FoundItem finder
 * 
 * @param {Object} params
 * @param {string|mongoose.Types.ObjectId} params.lostItemId
 * @param {string|mongoose.Types.ObjectId} params.foundItemId
 * @param {string|mongoose.Types.ObjectId} params.initiatorId - User initiating the coordination
 * @param {string} [params.handoverLocation]
 * @param {string} [params.notes]
 */
export const initiateReturnWorkflow = async ({
  lostItemId,
  foundItemId,
  initiatorId,
  handoverLocation = 'Central Security Cabin (Gate No. 1)',
  notes = '',
}) => {
  if (!mongoose.Types.ObjectId.isValid(lostItemId) || !mongoose.Types.ObjectId.isValid(foundItemId)) {
    throw new Error('Invalid item ID format');
  }

  const lostItem = await LostItem.findById(lostItemId);
  if (!lostItem) throw new Error('Lost item not found');

  const foundItem = await FoundItem.findById(foundItemId);
  if (!foundItem) throw new Error('Found item not found');

  const ownerId = lostItem.reportedBy;
  const finderId = foundItem.foundBy;

  if (!ownerId || !finderId) {
    throw new Error('Both the lost item report and found item post must be associated with registered campus users to complete return verification');
  }

  // Caller must be either the owner or the finder
  const isInitiatorOwner = ownerId.toString() === initiatorId.toString();
  const isInitiatorFinder = finderId.toString() === initiatorId.toString();

  if (!isInitiatorOwner && !isInitiatorFinder) {
    throw new Error('Unauthorized: You must be either the owner or finder of these items to coordinate a return');
  }

  // Prevent return if either item is already marked as resolved or closed
  if (lostItem.status === 'resolved' || lostItem.status === 'closed') {
    throw new Error('This lost item has already been marked as resolved');
  }
  if (foundItem.status === 'resolved' || foundItem.status === 'closed') {
    throw new Error('This found item has already been marked as resolved');
  }

  // Find or create resolution document
  let resolution = await Resolution.findOne({
    lostItem: lostItem._id,
    foundItem: foundItem._id,
  });

  if (!resolution) {
    resolution = await Resolution.create({
      lostItem: lostItem._id,
      foundItem: foundItem._id,
      owner: ownerId,
      finder: finderId,
      handoverLocation: handoverLocation.trim() || 'Central Security Cabin (Gate No. 1)',
      notes: notes.trim(),
      status: 'pending_confirmation',
    });

    // Notify the other party about the return coordination
    const recipientId = isInitiatorOwner ? finderId : ownerId;
    const recipientRole = isInitiatorOwner ? 'finder' : 'owner';
    const initiatorDoc = await User.findById(initiatorId).select('name role');

    await Notification.create({
      recipient: recipientId,
      type: 'post_interaction',
      title: 'Item Return Coordination Initiated',
      message: `${initiatorDoc?.name || 'A user'} initiated return verification for "${lostItem.title}". Coordinate handover at ${resolution.handoverLocation}.`,
      link: `/item/${foundItem._id}`,
      metadata: {
        resolutionId: resolution._id,
        lostItemId: lostItem._id,
        foundItemId: foundItem._id,
        handoverLocation: resolution.handoverLocation,
      },
    });
  }

  return resolution;
};

/**
 * Confirm item return by one of the parties.
 * Both the Owner and the Finder must confirm.
 * When both have confirmed, automatically resolves the items, awards reputation points,
 * and updates user statistics and notifications.
 * 
 * @param {Object} params
 * @param {string|mongoose.Types.ObjectId} params.resolutionId
 * @param {string|mongoose.Types.ObjectId} params.userId
 * @param {string} [params.notes]
 */
export const confirmReturnWorkflow = async ({ resolutionId, userId, notes = '' }) => {
  if (!mongoose.Types.ObjectId.isValid(resolutionId)) {
    throw new Error('Invalid resolution ID format');
  }

  const resolution = await Resolution.findById(resolutionId)
    .populate('lostItem')
    .populate('foundItem')
    .populate('owner', 'name email points itemsReturned')
    .populate('finder', 'name email points itemsReturned');

  if (!resolution) {
    throw new Error('Resolution record not found');
  }

  if (resolution.status === 'resolved') {
    throw new Error('Item return has already been confirmed by both parties and resolved');
  }

  if (resolution.status === 'cancelled') {
    throw new Error('This return workflow was cancelled');
  }

  const isOwner = resolution.owner._id.toString() === userId.toString();
  const isFinder = resolution.finder._id.toString() === userId.toString();

  if (!isOwner && !isFinder) {
    throw new Error('Unauthorized: Only the designated item owner or finder can confirm this return');
  }

  // 1. Process Owner Confirmation
  if (isOwner) {
    if (resolution.ownerConfirmed) {
      throw new Error('You have already confirmed physical receipt of this item');
    }
    resolution.ownerConfirmed = true;
    resolution.ownerConfirmedAt = new Date();
    if (notes) resolution.notes = `${resolution.notes} [Owner: ${notes.trim()}]`.trim();

    // If Finder hasn't confirmed yet, notify them that owner confirmed
    if (!resolution.finderConfirmed) {
      await Notification.create({
        recipient: resolution.finder._id,
        type: 'owner_confirmation',
        title: 'Owner Confirmed Item Receipt',
        message: `${resolution.owner.name} confirmed receiving "${resolution.lostItem.title}". Please confirm handover from your account to complete resolution and receive +${FINDER_POINTS_REWARD} points.`,
        link: `/item/${resolution.foundItem._id}`,
        metadata: {
          resolutionId: resolution._id,
          lostItemId: resolution.lostItem._id,
          foundItemId: resolution.foundItem._id,
        },
      });
    }
  }

  // 2. Process Finder Confirmation
  if (isFinder) {
    if (resolution.finderConfirmed) {
      throw new Error('You have already confirmed the handover of this item');
    }
    resolution.finderConfirmed = true;
    resolution.finderConfirmedAt = new Date();
    if (notes) resolution.notes = `${resolution.notes} [Finder: ${notes.trim()}]`.trim();

    // If Owner hasn't confirmed yet, notify them that finder confirmed
    if (!resolution.ownerConfirmed) {
      await Notification.create({
        recipient: resolution.owner._id,
        type: 'owner_confirmation',
        title: 'Finder Confirmed Handover',
        message: `${resolution.finder.name} confirmed the handover of "${resolution.foundItem.title}". Please confirm receipt from your account to finalize resolution.`,
        link: `/item/${resolution.foundItem._id}`,
        metadata: {
          resolutionId: resolution._id,
          lostItemId: resolution.lostItem._id,
          foundItemId: resolution.foundItem._id,
        },
      });
    }
  }

  // 3. Check If BOTH Parties Have Confirmed
  const bothConfirmed = resolution.ownerConfirmed && resolution.finderConfirmed;

  if (bothConfirmed && resolution.status !== 'resolved') {
    resolution.status = 'resolved';
    resolution.resolvedAt = new Date();

    // Check & Prevent Duplicate Point Awards
    const existingPointsActivity = await PointsActivity.findOne({
      resolution: resolution._id,
      activityType: 'verified_return',
    });

    if (!existingPointsActivity && resolution.pointsAwarded === 0) {
      resolution.pointsAwarded = FINDER_POINTS_REWARD;
      resolution.pointsAwardedAt = new Date();

      // Record immutable points activity ledger entry for Finder
      await PointsActivity.create({
        user: resolution.finder._id,
        points: FINDER_POINTS_REWARD,
        activityType: 'verified_return',
        resolution: resolution._id,
        description: `Verified return of ${resolution.foundItem.title} to ${resolution.owner.name}`,
      });

      // Update Finder Profile Statistics
      await User.findByIdAndUpdate(resolution.finder._id, {
        $inc: {
          points: FINDER_POINTS_REWARD,
          itemsReturned: 1,
        },
      });

      // Optional Owner Appreciation ledger entry
      await PointsActivity.create({
        user: resolution.owner._id,
        points: OWNER_POINTS_BONUS,
        activityType: 'community_assist',
        resolution: resolution._id,
        description: `Coordinated confirmed receipt of ${resolution.lostItem.title}`,
      });

      // Update Owner Profile Statistics
      await User.findByIdAndUpdate(resolution.owner._id, {
        $inc: {
          points: OWNER_POINTS_BONUS,
        },
      });

      console.log(`[ReturnService] Awarded ${FINDER_POINTS_REWARD} points to Finder (${resolution.finder.name}) and ${OWNER_POINTS_BONUS} points to Owner (${resolution.owner.name})`);
    }

    // Update FoundItem and LostItem statuses to 'resolved'
    await FoundItem.findByIdAndUpdate(resolution.foundItem._id, { status: 'resolved' });
    await LostItem.findByIdAndUpdate(resolution.lostItem._id, { status: 'resolved' });

    // Update PossibleMatch status to 'confirmed' if one exists
    await PossibleMatch.findOneAndUpdate(
      {
        lostItem: resolution.lostItem._id,
        foundItem: resolution.foundItem._id,
      },
      { status: 'confirmed' }
    );

    // Final Notifications to Both Parties
    await Notification.create({
      recipient: resolution.finder._id,
      type: 'points_earned',
      title: `+${FINDER_POINTS_REWARD} Reputation Points Awarded!`,
      message: `Both parties confirmed the return of "${resolution.foundItem.title}". ${FINDER_POINTS_REWARD} points have been credited to your campus profile!`,
      link: '/leaderboard',
      metadata: {
        resolutionId: resolution._id,
        pointsAwarded: FINDER_POINTS_REWARD,
      },
    });

    await Notification.create({
      recipient: resolution.owner._id,
      type: 'item_status_update',
      title: 'Item Return Resolved & Closed',
      message: `Your lost item report for "${resolution.lostItem.title}" has been successfully verified, returned, and resolved. Thank you for using LnF LDCE!`,
      link: `/item/${resolution.foundItem._id}`,
      metadata: {
        resolutionId: resolution._id,
        status: 'resolved',
      },
    });
  }

  await resolution.save();

  return {
    resolution,
    bothConfirmed,
    resolved: resolution.status === 'resolved',
    pointsAwarded: resolution.pointsAwarded,
  };
};

/**
 * Get details of a return resolution workflow
 * @param {string|mongoose.Types.ObjectId} resolutionId
 * @param {string|mongoose.Types.ObjectId} userId
 */
export const getReturnWorkflowDetails = async (resolutionId, userId) => {
  if (!mongoose.Types.ObjectId.isValid(resolutionId)) {
    throw new Error('Invalid resolution ID format');
  }

  const resolution = await Resolution.findById(resolutionId)
    .populate('lostItem')
    .populate('foundItem')
    .populate('owner', 'name email role department points itemsReturned')
    .populate('finder', 'name email role department points itemsReturned');

  if (!resolution) {
    throw new Error('Resolution record not found');
  }

  const isParty =
    resolution.owner._id.toString() === userId.toString() ||
    resolution.finder._id.toString() === userId.toString();

  if (!isParty) {
    throw new Error('Unauthorized: You are not a party to this resolution');
  }

  return resolution;
};

/**
 * List all resolutions involving the user
 * @param {string|mongoose.Types.ObjectId} userId
 */
export const getUserResolutions = async (userId) => {
  return Resolution.find({
    $or: [{ owner: userId }, { finder: userId }],
  })
    .populate('lostItem')
    .populate('foundItem')
    .populate('owner', 'name email')
    .populate('finder', 'name email')
    .sort({ createdAt: -1 });
};

export default {
  initiateReturnWorkflow,
  confirmReturnWorkflow,
  getReturnWorkflowDetails,
  getUserResolutions,
};
