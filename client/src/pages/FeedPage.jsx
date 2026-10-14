import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { 
  PlusCircle, 
  Building2, 
  ShieldCheck, 
  RefreshCw 
} from 'lucide-react';
import { SearchBar, FilterBar, ItemFeed } from '../components/feed';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { useItems } from '../hooks/useItems';

export const FeedPage = () => {
  const { items: foundItems, lostItems, isLoading: isContextLoading, error, refreshItems } = useItems();

  const [activeTab, setActiveTab] = useState('all'); // 'all', 'found', 'lost'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Categories');
  const [selectedLocation, setSelectedLocation] = useState('All Locations');
  const [selectedDate, setSelectedDate] = useState('all');
  const [isLoading, setIsLoading] = useState(false);

  // Combine items according to active tab
  const allItems = useMemo(() => {
    const taggedFound = (foundItems || []).map((it) => ({ ...it, type: 'found' }));
    const taggedLost = (lostItems || []).map((it) => ({ ...it, type: 'lost' }));

    if (activeTab === 'found') return taggedFound;
    if (activeTab === 'lost') return taggedLost;
    return [...taggedFound, ...taggedLost].sort((a, b) => {
      const da = new Date(a.dateFound || a.dateLost || a.createdAt || 0);
      const db = new Date(b.dateFound || b.dateLost || b.createdAt || 0);
      return db - da;
    });
  }, [foundItems, lostItems, activeTab]);

  // Check if any filter or search query is currently active
  const hasActiveFilters = Boolean(
    activeTab !== 'all' ||
    searchQuery.trim() ||
    selectedCategory !== 'All Categories' ||
    selectedLocation !== 'All Locations' ||
    selectedDate !== 'all'
  );

  // Clear all filters handler
  const handleClearFilters = () => {
    setActiveTab('all');
    setSearchQuery('');
    setSelectedCategory('All Categories');
    setSelectedLocation('All Locations');
    setSelectedDate('all');
  };

  // Simulate loading state (for testing verification)
  const triggerLoadingDemo = () => {
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
    }, 600);
  };

  // Filter items based on active search and filter selections
  const filteredItems = useMemo(() => {
    return allItems.filter((item) => {
      // 1. Search Query: item name, description, tags, brand
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = item.title?.toLowerCase().includes(q);
        const matchesDesc = item.description?.toLowerCase().includes(q);
        const matchesLocation = item.location?.toLowerCase().includes(q);
        const matchesBrand = item.brand?.toLowerCase().includes(q);
        const matchesTags = item.tags?.some((tag) => tag.toLowerCase().includes(q));
        if (!matchesName && !matchesDesc && !matchesLocation && !matchesBrand && !matchesTags) {
          return false;
        }
      }

      // 2. Category Filter
      if (selectedCategory && selectedCategory !== 'All Categories') {
        if (item.category !== selectedCategory) return false;
      }

      // 3. Location Filter
      if (selectedLocation && selectedLocation !== 'All Locations') {
        if (item.location !== selectedLocation) return false;
      }

      // 4. Date Filter
      if (selectedDate && selectedDate !== 'all') {
        if (item.dateFilter && item.dateFilter !== selectedDate) return false;
      }

      return true;
    });
  }, [allItems, searchQuery, selectedCategory, selectedLocation, selectedDate]);

  return (
    <div className="space-y-6 w-full">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="primary" dot size="sm">
              Live Feed
            </Badge>
            <span className="text-xs text-slate-500 font-medium">L.D. College of Engineering</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Campus Lost & Found Feed
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Browse found and reported lost items across LDCE departments, classrooms, canteen, and sports grounds.
          </p>
        </div>

        {/* Tab Switcher: All / Found Items / Lost Reports */}
        <div className="flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200 text-xs font-semibold self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`px-3 py-1.5 rounded-md transition-all ${
              activeTab === 'all'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All ({((foundItems?.length || 0) + (lostItems?.length || 0))})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('found')}
            className={`px-3 py-1.5 rounded-md transition-all ${
              activeTab === 'found'
                ? 'bg-white text-emerald-800 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Found ({foundItems?.length || 0})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('lost')}
            className={`px-3 py-1.5 rounded-md transition-all ${
              activeTab === 'lost'
                ? 'bg-white text-amber-800 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Lost ({lostItems?.length || 0})
          </button>
        </div>
      </div>

      {/* Full-Width Search & Filter Area */}
      <div className="space-y-3 w-full">
        {/* Search Bar */}
        <SearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          onClear={() => setSearchQuery('')}
          placeholder="Search by item name (e.g. calculator, keys, charger) or description..."
        />

        {/* Filter Bar with Category, Location, Date, and Clear Filters */}
        <FilterBar
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
          selectedLocation={selectedLocation}
          onLocationChange={setSelectedLocation}
          selectedDate={selectedDate}
          onDateChange={setSelectedDate}
          onClearFilters={handleClearFilters}
          hasActiveFilters={hasActiveFilters}
          totalResults={filteredItems.length}
          totalCount={allItems.length}
        />

        {/* State Demo Helper / Skeleton trigger */}
        <div className="flex items-center justify-between text-xs text-slate-500 px-1 pt-0.5">
          <span className="text-[11px]">
            Showing <strong>{filteredItems.length}</strong> of {allItems.length} campus posts
          </span>
          <button
            type="button"
            onClick={triggerLoadingDemo}
            className="text-[11px] text-slate-500 hover:text-slate-800 flex items-center gap-1 hover:underline"
            title="Test skeleton loading animation"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Simulate Loading</span>
          </button>
        </div>
      </div>

      {/* Error state alert if API fails */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-center justify-between text-xs text-red-700">
          <div className="flex items-center gap-2">
            <span className="font-semibold">Failed to fetch campus items:</span>
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={refreshItems}
            className="px-3 py-1 bg-red-100 hover:bg-red-200 text-red-800 rounded font-medium transition-colors"
          >
            Retry
          </button>
        </div>
      )}

      {/* Full-Width Feed Grid: spans from left to right */}
      <div className="w-full">
        <ItemFeed
          items={filteredItems}
          isLoading={isLoading || isContextLoading}
          hasActiveFilters={hasActiveFilters}
          onClearFilters={handleClearFilters}
        />
      </div>

      {/* Supporting Campus Information Section - Placed AFTER feed finishes */}
      <section className="pt-8 mt-10 border-t border-slate-200 space-y-4 w-full">
        <div>
          <h2 className="text-base font-bold text-slate-900 tracking-tight">
            Campus Help & Safe Custody Points
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Guidance for depositing or claiming items found on L.D. College of Engineering campus.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Card 1: Submit Action */}
          <Card>
            <CardHeader className="pb-2.5">
              <CardTitle className="text-sm">Found an item on campus?</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-0 text-xs text-slate-600">
              <p className="leading-relaxed">
                Help a fellow student or faculty member recover their lost property. Register details and note where you handed it over for custody.
              </p>
              <Link to="/found/new" className="block pt-1">
                <Button variant="primary" size="sm" iconLeft={PlusCircle} className="w-full">
                  Post Found Item
                </Button>
              </Link>
            </CardContent>
          </Card>

          {/* Card 2: Campus Custody Directory */}
          <Card>
            <CardHeader className="pb-2.5">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-ldce-700" />
                <CardTitle className="text-sm">Key Campus Custody Points</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-2 pt-0 text-xs">
              <div className="p-2.5 bg-slate-50 rounded border border-slate-100">
                <p className="font-semibold text-slate-900">Main Security Cabin (Gate No. 1)</p>
                <p className="text-[11px] text-slate-500">24/7 Security attendant for high-value items, wallets, and keys.</p>
              </div>
              <div className="p-2.5 bg-slate-50 rounded border border-slate-100">
                <p className="font-semibold text-slate-900">Central Library Circulation Desk</p>
                <p className="text-[11px] text-slate-500">Items discovered in reading halls and digital terminal labs.</p>
              </div>
            </CardContent>
          </Card>

          {/* Card 3: Return Guidelines */}
          <Card>
            <CardHeader className="pb-2.5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <CardTitle className="text-sm">Campus Return Guidelines</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-2 pt-0 text-xs text-slate-600">
              <div className="p-2.5 bg-slate-50 rounded border border-slate-100">
                <p className="font-semibold text-slate-900">Department Administration Offices</p>
                <p className="text-[11px] text-slate-500">Computer, Mechanical, Civil, and EC office staff desks.</p>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed pt-1">
                When claiming belongings, be prepared to demonstrate ownership by describing unique scratches, lock-screen wallpapers, or sticker markings.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
};

export default FeedPage;
