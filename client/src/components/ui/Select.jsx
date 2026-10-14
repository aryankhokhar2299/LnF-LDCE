import React from 'react';
import { ChevronDown } from 'lucide-react';

export const Select = React.forwardRef(({
  label,
  options = [],
  placeholder = 'Select an option',
  helperText,
  error,
  id,
  name,
  required = false,
  disabled = false,
  className = '',
  wrapperClassName = '',
  children,
  ...props
}, ref) => {
  const selectId = id || name || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  return (
    <div className={`flex flex-col space-y-1.5 ${wrapperClassName}`}>
      {label && (
        <label 
          htmlFor={selectId}
          className="text-xs font-semibold uppercase tracking-wider text-slate-700"
        >
          {label}
          {required && <span className="text-red-600 ml-1" title="Required">*</span>}
        </label>
      )}

      <div className="relative rounded-md shadow-subtle">
        <select
          ref={ref}
          id={selectId}
          name={name}
          disabled={disabled}
          required={required}
          className={`
            w-full appearance-none rounded-md border text-sm text-slate-900 bg-white
            pr-9 pl-3 py-2 transition-colors duration-150
            focus:outline-none focus:ring-2 focus:ring-ldce-700 focus:border-ldce-700
            disabled:bg-slate-50 disabled:text-slate-500 disabled:cursor-not-allowed
            ${error ? 'border-red-500 focus:ring-red-500 focus:border-red-500' : 'border-slate-300 hover:border-slate-400'}
            ${className}
          `}
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.length > 0 ? (
            options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))
          ) : (
            children
          )}
        </select>

        <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400">
          <ChevronDown className="h-4 w-4" />
        </div>
      </div>

      {error ? (
        <p className="text-xs text-red-600 font-medium">{error}</p>
      ) : helperText ? (
        <p className="text-xs text-slate-500">{helperText}</p>
      ) : null}
    </div>
  );
});

Select.displayName = 'Select';
export default Select;
