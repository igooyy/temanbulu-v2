import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { APP_CONFIG } from '../config.js';

function getInitialTheme() {
  if (typeof document === 'undefined') return 'dark';
  return document.documentElement.classList.contains('light') ? 'light' : 'dark';
}

function writeThemeToDom(resolved) {
  const root = document.documentElement;
  if (resolved === 'dark') {
    root.classList.add('dark');
    root.classList.remove('light');
  } else {
    root.classList.remove('dark');
    root.classList.add('light');
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', resolved === 'dark' ? '#0e1013' : '#f7f4ee');
  }
  try {
    localStorage.setItem(APP_CONFIG.storageKeys.theme, resolved);
  } catch {
    // Ignore storage errors
  }
}

export function useTheme() {
  const [theme, setThemeState] = useState(getInitialTheme);
  const fallbackTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (fallbackTimerRef.current) window.clearTimeout(fallbackTimerRef.current);
    };
  }, []);

  const applyTheme = useCallback((nextTheme, { animate = true, event = null } = {}) => {
    const resolved = nextTheme === 'light' ? 'light' : 'dark';
    const root = document.documentElement;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!animate || prefersReduced) {
      writeThemeToDom(resolved);
      setThemeState(resolved);
      return;
    }

    if (typeof document.startViewTransition === 'function') {
      let x = window.innerWidth / 2;
      let y = window.innerHeight / 2;

      const target = event?.currentTarget;
      if (target && typeof target.getBoundingClientRect === 'function') {
        const rect = target.getBoundingClientRect();
        x = rect.left + rect.width / 2;
        y = rect.top + rect.height / 2;
      } else if (typeof event?.clientX === 'number' && typeof event?.clientY === 'number') {
        x = event.clientX;
        y = event.clientY;
      }

      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      try {
        const transition = document.startViewTransition(() => {
          flushSync(() => {
            writeThemeToDom(resolved);
            setThemeState(resolved);
          });
        });

        transition.ready
          .then(() => {
            root.animate(
              {
                clipPath: [
                  `circle(0px at ${x}px ${y}px)`,
                  `circle(${endRadius}px at ${x}px ${y}px)`,
                ],
              },
              {
                duration: 600,
                easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                pseudoElement: '::view-transition-new(root)',
              }
            );
          })
          .catch(() => {
            // Ignore aborted rapid transitions
          });
        return;
      } catch {
        // Fall through to CSS fallback
      }
    }

    // Scoped CSS transition fallback for browsers without View Transitions API
    if (fallbackTimerRef.current) window.clearTimeout(fallbackTimerRef.current);
    root.classList.add('theme-transitioning');
    writeThemeToDom(resolved);
    setThemeState(resolved);
    fallbackTimerRef.current = window.setTimeout(() => {
      root.classList.remove('theme-transitioning');
      fallbackTimerRef.current = null;
    }, 420);
  }, []);

  const toggleTheme = useCallback(
    (event) => {
      applyTheme(theme === 'dark' ? 'light' : 'dark', { animate: true, event });
    },
    [applyTheme, theme]
  );

  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key === APP_CONFIG.storageKeys.theme && event.newValue) {
        applyTheme(event.newValue, { animate: false });
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [applyTheme]);

  return { theme, setTheme: applyTheme, toggleTheme };
}
