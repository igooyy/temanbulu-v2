import { LayoutGrid, List, Search, X, ArrowDown, Plus, RefreshCw } from 'lucide-react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react';
import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { APP_CONFIG } from '../config.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { usePosts } from '../hooks/usePosts.js';
import { useStats } from '../hooks/useStats.js';
import { isSupabaseConfigured } from '../lib/supabase.js';
import { ConfigNotice } from '../components/features/ConfigNotice.jsx';
import { HeroObject } from '../components/features/HeroObject.jsx';
import { PostCard, PostCardSkeleton } from '../components/features/PostCard.jsx';
import { PostTable } from '../components/features/PostTable.jsx';
import { MagneticButton } from '../components/ui/MagneticButton.jsx';
import { OdometerNumber } from '../components/ui/OdometerNumber.jsx';
import { PostDetailView } from './Detail.jsx';

const PlaygroundSection = lazy(() => import('../features/playground/PlaygroundSection.jsx'));

const ANIMAL_FILTERS = [
  { value: 'semua', label: 'Semua' },
  { value: 'kucing', label: 'Kucing' },
  { value: 'anjing', label: 'Anjing' },
];

const STATUS_FILTERS = [
  { value: 'semua', label: 'Semua' },
  { value: 'adopt', label: 'Open Adopt' },
  { value: 'foster', label: 'Butuh Foster' },
  { value: 'darurat', label: 'Darurat / Ditemukan' },
  { value: 'adopted', label: 'Sudah Teradopsi' },
];

