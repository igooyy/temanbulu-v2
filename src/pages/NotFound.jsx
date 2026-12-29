import { Link } from 'react-router-dom';
import { PawLogo } from '../components/ui/PawLogo.jsx';

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[68vh] max-w-3xl flex-col items-center justify-center px-4 py-16 text-center">
      <div className="flex items-center gap-3 font-mono-meta text-xs uppercase tracking-[0.14em]" style={{ color: 'var(--signal)' }}>
        <PawLogo className="h-4 w-4" />
        Halaman tersesat
      </div>
      <h1 className="mt-4 font-display text-[clamp(5rem,18vw,10rem)] font-bold leading-[0.86] tracking-[-0.06em]">
        404
      </h1>
      <p className="mt-4 max-w-md font-serif-editorial text-2xl italic md:text-3xl" style={{ color: 'var(--ink-muted)' }}>
        Kucingnya sudah kabur ke halaman lain.
      </p>
      <p className="mt-3 max-w-md text-sm" style={{ color: 'var(--ink-subtle)' }}>
        Tautan yang kamu buka tidak ditemukan atau postingan mungkin sudah dihapus oleh pengirimnya.
      </p>
      <Link
        to="/"
        className="mt-8 inline-flex min-h-[48px] items-center px-7 text-sm font-semibold"
        style={{
          backgroundColor: 'var(--signal)',
          color: 'var(--signal-ink)',
        }}
      >
        Kembali ke papan adopsi
      </Link>
    </main>
  );
}
