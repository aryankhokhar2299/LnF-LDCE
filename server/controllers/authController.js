import User from '../models/User.js';
import LostItem from '../models/LostItem.js';
import FoundItem from '../models/FoundItem.js';
import PointsActivity from '../models/PointsActivity.js';
import Resolution from '../models/Resolution.js';
import Notification from '../models/Notification.js';
import { generateToken } from '../utils/jwt.js';

/**
 * Register a new LDCE User
 * POST /api/auth/register
 */
export const register = async (req, res, next) => {
  try {
    const { 
      name, 
      email, 
      password, 
      role = 'student', 
      enrollmentNumber, 
      enrollment,
      department,
      semester
    } = req.body;

    // 1. Basic presence validation
    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Name is required',
      });
    }

    if (!email || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Email is required',
      });
    }

    if (!password || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long',
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const normalizedRole = role.toLowerCase().trim();

    // 2. Strict validation by role
    if (normalizedRole === 'student') {
      // Student email MUST end with @ldce.ac.in
      if (!normalizedEmail.endsWith('@ldce.ac.in')) {
        return res.status(400).json({
          success: false,
          message: 'Student email must end with @ldce.ac.in',
        });
      }

      const enroll = (enrollmentNumber || enrollment || '').trim();
      if (!enroll) {
        return res.status(400).json({
          success: false,
          message: 'Enrollment number is required for student registration',
        });
      }
    } else if (normalizedRole === 'staff') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(normalizedEmail)) {
        return res.status(400).json({
          success: false,
          message: 'Please provide a valid email address',
        });
      }
    } else {
      return res.status(400).json({
        success: false,
        message: 'Role must be either student or staff',
      });
    }

    // 3. Duplicate account check
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email address already exists',
      });
    }

    // 4. Create User (password will be securely hashed by pre('save') hook)
    const enrollValue = normalizedRole === 'student' ? (enrollmentNumber || enrollment || '').trim() : null;

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: normalizedRole,
      enrollment: enrollValue,
      enrollmentNumber: enrollValue,
      department: department?.trim() || (normalizedRole === 'staff' ? 'Staff & Administration' : 'General Engineering'),
      semester: semester?.trim() || (normalizedRole === 'student' ? 'Semester 1' : 'Faculty Member'),
    });

    // 5. Generate JWT token
    const token = generateToken(user._id);

    // 6. Return response (password is never included)
    return res.status(201).json({
      success: true,
      message: 'Account registered successfully',
      token,
      user: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Authenticate User & Return JWT Token
 * POST /api/auth/login
 */
export const login = async (req, res, next) => {
  try {
    const { identifier, email, password } = req.body;
    const loginId = (email || identifier || '').trim();

    if (!loginId) {
      return res.status(400).json({
        success: false,
        message: 'Email or enrollment number is required',
      });
    }

    if (!password) {
      return res.status(400).json({
        success: false,
        message: 'Password is required',
      });
    }

    // Support logging in via email or enrollment number
    let query = {};
    if (loginId.includes('@')) {
      query = { email: loginId.toLowerCase() };
    } else {
      query = {
        $or: [
          { enrollment: loginId },
          { enrollmentNumber: loginId },
        ],
      };
    }

    // Explicitly select password for comparison
    const user = await User.findOne(query).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    // Compare bcrypt password hash
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact campus admin.',
      });
    }

    // Generate JWT token
    const token = generateToken(user._id);

    // Return response without password
    return res.status(200).json({
      success: true,
      message: 'Logged in successfully',
      token,
      user: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get Current Authenticated User Profile
 * GET /api/auth/me
 */
export const getMe = async (req, res) => {
  // req.user is set by the protect middleware without password
  return res.status(200).json({
    success: true,
    user: req.user.toJSON(),
  });
};

/**
 * Get Authenticated User Profile & Database Statistics
 * GET /api/auth/profile
 * Private (requires verified JWT)
 */
export const getProfile = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const [user, lostItems, foundItems, pointsActivities, resolutions, notifications, rankCount, totalUsers] = await Promise.all([
      User.findById(userId).select('-password'),
      LostItem.find({ reportedBy: userId }).sort({ createdAt: -1 }),
      FoundItem.find({ foundBy: userId }).sort({ createdAt: -1 }),
      PointsActivity.find({ user: userId }).sort({ createdAt: -1 }).limit(10),
      Resolution.find({ $or: [{ owner: userId }, { finder: userId }] }).sort({ updatedAt: -1 }).limit(10),
      Notification.find({ recipient: userId }).sort({ createdAt: -1 }).limit(10),
      User.countDocuments({ points: { $gt: req.user.points || 0 } }),
      User.countDocuments(),
    ]);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User account not found',
      });
    }

    // Points calculation: check ledger vs user document
    const pointsAgg = await PointsActivity.aggregate([
      { $match: { user: userId } },
      { $group: { _id: null, total: { $sum: '$points' } } },
    ]);
    const ledgerPoints = pointsAgg.length > 0 ? pointsAgg[0].total : 0;
    const finalPoints = Math.max(user.points || 0, ledgerPoints);

    // Items returned: from resolved return workflows where user was finder
    const returnedResolutionsCount = await Resolution.countDocuments({
      finder: userId,
      status: 'resolved',
    });
    const finalItemsReturned = Math.max(user.itemsReturned || 0, returnedResolutionsCount);

    // Reputation Tier calculation from actual points
    let reputationTier = 'Community Member';
    if (finalPoints >= 350) reputationTier = 'Campus Guardian';
    else if (finalPoints >= 200) reputationTier = 'Star Finder';
    else if (finalPoints >= 100) reputationTier = 'Active Contributor';
    else if (finalPoints >= 30) reputationTier = 'Helpful Peer';

    // Real Activity timeline
    const activities = [];

    for (const pa of pointsActivities) {
      activities.push({
        id: `pa-${pa._id}`,
        title: `+${pa.points} Reputation Points Awarded`,
        desc: pa.description,
        time: pa.createdAt,
        type: 'points',
      });
    }

    for (const notif of notifications) {
      if (notif.type === 'possible_match') {
        activities.push({
          id: `notif-${notif._id}`,
          title: notif.title || 'Possible Match Detected',
          desc: notif.message,
          time: notif.createdAt,
          type: 'match',
        });
      }
    }

    for (const item of lostItems) {
      activities.push({
        id: `lost-${item._id}`,
        title: 'Lost Item Reported',
        desc: `Registered lost ${item.title} at ${item.location}.`,
        time: item.createdAt,
        type: 'lost',
      });
    }

    for (const item of foundItems) {
      activities.push({
        id: `found-${item._id}`,
        title: 'Found Item Listed',
        desc: `Posted ${item.title} found at ${item.location}.`,
        time: item.createdAt,
        type: 'post',
      });
    }

    for (const resItem of resolutions) {
      activities.push({
        id: `res-${resItem._id}`,
        title: resItem.status === 'resolved' ? 'Return Confirmed & Resolved' : 'Return Handover Pending',
        desc: `Handover at ${resItem.handoverLocation}.`,
        time: resItem.resolvedAt || resItem.updatedAt || resItem.createdAt,
        type: 'custody',
      });
    }

    activities.sort((a, b) => new Date(b.time) - new Date(a.time));

    const lostReportsCount = lostItems.length;
    const foundPostsCount = foundItems.length;
    const totalPosts = lostReportsCount + foundPostsCount;

    return res.status(200).json({
      success: true,
      profile: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          enrollment: user.enrollmentNumber || user.enrollment || '',
          enrollmentNumber: user.enrollmentNumber || user.enrollment || '',
          department: user.department || (user.role === 'staff' ? 'Staff & Administration' : 'General Engineering'),
          semester: user.semester || (user.role === 'student' ? 'Semester 1' : 'Faculty Member'),
          avatarUrl: user.avatarUrl,
          createdAt: user.createdAt,
        },
        stats: {
          points: finalPoints,
          reputation: reputationTier,
          itemsFound: foundPostsCount,
          itemsReturned: finalItemsReturned,
          lostReports: lostReportsCount,
          foundPosts: foundPostsCount,
          totalPosts,
          rank: rankCount + 1,
          totalMembers: totalUsers,
        },
        posts: {
          lost: lostItems,
          found: foundItems,
          total: totalPosts,
        },
        activities,
      },
    });
  } catch (error) {
    next(error);
  }
};

export default {
  register,
  login,
  getMe,
  getProfile,
};
