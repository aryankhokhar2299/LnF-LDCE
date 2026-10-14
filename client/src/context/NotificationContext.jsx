import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { notificationsApi } from '../services/api';

const NotificationContext = createContext(null);

export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  // Clear legacy mock notifications from localStorage if present
  useEffect(() => {
    try {
      localStorage.removeItem('lnf_ldce_notifications_v1');
    } catch (_) {}
  }, []);

  // Fetch real notifications for authenticated user from backend
  const fetchNotifications = useCallback(async () => {
    const token = localStorage.getItem('lnf_ldce_token');
    if (!token) {
      setNotifications([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const res = await notificationsApi.getAll();
      if (res && res.notifications && Array.isArray(res.notifications)) {
        const formatted = res.notifications.map((n) => ({
          id: n._id || n.id,
          type: n.type || 'item_status_update',
          title: n.title,
          message: n.message,
          timestamp: n.createdAt,
          read: Boolean(n.read),
          link: n.link || '',
          metadata: n.metadata || {},
        }));
        setNotifications(formatted);
      } else {
        setNotifications([]);
      }
    } catch (err) {
      console.warn('[NotificationContext] Failed to fetch notifications:', err.message);
      setNotifications([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Sync on token changes, window focus, auth events, or polling interval
  useEffect(() => {
    fetchNotifications();

    const handleAuthChange = () => {
      fetchNotifications();
    };

    window.addEventListener('auth:login', handleAuthChange);
    window.addEventListener('auth:logout', handleAuthChange);
    window.addEventListener('auth:unauthorized', handleAuthChange);
    window.addEventListener('storage', handleAuthChange);
    window.addEventListener('focus', handleAuthChange);

    // Poll every 8 seconds while user has active session
    const interval = setInterval(() => {
      const token = typeof window !== 'undefined' ? localStorage.getItem('lnf_ldce_token') : null;
      if (token) {
        fetchNotifications();
      }
    }, 8000);

    return () => {
      clearInterval(interval);
      window.removeEventListener('auth:login', handleAuthChange);
      window.removeEventListener('auth:logout', handleAuthChange);
      window.removeEventListener('auth:unauthorized', handleAuthChange);
      window.removeEventListener('storage', handleAuthChange);
      window.removeEventListener('focus', handleAuthChange);
    };
  }, [fetchNotifications]);

  // Mark single notification as read
  const markAsRead = useCallback(async (id) => {
    setNotifications((prev) =>
      prev.map((notif) => (notif.id === id ? { ...notif, read: true } : notif))
    );
    try {
      await notificationsApi.markAsRead(id);
    } catch (err) {
      console.warn('[NotificationContext] Failed to mark as read on backend:', err.message);
    }
  }, []);

  // Mark single notification as unread (local optimistic state)
  const markAsUnread = useCallback((id) => {
    setNotifications((prev) =>
      prev.map((notif) => (notif.id === id ? { ...notif, read: false } : notif))
    );
  }, []);

  // Toggle single notification read/unread
  const toggleRead = useCallback(async (id) => {
    const target = notifications.find((n) => n.id === id);
    if (!target) return;
    if (!target.read) {
      await markAsRead(id);
    } else {
      markAsUnread(id);
    }
  }, [notifications, markAsRead, markAsUnread]);

  // Mark all notifications as read
  const markAllAsRead = useCallback(async () => {
    setNotifications((prev) =>
      prev.map((notif) => ({ ...notif, read: true }))
    );
    try {
      await notificationsApi.markAllAsRead();
    } catch (err) {
      console.warn('[NotificationContext] Failed to mark all as read on backend:', err.message);
    }
  }, []);

  // Remove single notification
  const removeNotification = useCallback(async (id) => {
    setNotifications((prev) => prev.filter((notif) => notif.id !== id));
    try {
      await notificationsApi.delete(id);
    } catch (err) {
      console.warn('[NotificationContext] Failed to delete notification on backend:', err.message);
    }
  }, []);

  // Clear all notifications for current authenticated user
  const clearAllNotifications = useCallback(async () => {
    setNotifications([]);
    try {
      await notificationsApi.clearAll();
    } catch (err) {
      console.warn('[NotificationContext] Failed to clear all notifications on backend:', err.message);
    }
  }, []);

  // Reset notifications to empty state
  const resetNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  // Unread count strictly for authenticated user (0 if logged out)
  const unreadCount = useMemo(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('lnf_ldce_token') : null;
    if (!token) return 0;
    return notifications.filter((notif) => !notif.read).length;
  }, [notifications]);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        isLoading,
        fetchNotifications,
        markAsRead,
        markAsUnread,
        toggleRead,
        markAllAsRead,
        removeNotification,
        clearAllNotifications,
        resetNotifications
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};

export default NotificationProvider;
