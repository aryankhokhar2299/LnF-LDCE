import React from 'react';
import { Tag } from 'lucide-react';

export const CategoryBadge = ({ category, size = 'sm', className = '' }) => {
  const styles = {
    'Electronics': 'bg-blue-50 text-blue-700 border-blue-200',
    'ID Cards & Documents': 'bg-amber-50 text-amber-800 border-amber-200',
    'Books & Stationery': 'bg-emerald-50 text-emerald-800 border-emerald-200',
    'Bags & Bottles': 'bg-purple-50 text-purple-800 border-purple-200',
    'Keys': 'bg-rose-50 text-rose-800 border-rose-200',
    'Accessories': 'bg-cyan-50 text-cyan-800 border-cyan-200',
  };

  const badgeStyle = styles[category] || 'bg-slate-100 text-slate-700 border-slate-200';
  const sizeStyle = size === 'xs' ? 'text-[10px] px-1.5 py-0.5' : 'text-xs px-2.5 py-0.5';

  return (
    <span className={`inline-flex items-center gap-1 font-medium rounded border ${badgeStyle} ${sizeStyle} ${className}`}>
      <Tag className="w-3 h-3 shrink-0 opacity-70" />
      <span>{category}</span>
    </span>
  );
};

export default CategoryBadge;
