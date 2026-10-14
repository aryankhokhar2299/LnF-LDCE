import LostItem from '../models/LostItem.js';
import FoundItem from '../models/FoundItem.js';

/**
 * Get all Lost and Found posts created by the authenticated user
 * GET /api/my-posts
 * Private (requires verified JWT)
 */
export const getMyPosts = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const [lostItems, foundItems] = await Promise.all([
      LostItem.find({ reportedBy: userId })
        .populate('reportedBy', 'name email role department')
        .sort({ createdAt: -1 }),
      FoundItem.find({ foundBy: userId })
        .populate('foundBy', 'name email role department')
        .sort({ createdAt: -1 }),
    ]);

    return res.status(200).json({
      success: true,
      count: lostItems.length + foundItems.length,
      lostItems,
      foundItems,
    });
  } catch (error) {
    next(error);
  }
};

export default {
  getMyPosts,
};
