import React from 'react';
import { Outlet, useLocation, Link } from 'react-router-dom';
import DesktopSidebar from './DesktopSidebar';
import MobileHeader from './MobileHeader';
import MobileBottomNav from './MobileBottomNav';
import { Plus, Search } from 'lucide-react';
import Button from '../components/ui/Button';

export const AppLayout = () => {
  const location = useLocation();

  // Simple title map for desktop topbar
  const routeTitles = {
    '/': 'Overview',
    '/feed': 'Campus Items Feed',
    '/found/new': 'Report Found Item',
    '/lost/new': 'Report Lost Item',
    '/notifications': 'Campus Notifications',
    '/profile': 'Student / Faculty Profile',
    '/my-posts': 'My Reported Items',
    '/leaderboard': 'Community Leaderboard',
  };

  const currentTitle = routeTitles[location.pathname] || 'Item Details';

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 flex flex-col">
      {/* Mobile Top Header */}
      <MobileHeader />

      {/* Desktop Persistent Sidebar */}
      <DesktopSidebar />

      {/* Main Content Area */}
      <div className="md:pl-64 flex flex-col flex-1 pb-16 md:pb-0">
        {/* Desktop Topbar */}
        <header className="hidden md:flex h-16 items-center justify-between px-8 bg-white border-b border-slate-200 sticky top-0 z-20">
          <div className="flex items-center space-x-3">
            <h1 className="text-lg font-semibold text-slate-900 tracking-tight">
              {currentTitle}
            </h1>
            <span className="text-xs text-slate-400 font-normal">|</span>
            <span className="text-xs text-slate-500">L.D. College of Engineering</span>
          </div>

          <div className="flex items-center space-x-3">
            <Link to="/feed">
              <Button variant="secondary" size="sm" iconLeft={Search}>
                Browse Feed
              </Button>
            </Link>
            <Link to="/lost/new">
              <Button variant="outline" size="sm">
                Lost Item
              </Button>
            </Link>
            <Link to="/found/new">
              <Button variant="primary" size="sm" iconLeft={Plus}>
                Found Item
              </Button>
            </Link>
          </div>
        </header>

        {/* Page Content Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 w-full max-w-[1680px] mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <MobileBottomNav />
    </div>
  );
};

export default AppLayout;
