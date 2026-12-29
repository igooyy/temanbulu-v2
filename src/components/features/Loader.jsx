import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { APP_CONFIG } from '../../config.js';
import { PawLogo } from '../ui/PawLogo.jsx';

export function Loader() {
  const prefersReduced = useReducedMotion();
  const [visible, setVisible] = useState(() => {
    if (prefersReduced) return false;
    try {
      return sessionStorage.getItem(APP_CONFIG.storageKeys.loaderSeen) !== '1';
    } catch {
      return false;
    }
  });
  const [progress, setProgress] = useState(0);

  const dismiss = () => {
    try {
      sessionStorage.setItem(APP_CONFIG.storageKeys.loaderSeen, '1');
    } catch {
      // Ignore storage errors
    }
    setVisible(false);
  };

  useEffect(() => {
    if (!visible) return undefined;
    if (prefersReduced) {
      dismiss();
      return undefined;
    }

    const start = performance.now();
    const duration = 920;
    let raf;

    const tick = (now) => {
      const elapsed = now - start;
      const ratio = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - ratio, 3);
      setProgress(Math.round(eased * 100));

      if (ratio < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        window.setTimeout(dismiss, 140);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [prefersReduced, visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="dialog"
          aria-label="Memuat Temanbulu"
          initial={{ y: '0%' }}
          exit={{ y: '-100%' }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[100] flex flex-col justify-between p-6 md:p-10"
          style={{
            backgroundColor: 'var(--bg)',
            color: 'var(--ink)',
            borderBottom: '1px solid var(--line-strong)',
          }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <PawLogo className="h-5 w-5" style={{ color: 'var(--signal)' }} />
              <span className="font-mono-meta text-xs uppercase tracking-[0.14em]" style={{ color: 'var(--ink-muted)' }}>
                {APP_CONFIG.brandName}
              </span>
            </div>
            <button
              type="button"
              onClick={dismiss}
              className="min-h-[44px] px-3 font-mono-meta text-xs uppercase tracking-[0.12em] underline underline-offset-4 transition-opacity hover:opacity-100 opacity-75"
              style={{ color: 'var(--ink)' }}
            >
              Lewati
            </button>
          </div>

          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <p className="max-w-md font-serif-editorial text-2xl italic leading-snug md:text-4xl" style={{ color: 'var(--ink-muted)' }}>
              {APP_CONFIG.tagline}
            </p>
            <div className="font-mono-meta text-[clamp(4.5rem,18vw,11rem)] font-medium leading-[0.86] tracking-[-0.04em]">
              {String(progress).padStart(2, '0')}
            </div>
          </div>

          <div className="relative h-px w-full overflow-hidden" style={{ backgroundColor: 'var(--line)' }}>
            <motion.div
              className="h-full origin-left"
              style={{ backgroundColor: 'var(--signal)' }}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: progress / 100 }}
              transition={{ duration: 0.1, ease: 'linear' }}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
