import { useCallback, useEffect, useState } from 'react';
import { APP_CONFIG } from '../config.js';

function getInitialTheme() {
  if (typeof document === 'undefined') return 'dark';
  return document.documentElement.classList.contains('light') ? 'light' : 'dark';
}

export function useTheme() {
  const [theme, setThemeState] = useState(getInitialTheme);

  const applyTheme = useCallback((nextTheme) => {
    const resolved = nextTheme === 'light' ? 'light' : 'dark';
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
    setThemeState(resolved);
  }, []);

  const toggleTheme = useCallback(() => {
    applyTheme(theme === 'dark' ? 'light' : 'dark');
  }, [applyTheme, theme]);

  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key === APP_CONFIG.storageKeys.theme && event.newValue) {
        applyTheme(event.newValue);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [applyTheme]);

  return { theme, setTheme: applyTheme, toggleTheme };
}
