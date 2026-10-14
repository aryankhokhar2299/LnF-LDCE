import mongoose from 'mongoose';
import LostItem from '../models/LostItem.js';
import FoundItem from '../models/FoundItem.js';
import User from '../models/User.js';
import PointsActivity from '../models/PointsActivity.js';
import Notification from '../models/Notification.js';
import PossibleMatch from '../models/PossibleMatch.js';
import { deleteImageFromGridFS } from '../services/storage/gridfs.js';
import { processMatchesForNewLostItem } from '../services/matching/index.js';

/**
 * Create a new Lost Item report
 * POST /api/lost
 * Private (requires auth)
 */
export const createLostItem = async (req, res, next) => {
  try {
    const {
      title,
      category,
      brand,
      model,
      color,
      location,
      subLocation,
      dateLost,
      timeLost,
      uniqueMarks,
      description,
      imageId,
      contactPreference,
      additionalInfo,
    } = req.body;

    if (!title || !category || !location || !description) {
      return res.status(400).json({
        success: false,
        message: 'Please provide title, category, campus location, and description',
      });
    }

    const validImageId = imageId && mongoose.Types.ObjectId.isValid(imageId) ? imageId : null;

    const newItem = await LostItem.create({
      title: title.trim(),
      category: category.trim(),
      brand: brand?.trim() || '',
      model: model?.trim() || '',
      color: color?.trim() || '',
      location: location.trim(),
      subLocation: subLocation?.trim() || '',
      dateLost: dateLost ? new Date(dateLost) : new Date(),
      timeLost: timeLost?.trim() || '',
      uniqueMarks: uniqueMarks?.trim() || '',
      description: description.trim(),
      imageId: validImageId,
      reportedBy: req.user._id,
      contactPreference: contactPreference || 'portal-chat',
      additionalInfo: additionalInfo?.trim() || '',
    });

    try {
      await User.findByIdAndUpdate(req.user._id, {
        $inc: { itemsReported: 1 },
      });
    } catch (uErr) {
      console.warn('[lostController] Could not update itemsReported count:', uErr.message);
    }

    // Check relevant FoundItems for candidate matches above threshold
    const matches = await processMatchesForNewLostItem(newItem);

    const populated = await LostItem.findById(newItem._id).populate('reportedBy', 'name email role department');

    return res.status(201).json({
      success: true,
      message: 'Lost item report registered successfully',
      item: populated,
      matches,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all Lost Items with search and filters
 * GET /api/lost
 * Public
 */
export const getLostItems = async (req, res, next) => {
  try {
    const { search, category, location, dateFilter, status, limit = 50, page = 1 } = req.query;

    const query = {};

    // 1. Search Query across title, description, brand, model, uniqueMarks
    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim(), 'i');
      query.$or = [
        { title: searchRegex },
        { description: searchRegex },
        { brand: searchRegex },
        { model: searchRegex },
        { uniqueMarks: searchRegex },
      ];
    }

    // 2. Category Filter
    if (category && category !== 'All Categories' && category !== 'all') {
      query.category = { $regex: new RegExp(`^${category.trim()}$`, 'i') };
    }

    // 3. Location Filter
    if (location && location !== 'All Locations' && location !== 'all') {
      query.location = { $regex: new RegExp(location.trim(), 'i') };
    }

    // 4. Status Filter
    if (status && status !== 'all') {
      query.status = status;
    }

    // 5. Date Filter
    if (dateFilter) {
      const now = new Date();
      if (dateFilter === 'today') {
        const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        query.dateLost = { $gte: startOfDay };
      } else if (dateFilter === 'this-week') {
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        query.dateLost = { $gte: weekAgo };
      } else if (dateFilter === 'earlier') {
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        query.dateLost = { $lt: weekAgo };
      }
    }

    const parsedLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const parsedPage = Math.max(1, parseInt(page, 10) || 1);
    const skip = (parsedPage - 1) * parsedLimit;

    const [items, total] = await Promise.all([
      LostItem.find(query)
        .populate('reportedBy', 'name email role department')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parsedLimit),
      LostItem.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      count: items.length,
      total,
      page: parsedPage,
      totalPages: Math.ceil(total / parsedLimit),
      items,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get single Lost Item by ID
 * GET /api/lost/:id
 * Public
 */
export const getLostItemById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid item ID format',
      });
    }

    const item = await LostItem.findById(id).populate('reportedBy', 'name email role department points');

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Lost item report not found',
      });
    }

    return res.status(200).json({
      success: true,
      item,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update Lost Item
 * PUT /api/lost/:id
 * Private (owner or admin only)
 */
export const updateLostItem = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid item ID format',
      });
    }

    const item = await LostItem.findById(id);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Lost item report not found',
      });
    }

    // Check authorization: must be creator or admin
    const isOwner = item.reportedBy && item.reportedBy.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You are not authorized to modify this item',
      });
    }

    // Allowed update fields
    const allowedFields = [
      'title',
      'category',
      'brand',
      'model',
      'color',
      'location',
      'subLocation',
      'description',
      'uniqueMarks',
      'imageId',
      'status',
      'contactPreference',
      'additionalInfo',
    ];

    const oldStatus = item.status;

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        if (field === 'imageId') {
          const newImageId = req.body.imageId && mongoose.Types.ObjectId.isValid(req.body.imageId) ? req.body.imageId : null;
          // If replacing or removing an existing GridFS image, delete old file
          if (item.imageId && newImageId && item.imageId.toString() !== newImageId.toString()) {
            await deleteImageFromGridFS(item.imageId);
          } else if (item.imageId && !newImageId) {
            await deleteImageFromGridFS(item.imageId);
          }
          item.imageId = newImageId;
        } else {
          item[field] = req.body[field];
        }
      }
    }

    await item.save();

    // If item is resolved, ensure reputation points and notifications are awarded
    if (req.body.status === 'resolved' || item.status === 'resolved') {
      try {
        const ownerId = item.reportedBy?._id || item.reportedBy;
        if (ownerId) {
          const existingReward = await PointsActivity.findOne({
            user: ownerId,
            activityType: 'bonus',
            description: { $regex: item._id.toString() },
          });

          if (!existingReward) {
            await PointsActivity.create({
              user: ownerId,
              points: 10,
              activityType: 'bonus',
              description: `Earned +10 bonus points for resolution of "${item.title}" (#${item._id})`,
            });

            await User.findByIdAndUpdate(ownerId, {
              $inc: { points: 10 },
            });

            await Notification.create({
              recipient: ownerId,
              type: 'points_earned',
              title: '+10 Community Points Earned!',
              message: `Your lost item "${item.title}" has been marked as resolved! You earned +10 bonus points.`,
              link: '/leaderboard',
              metadata: {
                pointsAwarded: 10,
                lostItemId: item._id,
              },
            });
          }
        }

        // Check if there is an associated PossibleMatch to also resolve matching FoundItem and reward finder
        const match = await PossibleMatch.findOne({
          lostItem: item._id,
        }).populate('foundItem');

        if (match && match.foundItem) {
          match.status = 'confirmed';
          await match.save();

          const foundItem = await FoundItem.findById(match.foundItem._id);
          if (foundItem && foundItem.status !== 'resolved') {
            foundItem.status = 'resolved';
            await foundItem.save();
          }

          if (foundItem && foundItem.foundBy) {
            const finderId = foundItem.foundBy?._id || foundItem.foundBy;
            const existingFinderReward = await PointsActivity.findOne({
              user: finderId,
              activityType: 'verified_return',
              description: { $regex: foundItem._id.toString() },
            });

            if (!existingFinderReward) {
              await PointsActivity.create({
                user: finderId,
                points: 50,
                activityType: 'verified_return',
                description: `Earned +50 points for verified return of found item "${foundItem.title}" (#${foundItem._id})`,
              });

              await User.findByIdAndUpdate(finderId, {
                $inc: { points: 50, itemsReturned: 1 },
              });

              await Notification.create({
                recipient: finderId,
                type: 'points_earned',
                title: '+50 Reputation Points Earned!',
                message: `"${foundItem.title}" was verified and marked as resolved! You earned +50 reputation points.`,
                link: '/leaderboard',
                metadata: {
                  pointsAwarded: 50,
                  foundItemId: foundItem._id,
                },
              });
            }
          }
        }
      } catch (ptsErr) {
        console.warn('[lostController] Error awarding points on resolution:', ptsErr.message);
      }
    }

    // Re-run matching on updated item if active
    if (item.status === 'active') {
      await processMatchesForNewLostItem(item);
    }

    const updated = await LostItem.findById(item._id).populate('reportedBy', 'name email role department');

    return res.status(200).json({
      success: true,
      message: 'Lost item report updated successfully',
      item: updated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete Lost Item
 * DELETE /api/lost/:id
 * Private (owner or admin only)
 */
export const deleteLostItem = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid item ID format',
      });
    }

    const item = await LostItem.findById(id);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Lost item report not found',
      });
    }

    // Check authorization
    const isOwner = item.reportedBy && item.reportedBy.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You are not authorized to delete this item',
      });
    }

    // Delete referenced image in GridFS if present
    if (item.imageId) {
      await deleteImageFromGridFS(item.imageId);
    }

    await item.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Lost item report deleted successfully',
      deletedId: id,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get Lost Items created by the authenticated user
 * GET /api/lost/my
 * Private (requires auth)
 */
export const getMyLostItems = async (req, res, next) => {
  try {
    const items = await LostItem.find({ reportedBy: req.user._id })
      .populate('reportedBy', 'name email role department')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: items.length,
      items,
    });
  } catch (error) {
    next(error);
  }
};

export default {
  createLostItem,
  getLostItems,
  getMyLostItems,
  getLostItemById,
  updateLostItem,
  deleteLostItem,
};
