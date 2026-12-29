import { PhysicsToybox } from './PhysicsToybox.jsx';
import { ColorSwitcher } from './ColorSwitcher.jsx';
import { AdoptionPosterGenerator } from '../poster/AdoptionPosterGenerator.jsx';

export default function PlaygroundSection({ posts = [], accent, palettes = [], onSelectAccent }) {
  return (
    <section
      id="playground"
      aria-labelledby="playground-heading"
      className="scroll-mt-20 border-t"
      style={{
        borderColor: 'var(--line)',
        backgroundColor: 'var(--surface)',
      }}
    >
      <div className="mx-auto max-w-[1440px] px-4 py-16 md:px-8 md:py-24">
        <div className="mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-mono-meta text-[11px] uppercase tracking-[0.14em]" style={{ color: 'var(--signal)' }}>
              Pojok Main Temanbulu
            </p>
            <h2
              id="playground-heading"
              className="mt-2 max-w-2xl font-display text-3xl font-semibold tracking-[-0.035em] md:text-5xl"
              style={{ textWrap: 'balance' }}
            >
              Ruang bermain, ganti warna, dan buat poster{' '}
              <span className="font-serif-editorial italic font-normal" style={{ color: 'var(--signal)' }}>
                siap sebar.
              </span>
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
            Interaksi fisika dimuat hanya saat kamu sampai di sini agar beranda tetap ringan di perangkat mobile.
          </p>
        </div>

        <div className="flex flex-col gap-6 md:gap-8">
          <PhysicsToybox accentHex={accent?.hex} />
          <ColorSwitcher accent={accent} palettes={palettes} onSelect={onSelectAccent} />
          <AdoptionPosterGenerator posts={posts} accent={accent} palettes={palettes} />
        </div>
      </div>
    </section>
  );
}
