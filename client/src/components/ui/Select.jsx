import { forwardRef, useId } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../utils/cn';

const Select = forwardRef(function Select(
  {
    label,
    error,
    options = [],
    placeholder = 'Select an option',
    icon: Icon,
    className,
    containerClassName,
    id: providedId,
    required,
    ...props
  },
  ref
) {
  const generatedId = useId();
  const selectId = providedId || generatedId;
  const errorId = `${selectId}-error`;

  return (
    <div className={cn('w-full space-y-1.5', containerClassName)}>
      {label && (
        <label htmlFor={selectId} className="block text-sm font-medium text-slate-700">
          {label}
          {required && (
            <span className="ml-1 text-rose-500" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      <div className="relative flex items-center">
        {Icon && (
          <Icon
            className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
        )}

        <select
          ref={ref}
          id={selectId}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className={cn(
            'min-h-[44px] w-full appearance-none rounded-xl border bg-white/80 px-3.5 py-2.5 pr-10 text-sm text-slate-800',
            'backdrop-blur-md transition-all duration-200',
            'focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30',
            Icon && 'pl-10',
            error
              ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
              : 'border-slate-200/90 hover:border-blue-300 focus:border-blue-500',
            'disabled:cursor-not-allowed disabled:bg-slate-100/70 disabled:text-slate-400',
            className
          )}
          {...props}
        >
          {placeholder && (
            <option value="" disabled={Boolean(required)}>
              {placeholder}
            </option>
          )}
          {options.map((opt) => {
            const value = typeof opt === 'object' ? opt.value : opt;
            const text = typeof opt === 'object' ? opt.label : opt;
            return (
              <option key={value} value={value}>
                {text}
              </option>
            );
          })}
        </select>

        <ChevronDown
          className="pointer-events-none absolute right-3.5 h-4 w-4 text-slate-400"
          aria-hidden="true"
        />
      </div>

      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-rose-600">
          {error}
        </p>
      )}
    </div>
  );
});

export default Select;
