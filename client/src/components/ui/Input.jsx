import React from 'react';

export const Input = React.forwardRef(({
  label,
  helperText,
  error,
  icon: Icon,
  type = 'text',
  id,
  name,
  required = false,
  disabled = false,
  className = '',
  wrapperClassName = '',
  ...props
}, ref) => {
  const inputId = id || name || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  return (
    <div className={`flex flex-col space-y-1.5 ${wrapperClassName}`}>
      {label && (
        <label 
          htmlFor={inputId}
          className="text-xs font-semibold uppercase tracking-wider text-slate-700"
        >
          {label}
          {required && <span className="text-red-600 ml-1" title="Required">*</span>}
        </label>
      )}

      <div className="relative rounded-md shadow-subtle">
        {Icon && (
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <Icon className="h-4 w-4" />
          </div>
        )}

        <input
          ref={ref}
          id={inputId}
          name={name}
          type={type}
          disabled={disabled}
          required={required}
          className={`
            w-full rounded-md border text-sm text-slate-900 placeholder:text-slate-400 bg-white
            transition-colors duration-150
            focus:outline-none focus:ring-2 focus:ring-ldce-700 focus:border-ldce-700
            disabled:bg-slate-50 disabled:text-slate-500 disabled:cursor-not-allowed
            ${Icon ? 'pl-9 pr-3 py-2' : 'px-3 py-2'}
            ${error ? 'border-red-500 focus:ring-red-500 focus:border-red-500' : 'border-slate-300 hover:border-slate-400'}
            ${className}
          `}
          {...props}
        />
      </div>

      {error ? (
        <p className="text-xs text-red-600 font-medium">{error}</p>
      ) : helperText ? (
        <p className="text-xs text-slate-500">{helperText}</p>
      ) : null}
    </div>
  );
});

Input.displayName = 'Input';
export default Input;
