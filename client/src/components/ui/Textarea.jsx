import { forwardRef, useId } from 'react';
import { cn } from '../../utils/cn';

const Textarea = forwardRef(function Textarea(
  { label, error, hint, className, containerClassName, id: providedId, required, rows = 3, ...props },
  ref
) {
  const generatedId = useId();
  const inputId = providedId || generatedId;
  const errorId = `${inputId}-error`;

  return (
    <div className={cn('w-full space-y-1.5', containerClassName)}>
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-slate-700">
          {label}
          {required && (
            <span className="ml-1 text-rose-500" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      <textarea
        ref={ref}
        id={inputId}
        rows={rows}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={cn(
          'w-full rounded-xl border bg-white/80 px-3.5 py-2.5 text-sm text-slate-800',
          'placeholder:text-slate-400 backdrop-blur-md transition-all duration-200',
          'focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30',
          error
            ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
            : 'border-slate-200/90 hover:border-blue-300 focus:border-blue-500',
          'disabled:cursor-not-allowed disabled:bg-slate-100/70 disabled:text-slate-400',
          className
        )}
        {...props}
      />

      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-rose-600">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-slate-500">{hint}</p>
      )}
    </div>
  );
});

export default Textarea;
