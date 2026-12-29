import { useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function ScrambleLink({ to, label, className = '', onClick, active = false }) {
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState(label);
  const frameRef = useRef(null);

  useEffect(() => {
    setDisplay(label);
  }, [label]);

  useEffect(() => {
    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, []);

  const triggerScramble = () => {
    if (prefersReduced) return;
    if (frameRef.current) cancelAnimationFrame(frameRef.current);
    let iteration = 0;
    const total = label.length;

    const step = () => {
      iteration += 0.55;
      const next = label
        .split('')
        .map((char, index) => {
          if (char === ' ') return ' ';
          if (index < iteration) return label[index];
          return CHARS[Math.floor(Math.random() * CHARS.length)].toLowerCase();
        })
        .join('');
      setDisplay(next);

      if (iteration < total) {
        frameRef.current = requestAnimationFrame(step);
      } else {
        setDisplay(label);
      }
    };

    frameRef.current = requestAnimationFrame(step);
  };

  const reset = () => {
    if (frameRef.current) cancelAnimationFrame(frameRef.current);
    setDisplay(label);
  };

  return (
    <Link
      to={to}
      onClick={onClick}
      onMouseEnter={triggerScramble}
      onMouseLeave={reset}
      className={`relative whitespace-nowrap shrink-0 transition-colors duration-200 ${className}`}
      style={{ color: active ? 'var(--signal)' : undefined }}
    >
      {display}
      {active && (
        <span
          className="absolute -bottom-1 left-0 right-0 h-px"
          style={{ backgroundColor: 'var(--signal)' }}
          aria-hidden="true"
        />
      )}
    </Link>
  );
}
