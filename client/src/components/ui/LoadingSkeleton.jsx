import React from 'react';

export const LoadingSkeleton = ({
  className = '',
  variant = 'rectangular', // 'text' | 'circular' | 'rectangular'
  width,
  height,
  ...props
}) => {
  const variantStyles = {
    text: 'h-4 rounded',
    circular: 'rounded-full',
    rectangular: 'rounded-md',
  };

  const style = {};
  if (width) style.width = typeof width === 'number' ? `${width}px` : width;
  if (height) style.height = typeof height === 'number' ? `${height}px` : height;

  return (
    <div
      aria-hidden="true"
      style={style}
      className={`animate-pulse bg-slate-200/80 ${variantStyles[variant] || variantStyles.rectangular} ${className}`}
      {...props}
    />
  );
};

export const CardSkeleton = () => (
  <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4 shadow-card">
    <div className="flex items-center justify-between">
      <LoadingSkeleton variant="text" className="w-24 h-4" />
      <LoadingSkeleton variant="text" className="w-16 h-5 rounded-full" />
    </div>
    <LoadingSkeleton variant="rectangular" className="w-full h-36" />
    <div className="space-y-2">
      <LoadingSkeleton variant="text" className="w-3/4 h-5" />
      <LoadingSkeleton variant="text" className="w-full h-4" />
      <LoadingSkeleton variant="text" className="w-2/3 h-4" />
    </div>
    <div className="pt-2 flex items-center justify-between border-t border-slate-100">
      <div className="flex items-center space-x-2">
        <LoadingSkeleton variant="circular" className="w-7 h-7" />
        <LoadingSkeleton variant="text" className="w-20 h-3" />
      </div>
      <LoadingSkeleton variant="text" className="w-16 h-4" />
    </div>
  </div>
);

export default LoadingSkeleton;
