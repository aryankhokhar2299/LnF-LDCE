import React from 'react';
import ItemCard from './ItemCard';
import { CardSkeleton } from '../ui/LoadingSkeleton';
import EmptyState from '../ui/EmptyState';
import { PackageSearch } from 'lucide-react';

export const ItemFeed = ({
  items = [],
  isLoading = false,
  hasActiveFilters = false,
  onClearFilters,
  className = ''
}) => {
  if (isLoading) {
    return (
      <div className={`grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5 w-full ${className}`}>
        {Array.from({ length: 8 }).map((_, i) => (
          <CardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={PackageSearch}
        title="No campus items match your search"
        description="Try searching with different keywords, or broaden your category, location, and date filters."
        actionLabel={hasActiveFilters ? 'Clear all filters' : undefined}
        onAction={hasActiveFilters ? onClearFilters : undefined}
      />
    );
  }

  return (
    <div className={`grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5 w-full ${className}`}>
      {items.map((item) => (
        <ItemCard key={item.id} item={item} />
      ))}
    </div>
  );
};

export default ItemFeed;
