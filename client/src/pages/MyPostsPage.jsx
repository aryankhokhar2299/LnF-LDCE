import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { 
  HelpCircle, 
  PlusCircle, 
  MapPin, 
  Calendar, 
  CheckCircle2, 
  Trash2, 
  ExternalLink,
  Sparkles,
  Archive,
  RotateCcw,
  Check,
  Clock,
  Filter,
  LogIn,
  Loader2,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { useToast } from '../hooks/useToast';
import { useItems } from '../hooks/useItems';
import { useAuth } from '../hooks/useAuth';
import { itemsApi } from '../services/api';
import { formatDate } from '../utils/formatters';

const STATUS_CONFIG = {
  active: {
    label: 'Active',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    icon: Clock,
  },
  possible_match: {
    label: 'Possible Match',
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
    icon: Sparkles,
  },
  resolved: {
    label: 'Resolved',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: CheckCircle2,
  },
  closed: {
    label: 'Closed',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-300',
    icon: Archive,
  },
};

export const MyPostsPage = () => {
  const toast = useToast();
  const { user: authUser, isAuthenticated, isLoading: authLoading, logout } = useAuth();
  const { findMatchesForLostItem, updateItemStatus, deleteItem } = useItems();

  // User posts fetched from secure backend API
  const [myLostItems, setMyLostItems] = useState([]);
  const [myFoundItems, setMyFoundItems] = useState([]);
  const [isLoadingPosts, setIsLoadingPosts] = useState(true);
  const [fetchError, setFetchError] = useState(null);

  // Primary tab: 'all' | 'lost' | 'found'
  const [typeTab, setTypeTab] = useState('all');
  
  // Status filter: 'all' | 'active' | 'possible_match' | 'resolved' | 'closed'
  const [statusFilter, setStatusFilter] = useState('all');

  // Confirmation dialog state
  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    action: null, // 'delete' | 'resolve' | 'close'
    itemId: null,
    itemTitle: '',
    postType: 'lost',
    title: '',
    message: '',
    confirmLabel: 'Confirm',
    confirmVariant: 'danger',
  });

  // Securely fetch only the authenticated user's posts from the backend
  const fetchMyPosts = useCallback(async () => {
    if (!isAuthenticated || !authUser) {
      setMyLostItems([]);
      setMyFoundItems([]);
      setIsLoadingPosts(false);
      return;
    }

    setIsLoadingPosts(true);
    setFetchError(null);

    try {
      const res = await itemsApi.getMyPosts();
      setMyLostItems(res.lostItems || []);
      setMyFoundItems(res.foundItems || []);
    } catch (err) {
      console.error('[MyPostsPage] Failed to fetch user posts:', err);
      if (err.status === 401 || err.message?.includes('Not authorized') || err.message?.includes('401')) {
        logout();
        return;
      }
      setFetchError('Unable to load your posts at this time. Please try refreshing.');
    } finally {
      setIsLoadingPosts(false);
    }
  }, [isAuthenticated, authUser, logout]);

  useEffect(() => {
    fetchMyPosts();
  }, [fetchMyPosts]);

  // Synthesize and normalize authenticated user's posts (lost + found)
  // Double-checks that owner ID strictly matches authenticated user ID
  const allUserPosts = useMemo(() => {
    if (!authUser) return [];

    const currentUserId = String(authUser._id || authUser.id);

    // 1. User Lost Items
    const userLost = (myLostItems || [])
      .filter((item) => {
        const ownerId = item.reportedBy?._id || item.reportedBy?.id || item.reportedBy;
        return ownerId && String(ownerId) === currentUserId;
      })
      .map((item) => {
        const matches = findMatchesForLostItem ? findMatchesForLostItem(item) : [];
        let resolvedStatus = item.status || 'active';
        if (resolvedStatus === 'active' && matches.length > 0) {
          resolvedStatus = 'possible_match';
        }

        return {
          ...item,
          id: item.id || item._id,
          postType: 'lost',
          date: item.dateLost || formatDate(item.createdAt) || 'Recent',
          status: resolvedStatus,
          matchesCount: matches.length,
          highestScore: matches.length > 0 ? matches[0].percentage : null,
        };
      });

    // 2. User Found Items
    const userFound = (myFoundItems || [])
      .filter((it) => {
        const finderId = it.foundBy?._id || it.foundBy?.id || it.foundBy;
        return finderId && String(finderId) === currentUserId;
      })
      .map((it) => {
        return {
          ...it,
          id: it.id || it._id,
          postType: 'found',
          date: it.dateFound || formatDate(it.createdAt) || 'Recent',
          status: it.status || 'active',
          matchesCount: 0,
          highestScore: null,
        };
      });

    return [...userLost, ...userFound].sort((a, b) => {
      const dateA = new Date(a.createdAt || a.dateLost || a.dateFound || 0).getTime();
      const dateB = new Date(b.createdAt || b.dateLost || b.dateFound || 0).getTime();
      return dateB - dateA;
    });
  }, [myLostItems, myFoundItems, authUser, findMatchesForLostItem]);

  // Filtered items based on active tab and status
  const filteredPosts = useMemo(() => {
    return allUserPosts.filter((post) => {
      // Type filter
      if (typeTab === 'lost' && post.postType !== 'lost') return false;
      if (typeTab === 'found' && post.postType !== 'found') return false;

      // Status filter
      if (statusFilter !== 'all' && post.status !== statusFilter) return false;

      return true;
    });
  }, [allUserPosts, typeTab, statusFilter]);

  // Count totals for badges
  const counts = useMemo(() => {
    return {
      all: allUserPosts.length,
      lost: allUserPosts.filter((p) => p.postType === 'lost').length,
      found: allUserPosts.filter((p) => p.postType === 'found').length,
      active: allUserPosts.filter((p) => p.status === 'active').length,
      possible_match: allUserPosts.filter((p) => p.status === 'possible_match').length,
      resolved: allUserPosts.filter((p) => p.status === 'resolved').length,
      closed: allUserPosts.filter((p) => p.status === 'closed').length,
    };
  }, [allUserPosts]);

  // Handlers for post actions with confirmation dialog
  const promptDelete = (item) => {
    setConfirmDialog({
      isOpen: true,
      action: 'delete',
      itemId: item.id || item._id,
      itemTitle: item.title,
      postType: item.postType,
      title: 'Delete Notice?',
      message: `Are you sure you want to permanently delete "${item.title}"? This cannot be undone and will cancel all match notifications.`,
      confirmLabel: 'Delete Permanently',
      confirmVariant: 'danger',
    });
  };

  const promptResolve = (item) => {
    setConfirmDialog({
      isOpen: true,
      action: 'resolve',
      itemId: item.id || item._id,
      itemTitle: item.title,
      postType: item.postType,
      title: 'Confirm Item Resolution?',
      message: `Has "${item.title}" been successfully returned and verified by the rightful owner? This will mark the notice as Resolved.`,
      confirmLabel: 'Confirm Return',
      confirmVariant: 'primary',
    });
  };

  const promptClose = (item) => {
    setConfirmDialog({
      isOpen: true,
      action: 'close',
      itemId: item.id || item._id,
      itemTitle: item.title,
      postType: item.postType,
      title: 'Withdraw Notice?',
      message: `Are you sure you want to close "${item.title}"? It will be archived and will no longer appear on the campus feed.`,
      confirmLabel: 'Withdraw & Close',
      confirmVariant: 'danger',
    });
  };

  const handleConfirmAction = async () => {
    const { action, itemId, itemTitle, postType } = confirmDialog;
    if (!itemId) return;

    if (action === 'delete') {
      try {
        if (postType === 'lost') {
          await itemsApi.deleteLost(itemId);
          setMyLostItems((prev) => prev.filter((it) => (it.id || it._id) !== itemId));
        } else {
          await itemsApi.deleteFound(itemId);
          setMyFoundItems((prev) => prev.filter((it) => (it.id || it._id) !== itemId));
        }
        deleteItem(itemId);
        toast.info(`"${itemTitle}" was deleted.`);
      } catch (_err) {
        toast.error('Failed to delete post. Please try again.');
      }
    } else if (action === 'resolve') {
      try {
        if (postType === 'lost') {
          await itemsApi.updateLost(itemId, { status: 'resolved' });
          setMyLostItems((prev) =>
            prev.map((it) => ((it.id || it._id) === itemId ? { ...it, status: 'resolved' } : it))
          );
        } else {
          await itemsApi.updateFound(itemId, { status: 'resolved' });
          setMyFoundItems((prev) =>
            prev.map((it) => ((it.id || it._id) === itemId ? { ...it, status: 'resolved' } : it))
          );
        }
        updateItemStatus(itemId, 'resolved');
        toast.success(`"${itemTitle}" marked as resolved! Points credited to community record.`, 'Return Confirmed');
      } catch (_err) {
        toast.error('Failed to update post status.');
      }
    } else if (action === 'close') {
      try {
        if (postType === 'lost') {
          await itemsApi.updateLost(itemId, { status: 'closed' });
          setMyLostItems((prev) =>
            prev.map((it) => ((it.id || it._id) === itemId ? { ...it, status: 'closed' } : it))
          );
        } else {
          await itemsApi.updateFound(itemId, { status: 'closed' });
          setMyFoundItems((prev) =>
            prev.map((it) => ((it.id || it._id) === itemId ? { ...it, status: 'closed' } : it))
          );
        }
        updateItemStatus(itemId, 'closed');
        toast.info(`"${itemTitle}" has been closed.`);
      } catch (_err) {
        toast.error('Failed to close post.');
      }
    }

    setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
  };

  const handleReactivate = async (item) => {
    const itemId = item.id || item._id;
    try {
      if (item.postType === 'lost') {
        await itemsApi.updateLost(itemId, { status: 'active' });
        setMyLostItems((prev) =>
          prev.map((it) => ((it.id || it._id) === itemId ? { ...it, status: 'active' } : it))
        );
      } else {
        await itemsApi.updateFound(itemId, { status: 'active' });
        setMyFoundItems((prev) =>
          prev.map((it) => ((it.id || it._id) === itemId ? { ...it, status: 'active' } : it))
        );
      }
      updateItemStatus(itemId, 'active');
      toast.success(`"${item.title}" is now active again.`);
    } catch (_err) {
      toast.error('Failed to reactivate post.');
    }
  };

  // 1. Loading State while checking auth
  if (authLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <Loader2 className="w-8 h-8 animate-spin text-ldce-700 mb-3" />
        <p className="text-sm font-medium text-slate-600">Loading your posts...</p>
      </div>
    );
  }

  // 2. Unauthenticated State: Clean login-required card
  if (!isAuthenticated || !authUser) {
    return (
      <div className="max-w-md mx-auto my-16 px-4">
        <Card className="text-center p-8 border border-slate-200 shadow-sm bg-white">
          <div className="w-14 h-14 bg-ldce-50 text-ldce-800 rounded-full flex items-center justify-center mx-auto mb-4 border border-ldce-200">
            <LogIn className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">
            Login to View Your Posts
          </h2>
          <p className="text-sm text-slate-600 mb-6 leading-relaxed">
            Please log in to your account to see the lost and found items you have posted.
          </p>
          <Link to="/login">
            <Button id="login-redirect-btn" variant="primary" size="md" className="w-full">
              Login
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-10">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              My Campus Posts
            </h1>
            {!isLoadingPosts && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                {allUserPosts.length} posts
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Manage your reported lost belongings, found item contributions, and match resolutions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link to="/lost/new">
            <Button id="new-lost-btn" variant="outline" size="sm" iconLeft={HelpCircle}>
              Report Lost
            </Button>
          </Link>
          <Link to="/found/new">
            <Button id="new-found-btn" variant="primary" size="sm" iconLeft={PlusCircle}>
              Post Found
            </Button>
          </Link>
        </div>
      </div>

      {/* Loading state for posts */}
      {isLoadingPosts ? (
        <div className="flex flex-col items-center justify-center py-20 text-center bg-white rounded-lg border border-slate-200 p-8 shadow-2xs">
          <Loader2 className="w-8 h-8 animate-spin text-ldce-700 mb-3" />
          <p className="text-sm font-medium text-slate-600">Loading your posts...</p>
        </div>
      ) : fetchError ? (
        /* Error State */
        <div className="bg-white rounded-lg border border-slate-200 p-8 text-center shadow-2xs max-w-lg mx-auto">
          <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-3">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900 mb-1">Unable to Load Posts</h3>
          <p className="text-xs text-slate-600 mb-4">{fetchError}</p>
          <Button
            variant="secondary"
            size="sm"
            iconLeft={RefreshCw}
            onClick={fetchMyPosts}
          >
            Try Again
          </Button>
        </div>
      ) : allUserPosts.length === 0 ? (
        /* Empty State when logged in user has zero posts */
        <EmptyState
          id="my-posts-empty-state"
          icon={HelpCircle}
          title="No posts yet"
          description="Posts you report or find will appear here."
          actionButton={
            <div className="flex items-center justify-center gap-3 flex-wrap">
              <Link to="/lost/new">
                <Button variant="outline" size="sm" iconLeft={HelpCircle}>
                  Report Lost Item
                </Button>
              </Link>
              <Link to="/found/new">
                <Button variant="primary" size="sm" iconLeft={PlusCircle}>
                  Post Found Item
                </Button>
              </Link>
            </div>
          }
        />
      ) : (
        <>
          {/* Control Bar: Type Tabs & Status Filter */}
          <div className="space-y-3 bg-white p-3 sm:p-4 rounded-lg border border-slate-200 shadow-2xs">
            {/* Type Tabs */}
            <div className="flex items-center justify-between flex-wrap gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-1.5 overflow-x-auto">
                <button
                  id="tab-type-all"
                  onClick={() => setTypeTab('all')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    typeTab === 'all'
                      ? 'bg-ldce-900 text-white font-semibold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  All Posts ({counts.all})
                </button>
                <button
                  id="tab-type-lost"
                  onClick={() => setTypeTab('lost')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 ${
                    typeTab === 'lost'
                      ? 'bg-ldce-900 text-white font-semibold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <HelpCircle className="w-3.5 h-3.5 text-rose-500" />
                  <span>Lost Reports ({counts.lost})</span>
                </button>
                <button
                  id="tab-type-found"
                  onClick={() => setTypeTab('found')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 ${
                    typeTab === 'found'
                      ? 'bg-ldce-900 text-white font-semibold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <PlusCircle className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Found Items ({counts.found})</span>
                </button>
              </div>

              {/* Quick Clear Filter */}
              {statusFilter !== 'all' && (
                <button
                  onClick={() => setStatusFilter('all')}
                  className="text-xs text-ldce-700 hover:underline font-medium"
                >
                  Reset Status Filter
                </button>
              )}
            </div>

            {/* Status Filter Chips */}
            <div className="flex items-center gap-2 flex-wrap text-xs">
              <span className="text-slate-400 font-medium flex items-center gap-1 text-[11px] uppercase tracking-wider">
                <Filter className="w-3 h-3" />
                Status:
              </span>

              <button
                id="status-filter-all"
                onClick={() => setStatusFilter('all')}
                className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${
                  statusFilter === 'all'
                    ? 'bg-slate-900 text-white border-slate-900 font-semibold'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                All Statuses ({counts.all})
              </button>

              <button
                id="status-filter-active"
                onClick={() => setStatusFilter('active')}
                className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors flex items-center gap-1 ${
                  statusFilter === 'active'
                    ? 'bg-sky-600 text-white border-sky-600 font-semibold'
                    : 'bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100'
                }`}
              >
                <Clock className="w-3 h-3" />
                <span>Active ({counts.active})</span>
              </button>

              <button
                id="status-filter-possible_match"
                onClick={() => setStatusFilter('possible_match')}
                className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors flex items-center gap-1 ${
                  statusFilter === 'possible_match'
                    ? 'bg-violet-600 text-white border-violet-600 font-semibold'
                    : 'bg-violet-50 text-violet-700 border-violet-200 hover:bg-violet-100'
                }`}
              >
                <Sparkles className="w-3 h-3" />
                <span>Possible Match ({counts.possible_match})</span>
              </button>

              <button
                id="status-filter-resolved"
                onClick={() => setStatusFilter('resolved')}
                className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors flex items-center gap-1 ${
                  statusFilter === 'resolved'
                    ? 'bg-emerald-600 text-white border-emerald-600 font-semibold'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                }`}
              >
                <CheckCircle2 className="w-3 h-3" />
                <span>Resolved ({counts.resolved})</span>
              </button>

              <button
                id="status-filter-closed"
                onClick={() => setStatusFilter('closed')}
                className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors flex items-center gap-1 ${
                  statusFilter === 'closed'
                    ? 'bg-slate-700 text-white border-slate-700 font-semibold'
                    : 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200'
                }`}
              >
                <Archive className="w-3 h-3" />
                <span>Closed ({counts.closed})</span>
              </button>
            </div>
          </div>

          {/* Post List */}
          {filteredPosts.length > 0 ? (
            <div className="space-y-3">
              {filteredPosts.map((post) => {
                const statusCfg = STATUS_CONFIG[post.status] || STATUS_CONFIG.active;
                const StatusIcon = statusCfg.icon;
                const isLost = post.postType === 'lost';

                return (
                  <Card 
                    key={post.id} 
                    id={`post-card-${post.id}`}
                    className="overflow-hidden border border-slate-200 hover:border-slate-300 transition-all shadow-subtle bg-white"
                  >
                    <div className="p-4 sm:p-5 flex flex-col sm:flex-row items-start gap-4">
                      {/* Item Image Thumbnail */}
                      <div className="w-full sm:w-28 h-28 rounded-md bg-slate-100 border border-slate-200 overflow-hidden shrink-0">
                        {post.image ? (
                          <img
                            src={post.image}
                            alt={post.title}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = 'https://images.unsplash.com/photo-1584438784894-089d6a62b8fa?w=400';
                            }}
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-400">
                            {isLost ? <HelpCircle className="w-8 h-8" /> : <PlusCircle className="w-8 h-8" />}
                          </div>
                        )}
                      </div>

                      {/* Main Details */}
                      <div className="flex-1 min-w-0 space-y-2">
                        {/* Top Row: Type Badge + Status Badge + Date */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                                isLost
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              }`}
                            >
                              {isLost ? 'Lost Report' : 'Found Post'}
                            </span>

                            <span
                              className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border flex items-center gap-1 ${statusCfg.badgeClass}`}
                            >
                              <StatusIcon className="w-3 h-3" />
                              <span>{statusCfg.label}</span>
                            </span>

                            {post.matchesCount > 0 && post.status !== 'resolved' && post.status !== 'closed' && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 bg-violet-100 text-violet-800 border border-violet-200 rounded-full flex items-center gap-1">
                                <Sparkles className="w-2.5 h-2.5" />
                                {post.matchesCount} Candidate Match{post.matchesCount === 1 ? '' : 'es'}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1 text-[11px] text-slate-400 font-medium shrink-0">
                            <Calendar className="w-3 h-3" />
                            <span>{post.date}</span>
                          </div>
                        </div>

                        {/* Title & Description */}
                        <div>
                          <h3 className="text-base font-bold text-slate-900 tracking-tight leading-snug">
                            {post.title}
                          </h3>
                          <p className="text-xs text-slate-600 line-clamp-2 mt-1 leading-relaxed">
                            {post.description}
                          </p>
                        </div>

                        {/* Campus Location Info */}
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium pt-0.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">
                            {post.location} {post.subLocation ? `• ${post.subLocation}` : ''}
                          </span>
                        </div>

                        {/* Action Bar */}
                        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Link to={`/item/${post.id}`}>
                              <Button variant="ghost" size="sm" iconRight={ExternalLink} className="text-xs">
                                View Notice
                              </Button>
                            </Link>
                          </div>

                          {/* Management Controls */}
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {post.status !== 'resolved' && post.status !== 'closed' && (
                              <>
                                <Button
                                  id={`resolve-btn-${post.id}`}
                                  variant="secondary"
                                  size="sm"
                                  iconLeft={Check}
                                  onClick={() => promptResolve(post)}
                                  className="text-xs text-emerald-800 border-emerald-200 hover:bg-emerald-50"
                                  title="Mark as returned and resolved"
                                >
                                  Mark Resolved
                                </Button>

                                <Button
                                  id={`close-btn-${post.id}`}
                                  variant="ghost"
                                  size="sm"
                                  iconLeft={Archive}
                                  onClick={() => promptClose(post)}
                                  className="text-xs text-slate-500 hover:text-slate-800"
                                  title="Withdraw post"
                                >
                                  Close
                                </Button>
                              </>
                            )}

                            {(post.status === 'resolved' || post.status === 'closed') && (
                              <Button
                                id={`reactivate-btn-${post.id}`}
                                variant="secondary"
                                size="sm"
                                iconLeft={RotateCcw}
                                onClick={() => handleReactivate(post)}
                                className="text-xs"
                                title="Re-open notice"
                              >
                                Reactivate
                              </Button>
                            )}

                            <button
                              id={`delete-btn-${post.id}`}
                              onClick={() => promptDelete(post)}
                              title="Delete post"
                              className="p-1.5 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors ml-1"
                              aria-label="Delete post"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          ) : (
            /* Filter Empty State (when user has posts, but none match current filter tab/status) */
            <EmptyState
              id="my-posts-filter-empty-state"
              icon={statusFilter === 'possible_match' ? Sparkles : Filter}
              title={
                statusFilter !== 'all'
                  ? `No ${statusFilter.replace('_', ' ')} posts found`
                  : `No ${typeTab} items found`
              }
              description="No posts match your currently selected filters. Clear the filter to see your other notices."
              actionButton={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setTypeTab('all');
                    setStatusFilter('all');
                  }}
                >
                  Reset Filters
                </Button>
              }
            />
          )}
        </>
      )}

      {/* Confirmation Modal for Destructive Actions */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        title={confirmDialog.title}
        message={confirmDialog.message}
        confirmLabel={confirmDialog.confirmLabel}
        confirmVariant={confirmDialog.confirmVariant}
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmDialog((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
};

export default MyPostsPage;
