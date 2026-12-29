import { motion, useReducedMotion } from 'motion/react';
import { ANIMAL_META } from '../../config.js';
import { formatRelativeTime } from '../../lib/time.js';
import { StatusBadge } from '../ui/StatusBadge.jsx';

export function PostCard({ post, onOpen }) {
  const prefersReduced = useReducedMotion();
  const isAdopted = post.status === 'adopted';
  const coverUrl = Array.isArray(post.image_urls) ? post.image_urls[0] : '';
  const animalLabel = ANIMAL_META[post.animal_type]?.label || post.animal_type;

  return (
    <motion.article
      layoutId={!prefersReduced ? `post-card-${post.id}` : undefined}
      initial={prefersReduced ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
      className="group flex min-w-0 flex-col overflow-hidden border transition-colors"
      style={{
        borderColor: 'var(--line)',
        backgroundColor: 'var(--surface-elevated)',
      }}
    >
      <button
        type="button"
        data-cursor="lihat"
        onClick={() => onOpen(post)}
        className="flex h-full w-full min-w-0 flex-col text-left focus-visible:outline-2"
        aria-label={`Lihat detail ${animalLabel} di ${post.city}`}
      >
        <div
          className="relative aspect-square w-full overflow-hidden border-b"
          style={{
            borderColor: 'var(--line)',
            backgroundColor: 'var(--surface)',
          }}
        >
          {coverUrl ? (
            <img
              src={coverUrl}
              alt={`${animalLabel} di ${post.city}`}
              width={480}
              height={480}
              loading="lazy"
              referrerPolicy="no-referrer"
              className={`h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] ${
                isAdopted ? 'opacity-60 grayscale' : ''
              }`}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center font-mono-meta text-xs" style={{ color: 'var(--ink-subtle)' }}>
              Tanpa foto
            </div>
          )}

          {isAdopted && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-2">
              <span
                className="-rotate-12 border-2 px-2.5 py-1 text-center font-mono-meta text-[10px] font-medium uppercase tracking-[0.14em] sm:px-3 sm:text-xs sm:tracking-[0.16em]"
                style={{
                  borderColor: 'var(--signal)',
                  color: 'var(--signal)',
                  backgroundColor: 'var(--bg)',
                }}
              >
                Sudah Pulang
              </span>
            </div>
          )}
        </div>

        <div className="flex w-full min-w-0 flex-1 flex-col justify-between gap-2.5 p-3 sm:gap-3 sm:p-3.5 md:p-4">
          <div className="flex w-full min-w-0 flex-col items-start gap-1.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <StatusBadge status={post.status} compact className="max-w-full" />
            <span
              className="max-w-full min-w-0 truncate font-mono-meta text-[10px] sm:text-[11px]"
              style={{ color: 'var(--ink-subtle)' }}
            >
              {formatRelativeTime(post.created_at)}
            </span>
          </div>

          <div className="w-full min-w-0">
            <p className="truncate font-display text-base font-semibold leading-snug tracking-[-0.02em] md:text-lg">
              {post.city}
            </p>
            <p className="mt-0.5 line-clamp-1 font-mono-meta text-[11px]" style={{ color: 'var(--ink-muted)' }}>
              {animalLabel} · {post.location_detail}
            </p>
          </div>
        </div>
      </button>
    </motion.article>
  );
}

export function PostCardSkeleton() {
  return (
    <div className="border" style={{ borderColor: 'var(--line)', backgroundColor: 'var(--surface-elevated)' }}>
      <div className="skeleton-surface aspect-square w-full border-b" style={{ borderColor: 'var(--line)' }} />
      <div className="space-y-3 p-4">
        <div className="flex justify-between">
          <div className="skeleton-surface h-4 w-16" />
          <div className="skeleton-surface h-4 w-14" />
        </div>
        <div className="space-y-1.5">
          <div className="skeleton-surface h-5 w-2/3" />
          <div className="skeleton-surface h-3.5 w-full" />
        </div>
      </div>
    </div>
  );
}
