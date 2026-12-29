import { ArrowUp } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { APP_CONFIG } from '../../config.js';
import { PawLogo } from '../ui/PawLogo.jsx';
import { ThemeIcon } from '../ui/ThemeIcon.jsx';

export function Footer({ theme, onToggleTheme }) {
  const prefersReduced = useReducedMotion();
  const [clock, setClock] = useState('');
  const [hoveredIndex, setHoveredIndex] = useState(null);

  useEffect(() => {
    const formatNow = () => {
      try {
        return new Intl.DateTimeFormat('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          timeZoneName: 'short',
        }).format(new Date());
      } catch {
        return new Date().toLocaleTimeString('id-ID');
      }
    };

    setClock(formatNow());
    const id = window.setInterval(() => setClock(formatNow()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const scrollTop = () => {
    window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
  };

  const letters = APP_CONFIG.brandName.toUpperCase().split('');

  return (
    <footer
      className="border-t"
      style={{
        borderColor: 'var(--line)',
        backgroundColor: 'var(--bg)',
      }}
    >
      <div className="mx-auto max-w-[1440px] px-4 py-12 md:px-8 md:py-16">
        {/* Top Row: Disclaimer & Quick Controls */}
        <div className="grid gap-8 border-b pb-10 md:grid-cols-12" style={{ borderColor: 'var(--line)' }}>
          <div className="md:col-span-6">
            <div className="mb-3 flex items-center gap-2">
              <PawLogo className="h-4 w-4" style={{ color: 'var(--signal)' }} />
              <span className="font-mono-meta text-xs uppercase tracking-[0.1em]" style={{ color: 'var(--ink-muted)' }}>
                Pemberitahuan Keamanan
              </span>
            </div>
            <p className="max-w-xl text-sm leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
              Temanbulu hanya papan informasi. Kami tidak memverifikasi postingan. Waspadai penipuan
              dan jangan transfer uang sebelum bertemu langsung.
            </p>
          </div>

          <div className="flex flex-wrap items-start gap-x-10 gap-y-4 md:col-span-3">
            <div className="flex flex-col gap-2 text-sm">
              <Link to="/#papan" className="hover:underline underline-offset-4">Papan</Link>
              <Link to="/#playground" className="hover:underline underline-offset-4">Playground</Link>
              <Link to="/posting" className="hover:underline underline-offset-4">Posting</Link>
              <Link to="/tentang" className="hover:underline underline-offset-4">Tentang</Link>
            </div>
          </div>

          <div className="flex flex-col items-start gap-4 md:col-span-3 md:items-end">
            <div className="font-mono-meta text-xs tabular-nums" style={{ color: 'var(--ink-muted)' }}>
              {clock || '—'}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={(event) => onToggleTheme(event)}
                className="inline-flex min-h-[44px] items-center gap-2 border px-3 text-xs font-mono-meta transition-colors hover:opacity-80"
                style={{ borderColor: 'var(--line-strong)' }}
              >
                <ThemeIcon theme={theme} className="h-3.5 w-3.5" />
                {theme === 'dark' ? 'Kertas Hangat' : 'Tinta Malam'}
              </button>
              <button
                type="button"
                onClick={scrollTop}
                aria-label="Kembali ke atas"
                className="inline-flex h-11 w-11 items-center justify-center border transition-transform hover:-translate-y-0.5"
                style={{ borderColor: 'var(--line-strong)' }}
              >
                <ArrowUp className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Giant Reactive Wordmark */}
        <div
          className="flex select-none items-baseline justify-between overflow-hidden pt-8 md:pt-12"
          onMouseLeave={() => setHoveredIndex(null)}
          aria-hidden="true"
        >
          {letters.map((letter, idx) => {
            const distance = hoveredIndex === null ? 99 : Math.abs(hoveredIndex - idx);
            const isNear = distance <= 1;
            return (
              <motion.span
                key={`${letter}-${idx}`}
                onMouseEnter={() => setHoveredIndex(idx)}
                animate={
                  prefersReduced
                    ? undefined
                    : {
                        y: hoveredIndex === idx ? -14 : distance === 1 ? -6 : 0,
                        scaleY: hoveredIndex === idx ? 1.08 : 1,
                        color: hoveredIndex === idx ? 'var(--signal)' : 'var(--ink)',
                      }
                }
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="font-display text-[clamp(3.2rem,14.5vw,13.5rem)] font-bold leading-[0.82] tracking-[-0.055em]"
                style={{
                  opacity: hoveredIndex === null ? 1 : isNear ? 1 : 0.45,
                  transition: 'opacity 0.2s ease',
                }}
              >
                {letter}
              </motion.span>
            );
          })}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 font-mono-meta text-[11px]" style={{ color: 'var(--ink-subtle)' }}>
          <span>{APP_CONFIG.domain} · {APP_CONFIG.tagline}</span>
          <span>Ketik &ldquo;meow&rdquo; atau &ldquo;guguk&rdquo; untuk kejutan kecil.</span>
        </div>
      </div>
    </footer>
  );
}
