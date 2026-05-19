import type { Variants, Transition } from 'framer-motion';

export const EASE_OUT: Transition = {
  duration: 0.4,
  ease: [0.16, 1, 0.3, 1],
};

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: EASE_OUT },
};

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: EASE_OUT },
};

export const slideDown: Variants = {
  hidden: { height: 0, opacity: 0 },
  visible: { height: 'auto', opacity: 1, transition: EASE_OUT },
};

export const pulseDot: Variants = {
  animate: {
    scale: [1, 1.3, 1],
    opacity: [1, 0.6, 1],
    transition: { duration: 1.4, repeat: Infinity, ease: 'easeInOut' },
  },
};
