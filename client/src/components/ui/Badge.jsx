import { cn } from '../../utils/cn';

const VARIANTS = {
  pending: 'bg-amber-50/90 text-amber-700 border-amber-200/80',
  approved: 'bg-emerald-50/90 text-emerald-700 border-emerald-200/80',
  rejected: 'bg-rose-50/90 text-rose-700 border-rose-200/80',
  primary: 'bg-blue-50/90 text-blue-700 border-blue-200/80',
  sky: 'bg-sky-50/90 text-sky-700 border-sky-200/80',
  indigo: 'bg-indigo-50/90 text-indigo-700 border-indigo-200/80',
  neutral: 'bg-slate-100/90 text-slate-600 border-slate-200/80',
};

const DOTS = {
  pending: 'bg-amber-500',
  approved: 'bg-emerald-500',
  rejected: 'bg-rose-500',
  primary: 'bg-blue-500',
  sky: 'bg-sky-500',
  indigo: 'bg-indigo-500',
  neutral: 'bg-slate-400',
};

export default function Badge({
  children,
  variant = 'primary',
  dot = false,
  icon: Icon,
  className,
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold tracking-tight',
        VARIANTS[variant] || VARIANTS.primary,
        className
      )}
    >
      {dot && (
        <span
          className={cn('h-1.5 w-1.5 rounded-full', DOTS[variant] || DOTS.primary)}
          aria-hidden="true"
        />
      )}
      {Icon && <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
      {children}
    </span>
  );
}
