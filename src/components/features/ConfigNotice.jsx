import { Copy, Check, ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CropMarks } from '../ui/CropMarks.jsx';

export function ConfigNotice({ compact = false }) {
  const [copied, setCopied] = useState(false);

  const envSnippet = `VITE_SUPABASE_URL=https://xxxxx.supabase.co\nVITE_SUPABASE_ANON_KEY=eyJhbGciOi...`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(envSnippet);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <section
      className={`crop-frame border ${compact ? 'p-6 md:p-8' : 'mx-auto my-8 max-w-3xl p-6 md:p-10'}`}
      style={{
        backgroundColor: 'var(--surface)',
        borderColor: 'var(--line-strong)',
      }}
      aria-labelledby="config-notice-title"
    >
      <CropMarks />
      <p className="font-mono-meta text-[11px] uppercase tracking-[0.12em]" style={{ color: 'var(--signal)' }}>
        Konfigurasi belum lengkap
      </p>
      <h2
        id="config-notice-title"
        className="mt-2 font-display text-2xl font-semibold tracking-[-0.03em] md:text-3xl"
      >
        Sambungkan proyek Supabase untuk mengaktifkan papan adopsi.
      </h2>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed md:text-base" style={{ color: 'var(--ink-muted)' }}>
        Variabel lingkungan <code className="font-mono-meta text-xs">VITE_SUPABASE_URL</code> dan{' '}
        <code className="font-mono-meta text-xs">VITE_SUPABASE_ANON_KEY</code> belum diatur. Tenang,
        aplikasi tetap aman berjalan — kamu masih bisa mencoba Pojok Main, Pengalih Warna, dan
        Pembuat Poster di bawah.
      </p>

      <ol className="mt-6 space-y-2.5 text-sm" style={{ color: 'var(--ink-muted)' }}>
        <li>
          <span className="font-mono-meta mr-2" style={{ color: 'var(--ink)' }}>01.</span>
          Buat proyek baru di Supabase dan jalankan isi file{' '}
          <code className="font-mono-meta text-xs" style={{ color: 'var(--ink)' }}>supabase/schema.sql</code>{' '}
          di SQL Editor.
        </li>
        <li>
          <span className="font-mono-meta mr-2" style={{ color: 'var(--ink)' }}>02.</span>
          Salin Project URL dan anon public key ke file{' '}
          <code className="font-mono-meta text-xs" style={{ color: 'var(--ink)' }}>.env</code>.
        </li>
        <li>
          <span className="font-mono-meta mr-2" style={{ color: 'var(--ink)' }}>03.</span>
          Jalankan ulang server dev atau deploy ulang di Vercel.
        </li>
      </ol>

      <div
        className="mt-5 flex items-start justify-between gap-4 border p-4"
        style={{
          backgroundColor: 'var(--bg)',
          borderColor: 'var(--line)',
        }}
      >
        <pre className="overflow-x-auto font-mono-meta text-xs leading-relaxed">
          {envSnippet}
        </pre>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Salin contoh env"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center border transition-colors hover:opacity-80"
          style={{ borderColor: 'var(--line-strong)' }}
        >
          {copied ? <Check className="h-4 w-4" style={{ color: 'var(--signal)' }} /> : <Copy className="h-4 w-4" />}
        </button>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <a
          href="#playground"
          className="inline-flex min-h-[44px] items-center gap-2 px-5 text-sm font-semibold"
          style={{
            backgroundColor: 'var(--signal)',
            color: 'var(--signal-ink)',
          }}
        >
          Buka Playground
          <ArrowRight className="h-4 w-4" />
        </a>
        <Link
          to="/tentang"
          className="inline-flex min-h-[44px] items-center border px-5 text-sm font-medium"
          style={{ borderColor: 'var(--line-strong)' }}
        >
          Pelajari cara kerja
        </Link>
      </div>
    </section>
  );
}
