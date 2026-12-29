import { useRef } from 'react';

export function PinInput({
  value = '',
  onChange,
  idPrefix = 'pin',
  label = 'PIN 4 digit',
  disabled = false,
  error = '',
  autoFocusFirst = false,
}) {
  const refs = useRef([]);
  const digits = Array.from({ length: 4 }, (_, i) => value[i] || '');

  const focusAt = (index) => {
    const el = refs.current[index];
    if (el && typeof el.focus === 'function') {
      el.focus();
      el.select();
    }
  };

  const commit = (nextArray) => {
    onChange(nextArray.join('').slice(0, 4));
  };

  const handleChange = (index, raw) => {
    const cleaned = raw.replace(/\D+/g, '');
    if (!cleaned) {
      const next = [...digits];
      next[index] = '';
      commit(next);
      return;
    }

    if (cleaned.length > 1) {
      const next = [...digits];
      cleaned
        .slice(0, 4 - index)
        .split('')
        .forEach((d, offset) => {
          next[index + offset] = d;
        });
      commit(next);
      focusAt(Math.min(3, index + cleaned.length));
      return;
    }

    const next = [...digits];
    next[index] = cleaned[0];
    commit(next);
    if (index < 3) focusAt(index + 1);
  };

  const handleKeyDown = (index, event) => {
    if (event.key === 'Backspace') {
      if (!digits[index] && index > 0) {
        event.preventDefault();
        const next = [...digits];
        next[index - 1] = '';
        commit(next);
        focusAt(index - 1);
      }
    } else if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      focusAt(index - 1);
    } else if (event.key === 'ArrowRight' && index < 3) {
      event.preventDefault();
      focusAt(index + 1);
    }
  };

  const handlePaste = (event) => {
    const text = event.clipboardData.getData('text').replace(/\D+/g, '').slice(0, 4);
    if (!text) return;
    event.preventDefault();
    const next = Array.from({ length: 4 }, (_, i) => text[i] || '');
    commit(next);
    focusAt(Math.min(3, text.length - 1));
  };

  return (
    <div>
      <div className="flex items-center gap-2.5" role="group" aria-label={label}>
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(el) => {
              refs.current[index] = el;
            }}
            id={`${idPrefix}-${index}`}
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            maxLength={4}
            autoFocus={autoFocusFirst && index === 0}
            disabled={disabled}
            value={digit}
            aria-label={`${label} angka ke-${index + 1}`}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${idPrefix}-error` : undefined}
            onChange={(e) => handleChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            onPaste={handlePaste}
            className="h-13 w-12 min-w-[44px] border text-center font-mono-meta text-xl font-medium transition-colors focus:outline-none disabled:opacity-50"
            style={{
              backgroundColor: 'var(--bg)',
              color: 'var(--ink)',
              borderColor: error ? 'var(--urgent)' : digit ? 'var(--signal)' : 'var(--line-strong)',
            }}
          />
        ))}
      </div>
      {error && (
        <p id={`${idPrefix}-error`} className="mt-2 text-xs" style={{ color: 'var(--urgent)' }}>
          {error}
        </p>
      )}
    </div>
  );
}
