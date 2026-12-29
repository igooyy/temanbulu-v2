import { motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react';
import { useRef } from 'react';
import { triggerHaptic } from '../../lib/clientState.js';

const motionComponentCache = new WeakMap();

function resolveMotionComponent(as) {
  if (typeof as === 'string') {
    return motion[as] || motion.button;
  }
  if (as && (typeof as === 'object' || typeof as === 'function')) {
    if (!motionComponentCache.has(as)) {
      motionComponentCache.set(as, motion.create(as));
    }
    return motionComponentCache.get(as);
  }
  return motion.button;
}

export function MagneticButton({
  children,
  className = '',
  style,
  strength = 0.24,
  haptic = true,
  onClick,
  as = 'button',
  ...props
}) {
  const ref = useRef(null);
  const prefersReduced = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 320, damping: 24, mass: 0.4 });
  const springY = useSpring(y, { stiffness: 320, damping: 24, mass: 0.4 });

  const Component = resolveMotionComponent(as);

  const handlePointerMove = (event) => {
    if (prefersReduced || event.pointerType !== 'mouse' || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const relX = event.clientX - (rect.left + rect.width / 2);
    const relY = event.clientY - (rect.top + rect.height / 2);
    x.set(relX * strength);
    y.set(relY * strength);
  };

  const handlePointerLeave = () => {
    x.set(0);
    y.set(0);
  };

  const handleClick = (event) => {
    if (haptic) triggerHaptic(10);
    if (onClick) onClick(event);
  };

  return (
    <Component
      ref={ref}
      style={{ ...style, x: springX, y: springY }}
      whileTap={prefersReduced ? undefined : { scale: 0.96 }}
      transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={handleClick}
      className={className}
      {...props}
    >
      {children}
    </Component>
  );
}
