import { motion, useReducedMotion } from 'motion/react';

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
const ROW_HEIGHT_EM = 1.15;

function DigitColumn({ digit }) {
  const prefersReduced = useReducedMotion();
  const numeric = Number.parseInt(digit, 10);

  if (Number.isNaN(numeric)) {
    return <span>{digit}</span>;
  }

  return (
    <span
      className="relative inline-block overflow-hidden align-bottom font-mono-meta"
      style={{ height: `${ROW_HEIGHT_EM}em`, lineHeight: `${ROW_HEIGHT_EM}em` }}
    >
      <motion.span
        className="flex flex-col shrink-0"
        initial={false}
        animate={{ y: `${-numeric * ROW_HEIGHT_EM}em` }}
        transition={
          prefersReduced
            ? { duration: 0 }
            : { duration: 0.72, ease: [0.22, 1, 0.36, 1] }
        }
      >
        {DIGITS.map((d) => (
          <span
            key={d}
            className="block shrink-0 text-center"
            style={{ height: `${ROW_HEIGHT_EM}em`, lineHeight: `${ROW_HEIGHT_EM}em` }}
          >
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
    <span className={`inline-flex items-center tabular-nums ${className}`} style={style} aria-label={str}>
      {str.split('').map((ch, idx) => (
        <DigitColumn key={`${idx}-${str.length}`} digit={ch} />
      ))}
    </span>
  );
}
