import { STATUS_META } from '../../config.js';

export function StatusBadge({ status, compact = false, className = '' }) {
  const meta = STATUS_META[status] || STATUS_META.adopt;

  const toneStyles = {
    signal: {
      backgroundColor: 'var(--signal)',
      color: 'var(--signal-ink)',
      borderColor: 'var(--signal)',
    },
    foster: {
      backgroundColor: 'transparent',
      color: 'var(--foster)',
      borderColor: 'var(--foster)',
    },
    urgent: {
      backgroundColor: 'var(--urgent)',
      color: '#ffffff',
      borderColor: 'var(--urgent)',
    },
    adopted: {
      backgroundColor: 'transparent',
      color: 'var(--adopted)',
      borderColor: 'var(--line-strong)',
    },
  };

  const style = toneStyles[meta.tone] || toneStyles.signal;

  return (
    <span
      style={style}
      className={`inline-flex items-center whitespace-nowrap shrink-0 border font-mono-meta font-medium uppercase tracking-[0.08em] ${
        compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'
      } ${className}`}
    >
      {compact ? meta.shortLabel : meta.label}
    </span>
  );
}
