import React from 'react';
import { Loader2 } from 'lucide-react';

export const Button = React.forwardRef(({
  children,
  type = 'button',
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled = false,
  iconLeft: IconLeft,
  iconRight: IconRight,
  className = '',
  ...props
}, ref) => {
  const baseStyles = 'inline-flex items-center justify-center font-medium transition-all duration-200 ease-out cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-ldce-700 focus-visible:ring-offset-2 disabled:opacity-55 disabled:cursor-not-allowed disabled:pointer-events-auto disabled:transform-none disabled:shadow-none disabled:hover:transform-none disabled:hover:shadow-none rounded-md select-none';

  const variants = {
    primary: 'bg-ldce-900 text-white border border-transparent shadow-subtle enabled:hover:bg-ldce-950 enabled:hover:-translate-y-0.5 enabled:hover:shadow-card active:translate-y-0 active:bg-black',
    secondary: 'bg-white text-slate-700 border border-slate-300 shadow-subtle enabled:hover:bg-slate-50 enabled:hover:border-slate-400 enabled:hover:text-slate-900 enabled:hover:-translate-y-[1px] enabled:hover:shadow-card active:translate-y-0 active:bg-slate-100',
    outline: 'border border-ldce-800 text-ldce-900 bg-transparent shadow-subtle enabled:hover:bg-ldce-50 enabled:hover:border-ldce-900 enabled:hover:-translate-y-[1px] enabled:hover:shadow-card active:translate-y-0 active:bg-ldce-100',
    danger: 'bg-red-700 text-white border border-transparent shadow-subtle enabled:hover:bg-red-800 enabled:hover:shadow-card active:translate-y-0 active:bg-red-900',
    ghost: 'text-slate-600 border border-transparent enabled:hover:text-slate-900 enabled:hover:bg-slate-100 enabled:hover:shadow-none active:translate-y-0 active:bg-slate-200',
    icon: 'text-slate-600 border border-transparent enabled:hover:text-slate-900 enabled:hover:bg-slate-100 enabled:hover:shadow-none active:translate-y-0 active:bg-slate-200',
    link: 'text-ldce-700 border border-transparent underline-offset-4 enabled:hover:text-ldce-900 enabled:hover:underline p-0 h-auto'
  };

  const sizes = {
    sm: 'text-xs px-2.5 py-1.5 gap-1.5 h-8',
    md: 'text-sm px-3.5 py-2 gap-2 h-9',
    lg: 'text-base px-4 py-2.5 gap-2.5 h-11',
    icon: 'p-2 h-9 w-9 gap-0 justify-center'
  };

  const currentVariant = variants[variant] || variants.primary;
  const currentSize = variant === 'link' ? '' : (sizes[size] || sizes.md);

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || isLoading}
      className={`${baseStyles} ${currentVariant} ${currentSize} ${className}`}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 animate-spin text-current" />
      ) : IconLeft ? (
        <IconLeft className="w-4 h-4 text-current shrink-0" />
      ) : null}
      
      {children ? <span>{children}</span> : null}

      {!isLoading && IconRight ? (
        <IconRight className="w-4 h-4 text-current shrink-0" />
      ) : null}
    </button>
  );
});

Button.displayName = 'Button';
export default Button;
