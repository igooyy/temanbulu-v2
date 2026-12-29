import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { PawLogo } from './PawLogo.jsx';

function HeartIcon({ className, style }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} style={style} aria-hidden="true">
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
  );
}

export function triggerPawRain(label = '') {
  window.dispatchEvent(new CustomEvent('temanbulu:paw-rain', { detail: { label } }));
}

export function PawRainOverlay() {
  const prefersReduced = useReducedMotion();
  const [bursts, setBursts] = useState([]);

  useEffect(() => {
    const onRain = () => {
      if (prefersReduced) return;
      const id = `${Date.now()}-${Math.random()}`;
      const items = Array.from({ length: 22 }, (_, i) => ({
        id: `${id}-${i}`,
        left: 4 + Math.random() * 92,
        delay: Math.random() * 0.45,
        duration: 1.6 + Math.random() * 1.1,
        size: 16 + Math.random() * 18,
        drift: (Math.random() - 0.5) * 90,
        rotate: (Math.random() - 0.5) * 260,
        kind: i % 3 === 0 ? 'heart' : 'paw',
      }));
      setBursts((prev) => [...prev, { id, items }]);
      window.setTimeout(() => {
        setBursts((prev) => prev.filter((b) => b.id !== id));
      }, 3200);
    };

    window.addEventListener('temanbulu:paw-rain', onRain);
    return () => window.removeEventListener('temanbulu:paw-rain', onRain);
  }, [prefersReduced]);

  return (
    <div className="pointer-events-none fixed inset-0 z-[90] overflow-hidden" aria-hidden="true">
      <AnimatePresence>
        {bursts.flatMap((burst) =>
          burst.items.map((item) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: -40, x: 0, rotate: 0, scale: 0.6 }}
              animate={{
                opacity: [0, 1, 1, 0],
                y: '105vh',
                x: item.drift,
                rotate: item.rotate,
                scale: [0.6, 1.05, 0.95],
              }}
              exit={{ opacity: 0 }}
              transition={{
                duration: item.duration,
                delay: item.delay,
                ease: [0.22, 1, 0.36, 1],
              }}
              style={{
                position: 'absolute',
                top: 0,
                left: `${item.left}%`,
                color: item.kind === 'heart' ? 'var(--ink)' : 'var(--signal)',
              }}
            >
              {item.kind === 'heart' ? (
                <HeartIcon className="block" style={{ width: item.size, height: item.size }} />
              ) : (
                <PawLogo className="block" style={{ width: item.size, height: item.size }} />
              )}
            </motion.div>
          ))
        )}
      </AnimatePresence>
    </div>
  );
}
