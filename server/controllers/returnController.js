import {
  initiateReturnWorkflow,
  confirmReturnWorkflow,
  getReturnWorkflowDetails,
  getUserResolutions,
} from '../services/return/returnService.js';

/**
 * Initiate an item return workflow
 * POST /api/returns/initiate
 */
export const initiateReturn = async (req, res, next) => {
  try {
    const { lostItemId, foundItemId, handoverLocation, notes } = req.body;

    if (!lostItemId || !foundItemId) {
      return res.status(400).json({
        success: false,
        message: 'Both lostItemId and foundItemId are required to initiate return coordination',
      });
    }

    const resolution = await initiateReturnWorkflow({
      lostItemId,
      foundItemId,
      initiatorId: req.user._id,
      handoverLocation,
      notes,
    });

    return res.status(201).json({
      success: true,
      message: 'Return coordination initiated successfully',
      resolution,
    });
  } catch (error) {
    if (error.message.includes('Unauthorized')) {
      return res.status(403).json({ success: false, message: error.message });
    }
    if (error.message.includes('not found')) {
      return res.status(404).json({ success: false, message: error.message });
    }
    return res.status(400).json({ success: false, message: error.message });
  }
};

/**
 * Confirm return from owner or finder
 * POST /api/returns/:id/confirm
 */
export const confirmReturn = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { notes } = req.body;

    const result = await confirmReturnWorkflow({
      resolutionId: id,
      userId: req.user._id,
      notes,
    });

    return res.status(200).json({
      success: true,
      message: result.resolved
        ? 'Item return confirmed by both parties! The item is now resolved and points have been awarded.'
        : 'Your return confirmation has been recorded. Waiting for the other party to confirm.',
      resolution: result.resolution,
      bothConfirmed: result.bothConfirmed,
      resolved: result.resolved,
      pointsAwarded: result.pointsAwarded,
    });
  } catch (error) {
    if (error.message.includes('Unauthorized')) {
      return res.status(403).json({ success: false, message: error.message });
    }
    if (error.message.includes('already confirmed') || error.message.includes('already been confirmed')) {
      return res.status(400).json({ success: false, message: error.message });
    }
    if (error.message.includes('not found')) {
      return res.status(404).json({ success: false, message: error.message });
    }
    return res.status(400).json({ success: false, message: error.message });
  }
};

/**
 * Get return details
 * GET /api/returns/:id
 */
export const getReturnDetails = async (req, res, next) => {
  try {
    const { id } = req.params;
    const resolution = await getReturnWorkflowDetails(id, req.user._id);

    return res.status(200).json({
      success: true,
      resolution,
    });
  } catch (error) {
    if (error.message.includes('Unauthorized')) {
      return res.status(403).json({ success: false, message: error.message });
    }
    if (error.message.includes('not found')) {
      return res.status(404).json({ success: false, message: error.message });
    }
    return res.status(400).json({ success: false, message: error.message });
  }
};

/**
 * Get all returns for authenticated user
 * GET /api/returns
 */
export const getMyReturns = async (req, res, next) => {
  try {
    const resolutions = await getUserResolutions(req.user._id);

    return res.status(200).json({
      success: true,
      resolutions,
    });
  } catch (error) {
    next(error);
  }
};

export default {
  initiateReturn,
  confirmReturn,
  getReturnDetails,
  getMyReturns,
};
