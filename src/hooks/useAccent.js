import { useCallback, useEffect, useState } from 'react';
import { APP_CONFIG } from '../config.js';
import { ACCENT_PALETTES, DEFAULT_ACCENT } from '../data/accents.js';

function readStoredAccent() {
  try {
    const raw = localStorage.getItem(APP_CONFIG.storageKeys.accent);
    if (!raw) return DEFAULT_ACCENT;
    const parsed = JSON.parse(raw);
    const match = ACCENT_PALETTES.find((p) => p.id === parsed?.id || p.hex === parsed?.hex);
    return match || DEFAULT_ACCENT;
  } catch {
    return DEFAULT_ACCENT;
  }
}

export function applyAccentVariables(palette) {
  if (typeof document === 'undefined' || !palette) return;
  const root = document.documentElement;
  root.style.setProperty('--signal', palette.hex);
  root.style.setProperty('--signal-rgb', palette.rgb);
  root.style.setProperty('--signal-ink', palette.ink);
}

export function useAccent() {
  const [accent, setAccentState] = useState(readStoredAccent);

  const setAccent = useCallback((palette) => {
    if (!palette) return;
    applyAccentVariables(palette);
    setAccentState(palette);
    try {
      localStorage.setItem(APP_CONFIG.storageKeys.accent, JSON.stringify(palette));
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new CustomEvent('temanbulu:accent-change', { detail: palette }));
  }, []);

  useEffect(() => {
    applyAccentVariables(accent);
  }, [accent]);

  useEffect(() => {
    const onExternal = (event) => {
      if (event?.detail?.id && event.detail.id !== accent.id) {
        setAccentState(event.detail);
      }
    };
    window.addEventListener('temanbulu:accent-change', onExternal);
    return () => window.removeEventListener('temanbulu:accent-change', onExternal);
  }, [accent.id]);

  return { accent, setAccent, palettes: ACCENT_PALETTES };
}
