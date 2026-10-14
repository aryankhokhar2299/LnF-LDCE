import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import Button from './Button';

export const ErrorState = ({
  title = 'Something went wrong',
  message = 'We encountered an error loading this information. Please check your connection and try again.',
  onRetry,
  retryLabel = 'Try again',
  className = '',
  ...props
}) => {
  return (
    <div
      className={`text-center py-10 px-4 rounded-lg border border-red-200 bg-red-50/50 flex flex-col items-center justify-center ${className}`}
      {...props}
    >
      <div className="w-11 h-11 rounded-full bg-red-100 flex items-center justify-center text-red-700 mb-3 border border-red-200">
        <AlertTriangle className="w-5 h-5 stroke-[2]" />
      </div>

      <h4 className="text-base font-semibold text-slate-900 mb-1">{title}</h4>
      <p className="text-sm text-slate-600 max-w-sm mb-4 leading-relaxed">{message}</p>

      {onRetry && (
        <Button
          variant="secondary"
          size="sm"
          onClick={onRetry}
          iconLeft={RefreshCw}
          className="border-red-200 text-slate-800 hover:bg-white"
        >
          {retryLabel}
        </Button>
      )}
    </div>
  );
};

export default ErrorState;
