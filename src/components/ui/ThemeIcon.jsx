import { Moon, Sun } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

const SPRING_TRANSITION = {
  type: 'spring',
  stiffness: 380,
  damping: 20,
  mass: 0.7,
};

export function ThemeIcon({ theme, className = 'h-4 w-4' }) {
  const prefersReduced = useReducedMotion();
  const isDark = theme === 'dark';

  const transition = prefersReduced ? { duration: 0 } : SPRING_TRANSITION;

  return (
    <span className={`relative inline-flex items-center justify-center shrink-0 ${className}`} aria-hidden="true">
      <motion.span
        initial={false}
        animate={
          isDark
            ? { rotate: 0, scale: 1, opacity: 1 }
            : { rotate: 90, scale: 0.45, opacity: 0 }
        }
        transition={transition}
        className="absolute inset-0 flex items-center justify-center"
      >
        <Sun className="h-full w-full" />
      </motion.span>
      <motion.span
        initial={false}
        animate={
          !isDark
            ? { rotate: 0, scale: 1, opacity: 1 }
            : { rotate: -90, scale: 0.45, opacity: 0 }
        }
        transition={transition}
        className="absolute inset-0 flex items-center justify-center"
      >
        <Moon className="h-full w-full" />
      </motion.span>
    </span>
  );
}
