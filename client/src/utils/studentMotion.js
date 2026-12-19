/**
 * Shared Framer Motion presets for the Student Portal.
 * Animates transform and opacity only for smooth 60fps transitions.
 */
export const EASE_OUT = [0.22, 1, 0.36, 1];

export const TAP_SPRING = {
  type: 'spring',
  stiffness: 460,
  damping: 26,
};

export function getStaggerContainer(reduced = false, stagger = 0.05) {
  if (reduced) {
    return {
      hidden: { opacity: 0 },
      visible: { opacity: 1, transition: { duration: 0.18 } },
    };
  }
  return {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: stagger,
        delayChildren: 0.02,
      },
    },
  };
}

export function getFadeUpItem(reduced = false, y = 14) {
  if (reduced) {
    return {
      hidden: { opacity: 0 },
      visible: { opacity: 1, transition: { duration: 0.18 } },
    };
  }
  return {
    hidden: { opacity: 0, y },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.28, ease: EASE_OUT },
    },
  };
}

export function getScrollRevealProps(reduced = false, delay = 0) {
  if (reduced) {
    return {
      initial: { opacity: 0 },
      whileInView: { opacity: 1 },
      viewport: { once: true, amount: 'some' },
      transition: { duration: 0.18 },
    };
  }
  return {
    initial: { opacity: 0, y: 18 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.15 },
    transition: { duration: 0.32, delay, ease: EASE_OUT },
  };
}
