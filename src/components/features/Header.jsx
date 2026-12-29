import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Menu, Plus, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { APP_CONFIG } from '../../config.js';
import { triggerHaptic } from '../../lib/clientState.js';
import { PawLogo } from '../ui/PawLogo.jsx';
import { triggerPawRain } from '../ui/PawConfetti.jsx';
import { ScrambleLink } from '../ui/ScrambleLink.jsx';
import { ThemeIcon } from '../ui/ThemeIcon.jsx';

const NAV_ITEMS = [
  { to: '/#papan', label: 'Papan', hash: 'papan' },
  { to: '/#playground', label: 'Playground', hash: 'playground' },
  { to: '/tentang', label: 'Tentang' },
];

export function Header({ theme, onToggleTheme }) {
  const location = useLocation();
  const prefersReduced = useReducedMotion();
  const [menuOpen, setMenuOpen] = useState(false);
  const logoClicksRef = useRef({ count: 0, lastAt: 0 });
  const closeButtonRef = useRef(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const handleLogoClick = () => {
    const now = Date.now();
    const state = logoClicksRef.current;
    if (now - state.lastAt > 2500) {
      state.count = 1;
    } else {
      state.count += 1;
    }
    state.lastAt = now;

    if (state.count >= 7) {
      state.count = 0;
      triggerHaptic([15, 30, 15]);
      triggerPawRain('logo');
      toast('Meong! Kamu menemukan hujan jejak kaki.', {
        description: 'Terima kasih sudah peduli pada teman berbulu.',
      });
    }
  };

  const handleNavClick = (item) => {
    const wasMenuOpen = menuOpen;
    setMenuOpen(false);
    if (item.hash && location.pathname === '/') {
      const scrollNow = () => {
        const target = document.getElementById(item.hash);
        if (target) {
          target.scrollIntoView({
            behavior: prefersReduced ? 'auto' : 'smooth',
            block: 'start',
          });
        }
      };
      if (wasMenuOpen) {
        window.setTimeout(scrollNow, 80);
      } else {
        scrollNow();
      }
    }
  };

  const isNavActive = (item) => {
    if (item.hash === 'playground') {
      return location.pathname === '/' && location.hash === '#playground';
    }
    if (item.hash === 'papan') {
      return location.pathname === '/' && location.hash !== '#playground';
    }
    return location.pathname === item.to;
  };

  return (
    <>
      <header
        className="sticky top-0 z-50 border-b backdrop-blur-md"
        style={{
          backgroundColor: 'var(--header-bg)',
          borderColor: 'var(--line)',
        }}
      >
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-6 px-4 md:px-8">
          {/* Brand */}
          <Link
            to="/"
            onClick={handleLogoClick}
            className="group flex items-center gap-2.5 whitespace-nowrap shrink-0"
            aria-label={`${APP_CONFIG.brandName} Beranda`}
          >
            <PawLogo
              className="h-5 w-5 transition-transform duration-300 group-hover:rotate-12"
              style={{ color: 'var(--signal)' }}
            />
            <span className="font-display text-lg font-semibold tracking-[-0.03em]">
              {APP_CONFIG.brandName}
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-8 md:flex" aria-label="Navigasi utama">
            {NAV_ITEMS.map((item) => (
              <ScrambleLink
                key={item.to}
                to={item.to}
                label={item.label}
                active={isNavActive(item)}
                onClick={() => handleNavClick(item)}
                className="text-sm font-medium tracking-[-0.01em] hover:opacity-100"
              />
            ))}
          </nav>

          {/* Right controls */}
          <div className="flex items-center gap-2 md:gap-3 shrink-0">
            <button
              type="button"
              onClick={(event) => {
                triggerHaptic(8);
                onToggleTheme(event);
              }}
              aria-label={theme === 'dark' ? 'Ganti ke tema terang Kertas Hangat' : 'Ganti ke tema gelap Tinta Malam'}
              className="inline-flex h-10 w-10 min-w-[40px] items-center justify-center border transition-colors duration-200 hover:opacity-80"
              style={{
                borderColor: 'var(--line)',
                color: 'var(--ink)',
              }}
            >
              <ThemeIcon theme={theme} className="h-4 w-4" />
            </button>

            <Link
              to="/posting"
              onClick={() => triggerHaptic(10)}
              className="hidden sm:inline-flex h-10 items-center gap-1.5 whitespace-nowrap shrink-0 px-4 text-sm font-semibold tracking-[-0.01em] transition-transform duration-200 active:scale-95"
              style={{
                backgroundColor: 'var(--signal)',
                color: 'var(--signal-ink)',
              }}
            >
              <Plus className="h-4 w-4" strokeWidth={2.4} />
              Posting
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Buka menu navigasi"
              aria-expanded={menuOpen}
              className="inline-flex h-10 w-10 min-w-[40px] items-center justify-center border md:hidden"
              style={{
                borderColor: 'var(--line)',
                color: 'var(--ink)',
              }}
            >
              <Menu className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Fullscreen Overlay Menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Menu navigasi"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReduced ? 0 : 0.25 }}
            className="fixed inset-0 z-[80] flex flex-col justify-between p-6 backdrop-blur-xl md:hidden"
            style={{
              backgroundColor: 'var(--overlay-bg)',
              color: 'var(--ink)',
            }}
          >
            <div className="flex items-center justify-between border-b pb-4" style={{ borderColor: 'var(--line)' }}>
              <div className="flex items-center gap-2">
                <PawLogo className="h-5 w-5" style={{ color: 'var(--signal)' }} />
                <span className="font-display text-lg font-semibold tracking-[-0.03em]">
                  {APP_CONFIG.brandName}
                </span>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Tutup menu"
                className="inline-flex h-11 w-11 items-center justify-center border"
                style={{ borderColor: 'var(--line-strong)' }}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex flex-col gap-3 py-8" aria-label="Menu mobile">
              {[...NAV_ITEMS, { to: '/posting', label: '+ Posting' }].map((item, idx) => (
                <motion.div
                  key={item.to}
                  initial={prefersReduced ? false : { opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.4,
                    delay: idx * 0.06,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <Link
                    to={item.to}
                    onClick={() => handleNavClick(item)}
                    className="block py-2 font-display text-5xl font-semibold tracking-[-0.04em] transition-colors"
                    style={{
                      color: item.to === '/posting' ? 'var(--signal)' : 'var(--ink)',
                    }}
                  >
                    {item.label}
                  </Link>
                </motion.div>
              ))}
            </nav>

            <div className="flex items-center justify-between border-t pt-4" style={{ borderColor: 'var(--line)' }}>
              <span className="font-mono-meta text-xs" style={{ color: 'var(--ink-muted)' }}>
                {APP_CONFIG.tagline}
              </span>
              <button
                type="button"
                onClick={(event) => {
                  triggerHaptic(8);
                  onToggleTheme(event);
                }}
                className="inline-flex min-h-[44px] items-center gap-2 border px-3 font-mono-meta text-xs"
                style={{ borderColor: 'var(--line-strong)' }}
              >
                <ThemeIcon theme={theme} className="h-3.5 w-3.5" />
                {theme === 'dark' ? 'Terang' : 'Gelap'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Floating Action Button (+ Posting) */}
      {location.pathname !== '/posting' && (
        <Link
          to="/posting"
          onClick={() => triggerHaptic(12)}
          aria-label="Buat postingan baru"
          className="fixed bottom-5 right-5 z-40 inline-flex h-12 items-center gap-2 px-4 font-semibold tracking-[-0.01em] shadow-lg transition-transform active:scale-95 sm:hidden"
          style={{
            backgroundColor: 'var(--signal)',
            color: 'var(--signal-ink)',
          }}
        >
          <Plus className="h-4 w-4" strokeWidth={2.5} />
          Posting
        </Link>
      )}
    </>
  );
}
