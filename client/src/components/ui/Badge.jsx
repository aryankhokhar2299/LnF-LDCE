import React from 'react';

export const Badge = ({
  children,
  variant = 'default',
  size = 'md',
  dot = false,
  className = '',
  ...props
}) => {
  const variants = {
    default: 'bg-slate-100 text-slate-700 border-slate-200',
    primary: 'bg-ldce-50 text-ldce-900 border-ldce-200',
    lost: 'bg-rose-50 text-rose-700 border-rose-200',
    found: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    warning: 'bg-amber-50 text-amber-800 border-amber-200',
    info: 'bg-blue-50 text-blue-700 border-blue-200',
    resolved: 'bg-slate-100 text-slate-600 border-slate-200 line-through decoration-slate-400',
  };

  const dotColors = {
    default: 'bg-slate-400',
    primary: 'bg-ldce-700',
    lost: 'bg-rose-500',
    found: 'bg-emerald-600',
    warning: 'bg-amber-500',
    info: 'bg-blue-500',
    resolved: 'bg-slate-400',
  };

  const sizes = {
    sm: 'text-[11px] px-2 py-0.5 font-medium',
    md: 'text-xs px-2.5 py-1 font-medium',
  };

  const currentVariant = variants[variant] || variants.default;
  const currentSize = sizes[size] || sizes.md;
  const currentDot = dotColors[variant] || dotColors.default;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border ${currentVariant} ${currentSize} ${className}`}
      {...props}
    >
      {dot && <span className={`w-1.5 h-1.5 rounded-full ${currentDot}`} />}
      <span>{children}</span>
    </span>
  );
};

export default Badge;
