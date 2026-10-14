import React from 'react';
import { PackageSearch } from 'lucide-react';
import Button from './Button';

export const EmptyState = ({
  icon: Icon = PackageSearch,
  title = 'No items found',
  description = 'There are no records matching your current filter criteria.',
  actionLabel,
  onAction,
  actionButton,
  className = '',
  ...props
}) => {
  return (
    <div
      className={`text-center py-12 px-4 rounded-lg border border-dashed border-slate-300 bg-white/60 flex flex-col items-center justify-center ${className}`}
      {...props}
    >
      <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 mb-3 border border-slate-200">
        <Icon className="w-6 h-6 stroke-[1.75]" />
      </div>

      <h4 className="text-base font-semibold text-slate-900 mb-1">{title}</h4>
      <p className="text-sm text-slate-500 max-w-sm mb-5 leading-relaxed">{description}</p>

      {actionButton ? (
        actionButton
      ) : actionLabel && onAction ? (
        <Button variant="secondary" size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
};

export default EmptyState;
