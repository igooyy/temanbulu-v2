import { Check } from 'lucide-react';
import { triggerHaptic } from '../../lib/clientState.js';
import { CropMarks } from '../../components/ui/CropMarks.jsx';

export function ColorSwitcher({ accent, palettes, onSelect }) {
  return (
    <div
      className="crop-frame border p-5 md:p-6"
      style={{
        backgroundColor: 'var(--surface)',
        borderColor: 'var(--line)',
      }}
    >
      <CropMarks />
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="font-mono-meta text-[11px] uppercase tracking-[0.12em]" style={{ color: 'var(--ink-subtle)' }}>
            02 · Pengalih Warna Signal
          </p>
          <h3 className="mt-1 font-display text-xl font-semibold tracking-[-0.02em]">
            Ganti aksen seluruh situs seketika
          </h3>
        </div>
        <span className="font-mono-meta text-xs" style={{ color: 'var(--signal)' }}>
          {accent.name} · {accent.hex}
        </span>
      </div>

      <div
        className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-7"
        role="radiogroup"
        aria-label="Pilih warna aksen"
      >
        {palettes.map((palette) => {
          const active = palette.id === accent.id;
          return (
            <button
              key={palette.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => {
                triggerHaptic(10);
                onSelect(palette);
              }}
              className="group flex min-h-[56px] flex-col justify-between border p-2.5 text-left transition-transform duration-150 active:scale-95"
              style={{
                borderColor: active ? palette.hex : 'var(--line)',
                backgroundColor: active ? 'var(--bg)' : 'transparent',
              }}
            >
              <div className="flex items-center justify-between">
                <span
                  className="inline-flex h-5 w-5 items-center justify-center"
                  style={{ backgroundColor: palette.hex, color: palette.ink }}
                >
                  {active && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                </span>
                <span className="font-mono-meta text-[10px]" style={{ color: 'var(--ink-subtle)' }}>
                  {palette.hex.toUpperCase()}
                </span>
              </div>
              <span className="mt-2 truncate text-xs font-medium">{palette.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
