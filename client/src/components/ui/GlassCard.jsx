import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '../../utils/cn';

export default function GlassCard({
  children,
  className,
  strong = false,
  hover = false,
  rounded = '2xl',
  padding = 'p-6',
  as = 'div',
  ...props
}) {
  const prefersReducedMotion = useReducedMotion();
  const radiusClass = rounded === '3xl' ? 'rounded-3xl' : 'rounded-2xl';
  const Component = hover ? motion[as] || motion.div : as;

  const motionProps =
    hover && !prefersReducedMotion
      ? {
          whileHover: { y: -3, transition: { duration: 0.2 } },
        }
      : {};

  return (
    <Component
      className={cn(
        strong ? 'glass-card-strong' : 'glass-card',
        radiusClass,
        padding,
        'transition-shadow duration-200',
        hover && 'hover:shadow-glass-lg',
        className
      )}
      {...motionProps}
      {...props}
    >
      {children}
    </Component>
  );
}
