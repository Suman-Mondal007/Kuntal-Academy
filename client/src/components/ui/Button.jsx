import { forwardRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn';

const VARIANTS = {
  primary:
    'btn-primary-gradient text-white border border-transparent hover:brightness-105',
  secondary:
    'glass-card text-slate-800 hover:bg-white/85 border border-white/60',
  outline:
    'bg-white/40 text-blue-700 border border-blue-200/90 hover:bg-blue-50/80 hover:border-blue-300',
  ghost:
    'bg-transparent text-slate-700 hover:bg-blue-50/70 hover:text-blue-700 border border-transparent',
  success:
    'bg-gradient-to-r from-emerald-500 to-emerald-600 text-white shadow-md shadow-emerald-500/25 hover:brightness-105 border border-transparent',
  danger:
    'bg-gradient-to-r from-rose-500 to-rose-600 text-white shadow-md shadow-rose-500/25 hover:brightness-105 border border-transparent',
};

const SIZES = {
  sm: 'min-h-[44px] px-3.5 py-2 text-sm rounded-xl gap-1.5',
  md: 'min-h-[44px] px-5 py-2.5 text-sm sm:text-[15px] rounded-xl gap-2',
  lg: 'min-h-[48px] px-6 py-3 text-base rounded-2xl gap-2.5',
};

const Button = forwardRef(function Button(
  {
    children,
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled = false,
    icon: Icon,
    iconPosition = 'left',
    className,
    type = 'button',
    fullWidth = false,
    ...props
  },
  ref
) {
  const prefersReducedMotion = useReducedMotion();
  const isDisabled = disabled || loading;

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={isDisabled}
      whileHover={!isDisabled && !prefersReducedMotion ? { scale: 1.015 } : undefined}
      whileTap={!isDisabled && !prefersReducedMotion ? { scale: 0.98 } : undefined}
      transition={{ type: 'spring', stiffness: 450, damping: 28 }}
      className={cn(
        'inline-flex items-center justify-center font-semibold transition-all duration-200 select-none',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2',
        'disabled:opacity-55 disabled:cursor-not-allowed disabled:shadow-none',
        VARIANTS[variant] || VARIANTS.primary,
        SIZES[size] || SIZES.md,
        fullWidth && 'w-full',
        className
      )}
      {...props}
    >
      {loading ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
          <span>{children}</span>
        </>
      ) : (
        <>
          {Icon && iconPosition === 'left' && (
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{children}</span>
          {Icon && iconPosition === 'right' && (
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
        </>
      )}
    </motion.button>
  );
});

export default Button;
