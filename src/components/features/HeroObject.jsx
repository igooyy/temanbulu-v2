import { motion, useReducedMotion } from 'motion/react';
import { triggerHaptic } from '../../lib/clientState.js';
import { CropMarks } from '../ui/CropMarks.jsx';

export function HeroObject() {
  const prefersReduced = useReducedMotion();

  return (
    <div
      className="crop-frame flex h-full min-h-[290px] flex-col justify-between border p-5 md:min-h-[380px] md:p-6"
      style={{
        borderColor: 'var(--line)',
        backgroundColor: 'var(--surface)',
      }}
    >
      <CropMarks />
      <div className="flex items-center justify-between font-mono-meta text-[11px] uppercase tracking-[0.12em]" style={{ color: 'var(--ink-muted)' }}>
        <span>Objek 01</span>
        <span style={{ color: 'var(--signal)' }}>Seret aku</span>
      </div>

      <div className="relative flex flex-1 items-center justify-center py-4">
        <motion.div
          data-cursor="seret"
          drag={!prefersReduced}
          dragSnapToOrigin
          dragElastic={0.42}
          dragTransition={{ bounceStiffness: 340, bounceDamping: 18 }}
          whileDrag={{ scale: 1.06, rotate: 6 }}
          whileHover={prefersReduced ? undefined : { scale: 1.03, rotate: -2 }}
          onDragStart={() => triggerHaptic(10)}
          className="relative select-none touch-none"
          aria-label="Ilustrasi geometris kucing yang dapat diseret"
        >
          <svg
            viewBox="0 0 240 240"
            className="h-44 w-44 md:h-56 md:w-56"
            role="img"
            aria-label="Ilustrasi geometris kucing Temanbulu"
          >
            {/* Outer subtle architectural ring */}
            <circle
              cx="120"
              cy="128"
              r="96"
              fill="none"
              stroke="var(--line-strong)"
              strokeWidth="1"
              strokeDasharray="4 6"
            />
            {/* Geometric cat ears */}
            <polygon points="56,108 68,42 108,82" fill="var(--ink)" />
            <polygon points="184,108 172,42 132,82" fill="var(--ink)" />
            <polygon points="69,96 76,59 98,82" fill="var(--signal)" />
            <polygon points="171,96 164,59 142,82" fill="var(--signal)" />

            {/* Head */}
            <ellipse cx="120" cy="134" rx="70" ry="60" fill="var(--ink)" />

            {/* Expressive geometric eyes */}
            <rect x="86" y="114" width="18" height="22" rx="9" fill="var(--bg)" />
            <rect x="136" y="114" width="18" height="22" rx="9" fill="var(--bg)" />
            <circle cx="97" cy="126" r="4.5" fill="var(--signal)" />
            <circle cx="147" cy="126" r="4.5" fill="var(--signal)" />

            {/* Nose & whiskers */}
            <polygon points="113,142 127,142 120,151" fill="var(--signal)" />
            <line x1="60" y1="142" x2="94" y2="146" stroke="var(--bg)" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="56" y1="154" x2="92" y2="154" stroke="var(--bg)" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="180" y1="142" x2="146" y2="146" stroke="var(--bg)" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="184" y1="154" x2="148" y2="154" stroke="var(--bg)" strokeWidth="2.5" strokeLinecap="round" />

            {/* Paw badge tucked below chin */}
            <circle cx="120" cy="194" r="17" fill="var(--signal)" />
            <circle cx="111" cy="190" r="2.7" fill="var(--signal-ink)" />
            <circle cx="117" cy="184" r="2.7" fill="var(--signal-ink)" />
            <circle cx="124" cy="184" r="2.7" fill="var(--signal-ink)" />
            <circle cx="129" cy="190" r="2.6" fill="var(--signal-ink)" />
            <ellipse cx="120" cy="198" rx="6.5" ry="4.5" fill="var(--signal-ink)" />
          </svg>
        </motion.div>
      </div>

      <div className="flex items-center justify-between font-mono-meta text-[11px]" style={{ color: 'var(--ink-subtle)' }}>
        <span>Tarik &amp; lepaskan untuk memantul</span>
        <span>Kucing · Anjing</span>
      </div>
    </div>
  );
}
