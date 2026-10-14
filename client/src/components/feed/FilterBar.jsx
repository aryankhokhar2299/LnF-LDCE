import React from 'react';
import { Filter, RotateCcw, MapPin, Calendar, Tag } from 'lucide-react';
import { CATEGORIES, LOCATIONS, DATE_FILTERS } from '../../data/mockItems';
import Button from '../ui/Button';

export const FilterBar = ({
  selectedCategory,
  onCategoryChange,
  selectedLocation,
  onLocationChange,
  selectedDate,
  onDateChange,
  onClearFilters,
  hasActiveFilters,
  totalResults,
  className = ''
}) => {
  return (
    <div className={`bg-white border border-slate-200 rounded-lg p-3.5 sm:p-4 shadow-subtle space-y-3 ${className}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-ldce-700" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Filter Campus Items
          </span>
          <span className="text-xs text-slate-500 font-medium">
            ({totalResults} {totalResults === 1 ? 'item' : 'items'} found)
          </span>
        </div>

        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClearFilters}
            iconLeft={RotateCcw}
            className="text-xs text-slate-600 hover:text-slate-900 self-start sm:self-auto h-7 px-2"
          >
            Clear Filters
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {/* Category Filter */}
        <div className="relative">
          <label htmlFor="filter-category" className="sr-only">Category</label>
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <Tag className="w-3.5 h-3.5" />
          </div>
          <select
            id="filter-category"
            value={selectedCategory}
            onChange={(e) => onCategoryChange(e.target.value)}
            className="w-full pl-8 pr-7 py-2 bg-slate-50 hover:bg-slate-100/70 border border-slate-200 rounded-md text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-ldce-700 focus:bg-white transition-colors cursor-pointer"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* Location Filter */}
        <div className="relative">
          <label htmlFor="filter-location" className="sr-only">Location</label>
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <MapPin className="w-3.5 h-3.5" />
          </div>
          <select
            id="filter-location"
            value={selectedLocation}
            onChange={(e) => onLocationChange(e.target.value)}
            className="w-full pl-8 pr-7 py-2 bg-slate-50 hover:bg-slate-100/70 border border-slate-200 rounded-md text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-ldce-700 focus:bg-white transition-colors cursor-pointer"
          >
            {LOCATIONS.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </div>

        {/* Date Filter */}
        <div className="relative">
          <label htmlFor="filter-date" className="sr-only">Date</label>
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <Calendar className="w-3.5 h-3.5" />
          </div>
          <select
            id="filter-date"
            value={selectedDate}
            onChange={(e) => onDateChange(e.target.value)}
            className="w-full pl-8 pr-7 py-2 bg-slate-50 hover:bg-slate-100/70 border border-slate-200 rounded-md text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-ldce-700 focus:bg-white transition-colors cursor-pointer"
          >
            {DATE_FILTERS.map((df) => (
              <option key={df.value} value={df.value}>
                {df.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
};

export default FilterBar;
