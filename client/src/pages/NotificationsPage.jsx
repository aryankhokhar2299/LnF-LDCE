import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Sparkles,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  Trophy,
  Check,
  CheckCheck,
  Clock,
  ExternalLink,
  Trash2,
  Mail,
  LogIn,
  Loader2
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { useAuth } from '../hooks/useAuth';
import { useNotifications } from '../hooks/useNotifications';
import { useToast } from '../hooks/useToast';
import { formatRelativeTime } from '../utils/formatters';
import EmptyState from '../components/ui/EmptyState';
import Button from '../components/ui/Button';

const TYPE_CONFIG = {
  possible_match: {
    label: 'Possible Match',
    icon: Sparkles,
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
    iconBgClass: 'bg-violet-100 text-violet-700 border-violet-200',
    dotClass: 'bg-violet-600',
  },
  post_interaction: {
    label: 'Post Interaction',
    icon: MessageSquare,
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    iconBgClass: 'bg-sky-100 text-sky-700 border-sky-200',
    dotClass: 'bg-sky-600',
  },
  item_status_update: {
    label: 'Item Status Update',
    icon: RefreshCw,
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    iconBgClass: 'bg-amber-100 text-amber-700 border-amber-200',
    dotClass: 'bg-amber-600',
  },
  owner_confirmation: {
    label: 'Owner Confirmation',
    icon: ShieldCheck,
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    iconBgClass: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    dotClass: 'bg-emerald-600',
  },
  points_earned: {
    label: 'Points Earned',
    icon: Trophy,
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-300',
    iconBgClass: 'bg-amber-100 text-amber-700 border-amber-200',
    dotClass: 'bg-amber-500',
  },
};

