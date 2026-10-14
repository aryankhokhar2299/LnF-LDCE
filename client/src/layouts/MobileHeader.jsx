import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import { Bell, LogIn } from 'lucide-react';
import Avatar from '../components/ui/Avatar';
import { useAuth } from '../hooks/useAuth';
import { useNotifications } from '../hooks/useNotifications';

export const MobileHeader = () => {
  const { user, isAuthenticated } = useAuth();
  const { unreadCount } = useNotifications();

  return (
    <header className="md:hidden sticky top-0 z-20 bg-white border-b border-slate-200 px-4 h-14 flex items-center justify-between">
      <NavLink to="/" className="flex items-center space-x-2.5">
        <img
          src="/ldce-logo.png"
          alt="L.D. College of Engineering Logo"
          className="w-8 h-8 object-contain rounded-full shadow-subtle"
        />
        <div className="flex flex-col">
          <span className="text-sm font-bold text-slate-900 tracking-tight leading-none">
            LnF LDCE
          </span>
          <span className="text-[10px] text-slate-500 font-medium">
            L.D. College of Engg.
          </span>
        </div>
      </NavLink>

      <div className="flex items-center space-x-2">
        <NavLink
          to="/notifications"
          className="p-2 text-slate-600 hover:text-slate-900 rounded-md hover:bg-slate-100 relative"
          aria-label={`Notifications ${unreadCount > 0 ? `(${unreadCount} unread)` : ''}`}
        >
          <Bell className="w-5 h-5" />
          {isAuthenticated && unreadCount > 0 && (
            <span className="absolute top-1 right-1 min-w-[17px] h-[17px] px-1 bg-ldce-800 text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none shadow-xs">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </NavLink>

        {isAuthenticated ? (
          <NavLink to="/profile" className="p-0.5" aria-label="Profile">
            <Avatar name={user?.name || 'LDCE Member'} size="sm" />
          </NavLink>
        ) : (
          <Link
            to="/login"
            className="flex items-center gap-1 text-xs font-semibold text-ldce-900 bg-ldce-50 border border-ldce-200 px-2.5 py-1 rounded-md"
          >
            <LogIn className="w-3 h-3" />
            <span>Login</span>
          </Link>
        )}
      </div>
    </header>
  );
};

export default MobileHeader;
