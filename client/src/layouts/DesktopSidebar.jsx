import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  Compass,
  PlusCircle,
  HelpCircle,
  Bell,
  FolderOpen,
  Trophy,
  User,
  Building2,
  LogIn,
  UserPlus,
  LogOut
} from 'lucide-react';
import Avatar from '../components/ui/Avatar';
import { useAuth } from '../hooks/useAuth';
import { useNotifications } from '../hooks/useNotifications';

export const DesktopSidebar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { unreadCount } = useNotifications();

  const mainNav = [
    { name: 'Campus Feed', path: '/feed', icon: Compass },
    { name: 'Report Lost Item', path: '/lost/new', icon: HelpCircle },
    { name: 'Post Found Item', path: '/found/new', icon: PlusCircle },
    { name: 'Notifications', path: '/notifications', icon: Bell, badge: isAuthenticated ? unreadCount : 0 },
    { name: 'My Posts', path: '/my-posts', icon: FolderOpen },
    { name: 'Leaderboard', path: '/leaderboard', icon: Trophy },
    { name: 'My Profile', path: '/profile', icon: User },
  ];

  return (
    <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 z-30 bg-white border-r border-slate-200">
      {/* Brand Header */}
      <div className="h-16 flex items-center px-5 border-b border-slate-100">
        <NavLink to="/" className="flex items-center space-x-3 group">
          <img
            src="/ldce-logo.png"
            alt="L.D. College of Engineering Logo"
            className="w-9 h-9 object-contain rounded-full shadow-subtle group-hover:scale-105 transition-transform"
          />
          <div className="flex flex-col">
            <span className="text-sm font-bold text-slate-900 tracking-tight">
              LnF LDCE
            </span>
            <span className="text-[11px] text-slate-500 font-medium truncate max-w-[145px]">
              L.D. College of Engg.
            </span>
          </div>
        </NavLink>
      </div>

      {/* Campus Notice Pill */}
      <div className="px-4 py-3 bg-slate-50/70 border-b border-slate-100">
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <Building2 className="w-3.5 h-3.5 text-ldce-700 shrink-0" />
          <span className="truncate">Lost and Found Portal</span>
        </div>
      </div>

      {/* Main Navigation */}
      <div className="flex-1 flex flex-col justify-between overflow-y-auto px-3 py-4 space-y-6">
        <nav className="space-y-1">
          <div className="px-2.5 pb-2 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
            Navigation
          </div>
          {mainNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) => `
                  flex items-center justify-between px-3 py-2 rounded-md text-sm font-medium transition-colors
                  ${isActive
                    ? 'bg-ldce-50 text-ldce-900 border border-ldce-200/80 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent'
                  }
                `}
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0 text-slate-500 group-hover:text-slate-800" />
                  <span>{item.name}</span>
                </div>
                {item.badge > 0 && (
                  <span className="inline-flex items-center justify-center px-1.5 py-0.5 text-[11px] font-bold leading-none text-white bg-ldce-800 rounded-full shadow-xs">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* User Status Footer */}
      <div className="p-3.5 border-t border-slate-100 bg-white">
        {isAuthenticated ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Link to="/profile" className="flex items-center space-x-2.5 min-w-0 group">
                <Avatar name={user.name} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-900 truncate group-hover:text-ldce-800">
                    {user.name}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate capitalize">
                    LDCE {user.role}
                  </p>
                </div>
              </Link>
              <button
                onClick={logout}
                title="Sign Out"
                className="text-slate-400 hover:text-red-700 p-1 rounded hover:bg-slate-100"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span className="font-medium">Student / Staff Access</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Link
                to="/login"
                className="flex items-center justify-center gap-1.5 py-1.5 px-2 bg-ldce-900 text-white rounded text-xs font-medium hover:bg-ldce-800 transition-colors shadow-subtle"
              >
                <LogIn className="w-3 h-3" />
                <span>Login</span>
              </Link>
              <Link
                to="/register"
                className="flex items-center justify-center gap-1.5 py-1.5 px-2 bg-white text-slate-700 border border-slate-300 rounded text-xs font-medium hover:bg-slate-50 transition-colors"
              >
                <UserPlus className="w-3 h-3" />
                <span>Register</span>
              </Link>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};

export default DesktopSidebar;