export const NotificationsPage = () => {
  const toast = useToast();
  const { user: authUser, isAuthenticated, isLoading: authLoading } = useAuth();
  const {
    notifications,
    unreadCount,
    fetchNotifications,
    markAsRead,
    markAsUnread,
    markAllAsRead,
    removeNotification,
    clearAllNotifications
  } = useNotifications();

  // Fetch latest notifications on page visit
  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Filter state
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'unread'
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | notification type

  // 1. Loading state while checking authentication
  if (authLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <Loader2 className="w-8 h-8 animate-spin text-ldce-700 mb-3" />
        <p className="text-sm font-medium text-slate-600">Loading notifications...</p>
      </div>
    );
  }

  // 2. Unauthenticated state: Clean login-required card (NO notifications, no badges, no mock data)
  if (!isAuthenticated || !authUser) {
    return (
      <div className="max-w-md mx-auto my-16 px-4">
        <Card className="text-center p-8 border border-slate-200 shadow-sm bg-white">
          <div className="w-14 h-14 bg-ldce-50 text-ldce-800 rounded-full flex items-center justify-center mx-auto mb-4 border border-ldce-200">
            <LogIn className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">
            Login to View Notifications
          </h2>
          <p className="text-sm text-slate-600 mb-6 leading-relaxed">
            Please log in to your LDCE account to view your notifications.
          </p>
          <Link to="/login">
            <Button id="login-required-btn" variant="primary" size="md" className="w-full">
              Login
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  // Filtered notifications list
  const filteredNotifications = useMemo(() => {
    return notifications.filter((item) => {
      if (activeTab === 'unread' && item.read) return false;
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      return true;
    });
  }, [notifications, activeTab, typeFilter]);

  const handleMarkAllRead = () => {
    markAllAsRead();
    toast.success('All notifications marked as read', 'Completed');
  };

  const handleClearAll = () => {
    clearAllNotifications();
    toast.info('All notifications cleared from your view', 'Cleared');
  };

  const handleToggleRead = (e, notif) => {
    e.stopPropagation();
    if (notif.read) {
      markAsUnread(notif.id);
      toast.info('Notification marked as unread');
    } else {
      markAsRead(notif.id);
      toast.success('Notification marked as read');
    }
  };

  const handleDeleteItem = (e, id) => {
    e.stopPropagation();
    removeNotification(id);
    toast.info('Notification removed');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5 pb-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Notifications
            </h1>
            {unreadCount > 0 && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-ldce-100 text-ldce-900 border border-ldce-200">
                {unreadCount} unread
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Real-time updates regarding match detections, campus inquiries, custody shifts, and karma points.
          </p>
        </div>

        {/* Global Action Buttons */}
        <div className="flex items-center gap-2 self-start sm:self-center">
          {notifications.length > 0 && (
            <>
              {unreadCount > 0 && (
                <Button
                  id="mark-all-read-btn"
                  variant="primary"
                  size="sm"
                  iconLeft={CheckCheck}
                  onClick={handleMarkAllRead}
                >
                  Mark all read
                </Button>
              )}
              <Button
                id="clear-all-notifs-btn"
                variant="ghost"
                size="sm"
                iconLeft={Trash2}
                onClick={handleClearAll}
                className="text-slate-500 hover:text-red-600 hover:bg-red-50 text-xs"
                title="Clear all notifications"
              >
                Clear all
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Control Bar: Tabs & Type Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-2.5 rounded-lg border border-slate-200">
        {/* Status Tabs */}
        <div className="flex items-center space-x-1">
          <button
            id="tab-all-notifs"
            onClick={() => setActiveTab('all')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              activeTab === 'all'
                ? 'bg-ldce-900 text-white shadow-xs font-semibold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            All ({notifications.length})
          </button>
          <button
            id="tab-unread-notifs"
            onClick={() => setActiveTab('unread')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 ${
              activeTab === 'unread'
                ? 'bg-ldce-900 text-white shadow-xs font-semibold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <span>Unread</span>
            {unreadCount > 0 && (
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                  activeTab === 'unread' ? 'bg-white text-ldce-900' : 'bg-ldce-100 text-ldce-800'
                }`}
              >
                {unreadCount}
              </span>
            )}
          </button>
        </div>

        {/* Type Filter Select */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400 font-medium hidden sm:inline">Type:</span>
          <select
            id="notif-type-select"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="text-xs border border-slate-200 rounded-md py-1.5 px-2 bg-slate-50 text-slate-700 focus:outline-none focus:ring-1 focus:ring-ldce-700"
          >
            <option value="all">All Types</option>
            <option value="possible_match">Possible Matches</option>
            <option value="post_interaction">Post Interactions</option>
            <option value="item_status_update">Status Updates</option>
            <option value="owner_confirmation">Owner Confirmations</option>
            <option value="points_earned">Points Earned</option>
          </select>
        </div>
      </div>

      {/* Notifications List Container (Clean compact list, NOT giant cards) */}
      {filteredNotifications.length > 0 ? (
        <div className="bg-white rounded-lg border border-slate-200 divide-y divide-slate-100 overflow-hidden shadow-subtle">
          {filteredNotifications.map((item) => {
            const config = TYPE_CONFIG[item.type] || TYPE_CONFIG.possible_match;
            const Icon = config.icon;

            return (
              <div
                key={item.id}
                id={`notification-row-${item.id}`}
                className={`group relative flex items-start gap-3 sm:gap-4 p-3.5 sm:p-4 transition-colors ${
                  !item.read
                    ? 'bg-slate-50/70 hover:bg-slate-100/70 border-l-4 border-l-ldce-800'
                    : 'bg-white hover:bg-slate-50/60 border-l-4 border-l-transparent'
                }`}
              >
                {/* Type Icon Badge */}
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${config.iconBgClass} shadow-2xs mt-0.5`}
                  title={config.label}
                >
                  <Icon className="w-4 h-4" />
                </div>

                {/* Main Content Area */}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${config.badgeClass}`}
                      >
                        {config.label}
                      </span>

                      {!item.read && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-ldce-800">
                          <span className={`w-1.5 h-1.5 rounded-full ${config.dotClass}`} />
                          Unread
                        </span>
                      )}
                    </div>

                    {/* Timestamp */}
                    <div className="flex items-center gap-1 text-[11px] text-slate-400 font-medium shrink-0">
                      <Clock className="w-3 h-3 text-slate-400" />
                      <span>{formatRelativeTime(item.timestamp)}</span>
                    </div>
                  </div>

                  {/* Title & Message */}
                  <h3
                    className={`text-sm tracking-tight ${
                      !item.read ? 'font-bold text-slate-900' : 'font-semibold text-slate-700'
                    }`}
                  >
                    {item.title}
                  </h3>

                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {item.message}
                  </p>

                  {/* Additional Metadata / Action Links */}
                  <div className="mt-2.5 flex flex-wrap items-center gap-3">
                    {item.link && (
                      <Link
                        to={item.link}
                        onClick={() => {
                          if (!item.read) markAsRead(item.id);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-ldce-800 hover:text-ldce-950 hover:underline"
                      >
                        <span>View Details</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    )}

                    {item.metadata?.badgeText && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded">
                        {item.metadata.badgeText}
                      </span>
                    )}

                    {item.metadata?.points && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 bg-amber-50 text-amber-800 border border-amber-200 rounded">
                        +{item.metadata.points} pts
                      </span>
                    )}
                  </div>
                </div>

                {/* Right Side Row Action Buttons */}
                <div className="flex items-center gap-1 shrink-0 self-center">
                  <button
                    id={`toggle-read-btn-${item.id}`}
                    onClick={(e) => handleToggleRead(e, item)}
                    title={item.read ? 'Mark as unread' : 'Mark as read'}
                    className={`p-1.5 rounded-md text-xs transition-colors ${
                      item.read
                        ? 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                        : 'text-ldce-700 hover:text-ldce-900 bg-ldce-50 hover:bg-ldce-100 border border-ldce-200'
                    }`}
                    aria-label={item.read ? 'Mark as unread' : 'Mark as read'}
                  >
                    {item.read ? (
                      <Mail className="w-4 h-4" />
                    ) : (
                      <Check className="w-4 h-4 stroke-[2.5]" />
                    )}
                  </button>

                  <button
                    id={`delete-notif-btn-${item.id}`}
                    onClick={(e) => handleDeleteItem(e, item.id)}
                    title="Dismiss notification"
                    className="p-1.5 rounded-md text-slate-300 hover:text-red-600 hover:bg-red-50 transition-colors"
                    aria-label="Dismiss notification"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Empty State */
        <EmptyState
          id="notifications-empty-state"
          icon={Bell}
          title={
            activeTab === 'unread'
              ? "You're all caught up!"
              : 'No notifications yet'
          }
          description={
            activeTab === 'unread'
              ? 'There are no unread notifications right now. Check back as new campus items and matches are posted.'
              : typeFilter !== 'all'
              ? `No notifications of type "${typeFilter.replace(/_/g, ' ')}" are available.`
              : "You'll see updates about matches, resolutions and activity here."
          }
          actionButton={
            activeTab === 'unread' && notifications.length > 0 ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setActiveTab('all')}
              >
                View All Notifications ({notifications.length})
              </Button>
            ) : typeFilter !== 'all' || activeTab !== 'all' ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setActiveTab('all');
                  setTypeFilter('all');
                }}
              >
                Clear Filters
              </Button>
            ) : null
          }
        />
      )}
    </div>
  );
};

export default NotificationsPage;
