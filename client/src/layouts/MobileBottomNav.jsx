import React from 'react';
import { NavLink } from 'react-router-dom';
import { Compass, HelpCircle, PlusCircle, FolderOpen, Trophy } from 'lucide-react';

export const MobileBottomNav = () => {
  const navItems = [
    { label: 'Feed', path: '/feed', icon: Compass },
    { label: 'Lost', path: '/lost/new', icon: HelpCircle },
    { label: 'Found', path: '/found/new', icon: PlusCircle, isPrimary: true },
    { label: 'My Posts', path: '/my-posts', icon: FolderOpen },
    { label: 'Ranks', path: '/leaderboard', icon: Trophy },
  ];

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-slate-200 px-2 py-1.5 flex items-center justify-around shadow-[0_-2px_10px_rgba(0,0,0,0.03)]">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) => `
              flex flex-col items-center justify-center py-1 px-2.5 rounded-md min-w-[56px] transition-colors
              ${isActive ? 'text-ldce-900 font-semibold' : 'text-slate-500 hover:text-slate-900'}
            `}
          >
            {item.isPrimary ? (
              <div className="w-8 h-8 rounded-full bg-ldce-900 text-white flex items-center justify-center -mt-3 shadow-subtle border-2 border-white">
                <Icon className="w-4 h-4" />
              </div>
            ) : (
              <Icon className="w-5 h-5 mb-0.5" />
            )}
            <span className="text-[10px] tracking-tight">{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
};

export default MobileBottomNav;