export default function Home({ accent, palettes, onSelectAccent }) {
  const prefersReduced = useReducedMotion();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialCity = searchParams.get('kota') || '';
  const initialAnimal = searchParams.get('jenis') || 'semua';
  const initialStatus = searchParams.get('status') || 'semua';

  const [cityInput, setCityInput] = useState(initialCity);
  const [animalFilter, setAnimalFilter] = useState(initialAnimal);
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [viewMode, setViewMode] = useState('grid');
  const [selectedPost, setSelectedPost] = useState(null);

  const debouncedCity = useDebounce(cityInput, 300);

  // Sync filters to URL query params (?kota=&jenis=&status=)
  useEffect(() => {
    const next = new URLSearchParams();
    if (debouncedCity.trim()) next.set('kota', debouncedCity.trim());
    if (animalFilter !== 'semua') next.set('jenis', animalFilter);
    if (statusFilter !== 'semua') next.set('status', statusFilter);
    setSearchParams(next, { replace: true });
  }, [animalFilter, debouncedCity, setSearchParams, statusFilter]);

  const {
    posts,
    loading,
    loadingMore,
    error,
    hasMore,
    totalCount,
    loadMore,
    refetch,
    updatePostLocally,
    removePostLocally,
  } = usePosts({
    city: debouncedCity,
    animalType: animalFilter,
    status: statusFilter,
  });

  const { stats, refetch: refetchStats } = useStats();

  // Headline gentle pointer response
  const headX = useMotionValue(0);
  const headY = useMotionValue(0);
  const springHeadX = useSpring(headX, { stiffness: 120, damping: 20 });
  const springHeadY = useSpring(headY, { stiffness: 120, damping: 20 });

  const handleHeroPointer = (event) => {
    if (prefersReduced || event.pointerType !== 'mouse') return;
    const rect = event.currentTarget.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;
    headX.set(nx * 14);
    headY.set(ny * 8);
  };

  const resetHeroPointer = () => {
    headX.set(0);
    headY.set(0);
  };

  const openDetailModal = (post) => {
    setSelectedPost(post);
    window.history.pushState({ modalPostId: post.id }, '', `/hewan/${post.id}`);
  };

  const closeDetailModal = () => {
    setSelectedPost(null);
    if (window.location.pathname.startsWith('/hewan/')) {
      const qs = searchParams.toString();
      window.history.replaceState(null, '', qs ? `/?${qs}` : '/');
    }
  };

  useEffect(() => {
    const onPopState = () => {
      if (!window.location.pathname.startsWith('/hewan/')) {
        setSelectedPost(null);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const hasActiveFilters =
    Boolean(cityInput.trim()) || animalFilter !== 'semua' || statusFilter !== 'semua';

  const resetFilters = () => {
    setCityInput('');
    setAnimalFilter('semua');
    setStatusFilter('semua');
  };

  return (
    <main>
      {/* Editorial Hero */}
      <section
        onPointerMove={handleHeroPointer}
        onPointerLeave={resetHeroPointer}
        className="border-b"
        style={{ borderColor: 'var(--line)' }}
      >
        <div className="mx-auto max-w-[1440px] px-4 py-10 md:px-8 md:py-16">
          <div className="grid items-stretch gap-8 lg:grid-cols-12">
            {/* Headline & CTAs */}
            <div className="flex flex-col justify-between gap-8 lg:col-span-8">
              <div>
                <p className="font-mono-meta text-[11px] uppercase tracking-[0.14em]" style={{ color: 'var(--ink-subtle)' }}>
                  Papan publik tanpa login · Kucing &amp; anjing Indonesia
                </p>

                <motion.h1
                  style={{
                    x: springHeadX,
                    y: springHeadY,
                    textWrap: 'balance',
                  }}
                  className="mt-5 font-display text-[clamp(2.85rem,7.2vw,6.15rem)] font-semibold leading-[0.94] tracking-[-0.045em]"
                >
                  Setiap bulu{' '}
                  <span
                    className="font-serif-editorial italic font-normal"
                    style={{ color: 'var(--signal)' }}
                  >
                    berhak
                  </span>{' '}
                  punya rumah.
                </motion.h1>

                <p className="mt-6 max-w-xl text-base leading-relaxed md:text-lg" style={{ color: 'var(--ink-muted)' }}>
                  Laporkan penemuan darurat, buka foster, atau carikan keluarga baru dalam hitungan
                  detik — tanpa perlu membuat akun.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <MagneticButton
                  as="a"
                  href="#papan"
                  className="inline-flex min-h-[48px] items-center gap-2 px-6 text-sm font-semibold"
                  style={{
                    backgroundColor: 'var(--signal)',
                    color: 'var(--signal-ink)',
                  }}
                >
                  Lihat Papan Adopsi
                  <ArrowDown className="h-4 w-4" />
                </MagneticButton>
                <MagneticButton
                  as={Link}
                  to="/posting"
                  className="inline-flex min-h-[48px] items-center gap-2 border px-6 text-sm font-semibold"
                  style={{
                    borderColor: 'var(--line-strong)',
                    color: 'var(--ink)',
                  }}
                >
                  <Plus className="h-4 w-4" />
                  Posting Tanpa Login
                </MagneticButton>
              </div>
            </div>

            {/* Draggable 2D Cat Object */}
            <div className="lg:col-span-4">
              <HeroObject />
            </div>
          </div>

          {/* Live Odometer Stats Strip */}
          <div
            className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 border-t pt-6 font-mono-meta text-xs md:text-sm"
            style={{ borderColor: 'var(--line)', color: 'var(--ink-muted)' }}
          >
            <div className="inline-flex items-baseline gap-2">
              <OdometerNumber
                value={isSupabaseConfigured ? stats.waiting : 0}
                className="text-lg font-medium md:text-xl"
                style={{ color: 'var(--ink)' }}
              />
              <span>menunggu rumah</span>
            </div>
            <span aria-hidden="true" style={{ color: 'var(--line-strong)' }}>·</span>
            <div className="inline-flex items-baseline gap-2">
              <OdometerNumber
                value={isSupabaseConfigured ? stats.adopted : 0}
                className="text-lg font-medium md:text-xl"
                style={{ color: 'var(--signal)' }}
              />
              <span>sudah pulang</span>
            </div>
            <span aria-hidden="true" style={{ color: 'var(--line-strong)' }}>·</span>
            <div className="inline-flex items-baseline gap-2">
              <OdometerNumber
                value={isSupabaseConfigured ? stats.urgent : 0}
                className="text-lg font-medium md:text-xl"
                style={{ color: 'var(--urgent)' }}
              />
              <span>perlu segera</span>
            </div>
          </div>
        </div>
      </section>

      {/* Papan Adopsi Section */}
      <section id="papan" aria-labelledby="board-heading" className="scroll-mt-24">
        <div className="mx-auto max-w-[1440px] px-4 py-12 md:px-8 md:py-16">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono-meta text-[11px] uppercase tracking-[0.14em]" style={{ color: 'var(--signal)' }}>
                Papan Terbaru
              </p>
              <h2
                id="board-heading"
                className="mt-1 font-display text-3xl font-semibold tracking-[-0.03em] md:text-4xl"
              >
                Info Adopsi, Foster &amp; Darurat
              </h2>
            </div>

            {isSupabaseConfigured && typeof totalCount === 'number' && (
              <span className="font-mono-meta text-xs" style={{ color: 'var(--ink-muted)' }}>
                Menampilkan {posts.length} dari {totalCount} laporan
              </span>
            )}
          </div>

          {!isSupabaseConfigured ? (
            <ConfigNotice compact />
          ) : (
            <>
              {/* Editorial Sticky Filter Bar */}
              <div
                className="sticky top-16 z-30 -mx-4 mb-8 border-y px-4 py-3.5 backdrop-blur-md md:-mx-8 md:px-8"
                style={{
                  borderColor: 'var(--line)',
                  backgroundColor: 'var(--header-bg)',
                }}
              >
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  {/* Search + Animal filter */}
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="relative min-w-[200px] flex-1 sm:max-w-[240px]">
                      <Search
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
                        style={{ color: 'var(--ink-subtle)' }}
                      />
                      <input
                        type="search"
                        value={cityInput}
                        onChange={(e) => setCityInput(e.target.value)}
                        placeholder="Cari kota atau wilayah..."
                        aria-label="Cari berdasarkan kota atau wilayah"
                        className="h-10 w-full border pl-9 pr-8 text-sm focus:outline-none"
                        style={{
                          backgroundColor: 'var(--bg)',
                          borderColor: 'var(--line-strong)',
                          color: 'var(--ink)',
                        }}
                      />
                      {cityInput && (
                        <button
                          type="button"
                          onClick={() => setCityInput('')}
                          aria-label="Hapus pencarian kota"
                          className="absolute right-2 top-1/2 -translate-y-1/2 p-1"
                        >
                          <X className="h-3.5 w-3.5" style={{ color: 'var(--ink-muted)' }} />
                        </button>
                      )}
                    </div>

                    <div
                      className="flex border"
                      role="group"
                      aria-label="Filter jenis hewan"
                      style={{ borderColor: 'var(--line-strong)' }}
                    >
                      {ANIMAL_FILTERS.map((opt) => {
                        const active = animalFilter === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setAnimalFilter(opt.value)}
                            className="h-10 whitespace-nowrap px-3 text-xs font-medium transition-colors"
                            style={{
                              backgroundColor: active ? 'var(--ink)' : 'transparent',
                              color: active ? 'var(--bg)' : 'var(--ink)',
                            }}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Status filter + View Toggle */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div
                      className="no-scrollbar flex items-center gap-1 overflow-x-auto pb-0.5"
                      role="group"
                      aria-label="Filter status"
                    >
                      {STATUS_FILTERS.map((opt) => {
                        const active = statusFilter === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setStatusFilter(opt.value)}
                            className="h-9 whitespace-nowrap shrink-0 border px-3 font-mono-meta text-[11px] transition-colors"
                            style={{
                              backgroundColor: active ? 'var(--signal)' : 'transparent',
                              color: active ? 'var(--signal-ink)' : 'var(--ink-muted)',
                              borderColor: active ? 'var(--signal)' : 'var(--line)',
                            }}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>

                    <div
                      className="flex shrink-0 border"
                      role="group"
                      aria-label="Mode tampilan"
                      style={{ borderColor: 'var(--line-strong)' }}
                    >
                      <button
                        type="button"
                        onClick={() => setViewMode('grid')}
                        aria-label="Tampilan grid kartu"
                        aria-pressed={viewMode === 'grid'}
                        className="inline-flex h-9 w-10 items-center justify-center transition-colors"
                        style={{
                          backgroundColor: viewMode === 'grid' ? 'var(--ink)' : 'transparent',
                          color: viewMode === 'grid' ? 'var(--bg)' : 'var(--ink)',
                        }}
                      >
                        <LayoutGrid className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('table')}
                        aria-label="Tampilan tabel editorial"
                        aria-pressed={viewMode === 'table'}
                        className="inline-flex h-9 w-10 items-center justify-center transition-colors"
                        style={{
                          backgroundColor: viewMode === 'table' ? 'var(--ink)' : 'transparent',
                          color: viewMode === 'table' ? 'var(--bg)' : 'var(--ink)',
                        }}
                      >
                        <List className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Error State */}
              {error ? (
                <div
                  className="border p-10 text-center"
                  style={{ borderColor: 'var(--urgent)', backgroundColor: 'var(--surface)' }}
                >
                  <p className="font-mono-meta text-xs uppercase tracking-[0.1em]" style={{ color: 'var(--urgent)' }}>
                    Gagal memuat data
                  </p>
                  <p className="mt-2 text-sm" style={{ color: 'var(--ink-muted)' }}>
                    {error}
                  </p>
                  <button
                    type="button"
                    onClick={refetch}
                    className="mt-5 inline-flex min-h-[44px] items-center gap-2 border px-5 text-sm font-medium"
                    style={{ borderColor: 'var(--line-strong)' }}
                  >
                    <RefreshCw className="h-4 w-4" />
                    Coba lagi
                  </button>
                </div>
              ) : loading ? (
                <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <PostCardSkeleton key={i} />
                  ))}
                </div>
              ) : posts.length === 0 ? (
                <div
                  className="flex flex-col items-center border px-6 py-16 text-center"
                  style={{ borderColor: 'var(--line)', backgroundColor: 'var(--surface)' }}
                >
                  <svg viewBox="0 0 80 80" className="h-16 w-16" fill="none" aria-hidden="true">
                    <circle cx="40" cy="44" r="24" stroke="var(--line-strong)" strokeWidth="2" strokeDasharray="4 4" />
                    <path d="M22 30L26 16L36 26M58 30L54 16L44 26" stroke="var(--ink)" strokeWidth="2" strokeLinejoin="round" />
                    <circle cx="32" cy="42" r="2.5" fill="var(--signal)" />
                    <circle cx="48" cy="42" r="2.5" fill="var(--signal)" />
                    <path d="M35 52C38 50 42 50 45 52" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                  <h3 className="mt-4 font-display text-2xl font-semibold tracking-[-0.02em]">
                    {hasActiveFilters
                      ? 'Belum ada teman berbulu di filter ini.'
                      : 'Papan masih sepi — belum ada laporan.'}
                  </h3>
                  <p className="mt-2 max-w-md text-sm" style={{ color: 'var(--ink-muted)' }}>
                    {hasActiveFilters
                      ? 'Coba ubah kota atau longgarkan pilihan status untuk melihat postingan lain.'
                      : `Jadilah yang pertama membagikan info adopsi, foster, atau penyelamatan di ${APP_CONFIG.brandName}.`}
                  </p>
                  <div className="mt-6 flex flex-wrap justify-center gap-3">
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="inline-flex min-h-[44px] items-center border px-5 text-sm font-medium"
                        style={{ borderColor: 'var(--line-strong)' }}
                      >
                        Reset filter
                      </button>
                    )}
                    <Link
                      to="/posting"
                      className="inline-flex min-h-[44px] items-center gap-2 px-5 text-sm font-semibold"
                      style={{ backgroundColor: 'var(--signal)', color: 'var(--signal-ink)' }}
                    >
                      <Plus className="h-4 w-4" />
                      Buat postingan
                    </Link>
                  </div>
                </div>
              ) : (
                <>
                  {viewMode === 'grid' ? (
                    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
                      {posts.map((post) => (
                        <PostCard key={post.id} post={post} onOpen={openDetailModal} />
                      ))}
                    </div>
                  ) : (
                    <PostTable posts={posts} onOpen={openDetailModal} />
                  )}

                  {hasMore && (
                    <div className="mt-10 flex justify-center">
                      <button
                        type="button"
                        onClick={loadMore}
                        disabled={loadingMore}
                        className="inline-flex min-h-[48px] items-center gap-2 border px-8 text-sm font-semibold transition-colors hover:opacity-80 disabled:opacity-50"
                        style={{ borderColor: 'var(--line-strong)' }}
                      >
                        {loadingMore ? 'Memuat...' : 'Muat lebih banyak'}
                      </button>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </section>

      {/* Lazy-Loaded Playground Section */}
      <Suspense
        fallback={
          <section
            id="playground"
            className="border-t py-20 text-center font-mono-meta text-xs uppercase tracking-[0.12em]"
            style={{ borderColor: 'var(--line)', color: 'var(--ink-subtle)' }}
          >
            Memuat Pojok Main...
          </section>
        }
      >
        <PlaygroundSection
          posts={posts}
          accent={accent}
          palettes={palettes}
          onSelectAccent={onSelectAccent}
        />
      </Suspense>

      {/* Shared-element Detail Modal */}
      {selectedPost && (
        <PostDetailView
          post={selectedPost}
          isModal
          onClose={closeDetailModal}
          onStatusUpdated={(postId, status) => {
            updatePostLocally(postId, { status });
            setSelectedPost((prev) => (prev && prev.id === postId ? { ...prev, status } : prev));
            refetchStats();
          }}
          onDeleted={(postId) => {
            removePostLocally(postId);
            closeDetailModal();
            refetchStats();
          }}
        />
      )}
    </main>
  );
}
