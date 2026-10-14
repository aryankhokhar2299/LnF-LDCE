import mongoose from 'mongoose';
import FoundItem from '../models/FoundItem.js';
import LostItem from '../models/LostItem.js';
import User from '../models/User.js';
import PointsActivity from '../models/PointsActivity.js';
import Notification from '../models/Notification.js';
import PossibleMatch from '../models/PossibleMatch.js';
import { deleteImageFromGridFS } from '../services/storage/gridfs.js';
import { processMatchesForNewFoundItem } from '../services/matching/index.js';

/**
 * Create a new Found Item notice
 * POST /api/found
 * Private (requires auth)
 */
export const createFoundItem = async (req, res, next) => {
  try {
    const {
      title,
      category,
      brand,
      model,
      color,
      condition,
      location,
      subLocation,
      dateFound,
      uniqueMarks,
      description,
      custodyLocation,
      imageId,
      tags,
    } = req.body;

    if (!title || !category || !location || !custodyLocation || !description) {
      return res.status(400).json({
        success: false,
        message: 'Please provide title, category, campus location, custody location, and description',
      });
    }

    const validImageId = imageId && mongoose.Types.ObjectId.isValid(imageId) ? imageId : null;

    const newItem = await FoundItem.create({
      title: title.trim(),
      category: category.trim(),
      brand: brand?.trim() || '',
      model: model?.trim() || '',
      color: color?.trim() || '',
      condition: condition?.trim() || 'Good',
      location: location.trim(),
      subLocation: subLocation?.trim() || '',
      dateFound: dateFound ? new Date(dateFound) : new Date(),
      uniqueMarks: uniqueMarks?.trim() || '',
      description: description.trim(),
      custodyLocation: custodyLocation.trim(),
      imageId: validImageId,
      foundBy: req.user._id,
      tags: Array.isArray(tags) ? tags : typeof tags === 'string' ? tags.split(',').map((t) => t.trim().toLowerCase()) : [],
    });

    // Award +5 points for reporting a found item
    try {
      await PointsActivity.create({
        user: req.user._id,
        points: 5,
        activityType: 'found_post',
        description: `Earned +5 points for reporting found item "${newItem.title}"`,
      });

      await User.findByIdAndUpdate(req.user._id, {
        $inc: { points: 5, itemsFound: 1 },
      });

      await Notification.create({
        recipient: req.user._id,
        type: 'points_earned',
        title: '+5 Reputation Points Earned!',
        message: `Thank you for reporting found item "${newItem.title}". You earned 5 community points!`,
        link: '/leaderboard',
        metadata: {
          pointsAwarded: 5,
          foundItemId: newItem._id,
        },
      });
    } catch (ptsErr) {
      console.warn('[foundController] Could not credit initial found post points:', ptsErr.message);
    }

    // Check relevant LostItems for candidate matches above threshold
    const matches = await processMatchesForNewFoundItem(newItem);

    const populated = await FoundItem.findById(newItem._id).populate('foundBy', 'name email role department');

    return res.status(201).json({
      success: true,
      message: 'Found item notice created successfully',
      item: populated,
      matches,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all Found Items with search and filters
 * GET /api/found
 * Public
 */
export const getFoundItems = async (req, res, next) => {
  try {
    const { search, category, location, dateFilter, status, limit = 50, page = 1 } = req.query;

    const query = {};

    // 1. Search Query across title, description, brand, model
    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim(), 'i');
      query.$or = [
        { title: searchRegex },
        { description: searchRegex },
        { brand: searchRegex },
        { model: searchRegex },
        { tags: searchRegex },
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
        query.dateFound = { $gte: startOfDay };
      } else if (dateFilter === 'this-week') {
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        query.dateFound = { $gte: weekAgo };
      } else if (dateFilter === 'earlier') {
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        query.dateFound = { $lt: weekAgo };
      }
    }

    const parsedLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const parsedPage = Math.max(1, parseInt(page, 10) || 1);
    const skip = (parsedPage - 1) * parsedLimit;

    const [items, total] = await Promise.all([
      FoundItem.find(query)
        .populate('foundBy', 'name email role department')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parsedLimit),
      FoundItem.countDocuments(query),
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
 * Get single Found Item by ID
 * GET /api/found/:id
 * Public
 */
export const getFoundItemById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid item ID format',
      });
    }

    const item = await FoundItem.findById(id).populate('foundBy', 'name email role department points');

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Found item notice not found',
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
 * Update Found Item
 * PUT /api/found/:id
 * Private (owner or admin only)
 */
export const updateFoundItem = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid item ID format',
      });
    }

    const item = await FoundItem.findById(id);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Found item notice not found',
      });
    }

    // Check authorization: must be creator or admin
    const isOwner = item.foundBy && item.foundBy.toString() === req.user._id.toString();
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
      'condition',
      'location',
      'subLocation',
      'uniqueMarks',
      'description',
      'custodyLocation',
      'imageId',
      'status',
      'tags',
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

    // If item was marked as resolved, award reputation points and notify parties
    // If item is resolved, ensure reputation points and notifications are awarded
    if (req.body.status === 'resolved' || item.status === 'resolved') {
      try {
        const finderId = item.foundBy?._id || item.foundBy;
        if (finderId) {
          const existingReward = await PointsActivity.findOne({
            user: finderId,
            activityType: 'verified_return',
            description: { $regex: item._id.toString() },
          });

          if (!existingReward) {
            await PointsActivity.create({
              user: finderId,
              points: 50,
              activityType: 'verified_return',
              description: `Earned +50 points for verified return of found item "${item.title}" (#${item._id})`,
            });

            await User.findByIdAndUpdate(finderId, {
              $inc: { points: 50, itemsReturned: 1 },
            });

            await Notification.create({
              recipient: finderId,
              type: 'points_earned',
              title: '+50 Reputation Points Earned!',
              message: `"${item.title}" has been verified and marked as resolved! You earned +50 reputation points.`,
              link: '/leaderboard',
              metadata: {
                pointsAwarded: 50,
                foundItemId: item._id,
              },
            });
          }
        }

        // Check if there is an associated PossibleMatch to also resolve matching LostItem and award owner
        const match = await PossibleMatch.findOne({
          foundItem: item._id,
        }).populate('lostItem');

        if (match && match.lostItem) {
          match.status = 'confirmed';
          await match.save();

          const lostItem = await LostItem.findById(match.lostItem._id);
          if (lostItem && lostItem.status !== 'resolved') {
            lostItem.status = 'resolved';
            await lostItem.save();
          }

          if (lostItem && lostItem.reportedBy) {
            const ownerId = lostItem.reportedBy?._id || lostItem.reportedBy;
            const existingOwnerReward = await PointsActivity.findOne({
              user: ownerId,
              activityType: 'bonus',
              description: { $regex: lostItem._id.toString() },
            });

            if (!existingOwnerReward) {
              await PointsActivity.create({
                user: ownerId,
                points: 10,
                activityType: 'bonus',
                description: `Earned +10 bonus points for resolution of "${lostItem.title}" (#${lostItem._id})`,
              });

              await User.findByIdAndUpdate(ownerId, {
                $inc: { points: 10 },
              });

              await Notification.create({
                recipient: ownerId,
                type: 'points_earned',
                title: '+10 Community Points Earned!',
                message: `Your lost item "${lostItem.title}" has been marked as resolved! You earned +10 bonus points.`,
                link: '/leaderboard',
                metadata: {
                  pointsAwarded: 10,
                  lostItemId: lostItem._id,
                },
              });
            }
          }
        }
      } catch (ptsErr) {
        console.warn('[foundController] Error awarding return points on resolution:', ptsErr.message);
      }
    }

    // Re-run matching on updated item if active
    if (item.status === 'active') {
      await processMatchesForNewFoundItem(item);
    }

    const updated = await FoundItem.findById(item._id).populate('foundBy', 'name email role department');

    return res.status(200).json({
      success: true,
      message: 'Found item updated successfully',
      item: updated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete Found Item
 * DELETE /api/found/:id
 * Private (owner or admin only)
 */
export const deleteFoundItem = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid item ID format',
      });
    }

    const item = await FoundItem.findById(id);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Found item notice not found',
      });
    }

    // Check authorization
    const isOwner = item.foundBy && item.foundBy.toString() === req.user._id.toString();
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
      message: 'Found item notice deleted successfully',
      deletedId: id,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get Found Items created by the authenticated user
 * GET /api/found/my
 * Private (requires auth)
 */
export const getMyFoundItems = async (req, res, next) => {
  try {
    const items = await FoundItem.find({ foundBy: req.user._id })
      .populate('foundBy', 'name email role department')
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
  createFoundItem,
  getFoundItems,
  getMyFoundItems,
  getFoundItemById,
  updateFoundItem,
  deleteFoundItem,
};
