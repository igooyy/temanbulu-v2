import { motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react';
import { useEffect, useState } from 'react';

export function CustomCursor() {
  const prefersReduced = useReducedMotion();
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [mode, setMode] = useState('default'); // default | link | lihat | seret

  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const springX = useSpring(x, { stiffness: 520, damping: 38, mass: 0.35 });
  const springY = useSpring(y, { stiffness: 520, damping: 38, mass: 0.35 });

  useEffect(() => {
    if (prefersReduced || typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(pointer: fine) and (min-width: 768px)');
    const sync = () => setEnabled(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, [prefersReduced]);

  useEffect(() => {
    if (!enabled) {
      document.body.classList.remove('has-custom-cursor');
      return undefined;
    }

    document.body.classList.add('has-custom-cursor');

    const handleMove = (event) => {
      x.set(event.clientX);
      y.set(event.clientY);
      setVisible(true);

      const target = event.target;
      if (!target || typeof target.closest !== 'function') {
        setMode('default');
        return;
      }

      const explicit = target.closest('[data-cursor]');
      if (explicit) {
        setMode(explicit.getAttribute('data-cursor') || 'default');
        return;
      }

      if (target.closest('input, textarea, select')) {
        setMode('hidden');
        return;
      }

      if (target.closest('a, button, [role="button"]')) {
        setMode('link');
        return;
      }

      setMode('default');
    };

    const handleLeave = () => setVisible(false);

    window.addEventListener('pointermove', handleMove, { passive: true });
    document.addEventListener('pointerleave', handleLeave);

    return () => {
      document.body.classList.remove('has-custom-cursor');
      window.removeEventListener('pointermove', handleMove);
      document.removeEventListener('pointerleave', handleLeave);
    };
  }, [enabled, x, y]);

  if (!enabled || mode === 'hidden') return null;

  const isPill = mode === 'lihat' || mode === 'seret';
  const label = mode === 'lihat' ? 'Lihat' : mode === 'seret' ? 'Seret' : '';

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[120] hidden md:flex items-center justify-center rounded-full"
      style={{
        x: springX,
        y: springY,
        translateX: '-50%',
        translateY: '-50%',
        opacity: visible ? 1 : 0,
        backgroundColor: isPill ? 'var(--signal)' : mode === 'link' ? 'transparent' : 'var(--signal)',
        border: mode === 'link' ? '1.5px solid var(--signal)' : '1px solid transparent',
        color: 'var(--signal-ink)',
      }}
      animate={{
        width: isPill ? 68 : mode === 'link' ? 32 : 10,
        height: isPill ? 28 : mode === 'link' ? 32 : 10,
        scale: visible ? 1 : 0.6,
      }}
      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
    >
      {isPill && (
        <span className="font-mono-meta text-[10px] font-medium uppercase tracking-[0.1em]">
          {label}
        </span>
      )}
    </motion.div>
  );
}
