import { motion, useReducedMotion } from 'framer-motion';

export default function SuccessTick({ size = 72 }) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      initial={prefersReducedMotion ? { opacity: 1 } : { scale: 0.5, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 320, damping: 20 }}
      style={{ width: size, height: size }}
      className="mx-auto flex items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-lg shadow-emerald-500/30"
    >
      <svg
        viewBox="0 0 52 52"
        className="h-10 w-10 text-white"
        fill="none"
        aria-hidden="true"
      >
        <motion.path
          d="M14 27L22 35L38 18"
          stroke="currentColor"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={prefersReducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.45, delay: 0.15, ease: 'easeOut' }}
        />
      </svg>
    </motion.div>
  );
}
