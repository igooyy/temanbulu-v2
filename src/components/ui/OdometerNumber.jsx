import { motion, useReducedMotion } from 'motion/react';

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

function DigitColumn({ digit }) {
  const prefersReduced = useReducedMotion();
  const numeric = Number.parseInt(digit, 10);

  if (Number.isNaN(numeric)) {
    return <span>{digit}</span>;
  }

  return (
    <span className="relative inline-flex h-[1.1em] overflow-hidden align-bottom font-mono-meta">
      <motion.span
        className="flex flex-col leading-[1.1em]"
        initial={false}
        animate={{ y: `-${numeric * 10}%` }}
        transition={
          prefersReduced
            ? { duration: 0 }
            : { duration: 0.72, ease: [0.22, 1, 0.36, 1] }
        }
      >
        {DIGITS.map((d) => (
          <span key={d} className="h-[1.1em] leading-[1.1em] text-center">
            {d}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

export function OdometerNumber({ value = 0, minDigits = 2, className = '', style }) {
  const str = String(Math.max(0, Math.floor(Number(value) || 0))).padStart(minDigits, '0');

  return (
    <span className={`inline-flex items-baseline tabular-nums ${className}`} style={style} aria-label={str}>
      {str.split('').map((ch, idx) => (
        <DigitColumn key={`${idx}-${str.length}`} digit={ch} />
      ))}
    </span>
  );
}
