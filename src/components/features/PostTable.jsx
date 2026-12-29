import { motion, useMotionValue, useSpring } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { useState } from 'react';
import { ANIMAL_META } from '../../config.js';
import { formatRelativeTime } from '../../lib/time.js';
import { useIsMobile } from '../../hooks/useIsMobile.js';
import { StatusBadge } from '../ui/StatusBadge.jsx';

export function PostTable({ posts = [], onOpen }) {
  const isMobile = useIsMobile();
  const [hovered, setHovered] = useState(null);
  const [expandedId, setExpandedId] = useState(null);

  const cursorX = useMotionValue(-300);
  const cursorY = useMotionValue(-300);
  const springX = useSpring(cursorX, { stiffness: 320, damping: 28, mass: 0.3 });
  const springY = useSpring(cursorY, { stiffness: 320, damping: 28, mass: 0.3 });

  const handleMove = (event) => {
    if (isMobile) return;
    cursorX.set(event.clientX + 22);
    cursorY.set(event.clientY - 78);
  };

  return (
    <div className="relative" onPointerMove={handleMove}>
      <div className="overflow-x-auto border" style={{ borderColor: 'var(--line)' }}>
        <table className="w-full min-w-[600px] border-collapse text-left">
          <thead>
            <tr
              className="border-b font-mono-meta text-[11px] uppercase tracking-[0.12em]"
              style={{
                borderColor: 'var(--line-strong)',
                color: 'var(--ink-subtle)',
                backgroundColor: 'var(--surface)',
              }}
            >
              <th className="w-14 px-4 py-3 font-medium">No.</th>
              <th className="px-4 py-3 font-medium">Jenis</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Kota &amp; Patokan</th>
              <th className="px-4 py-3 text-right font-medium">Waktu</th>
              <th className="w-12 px-4 py-3" aria-label="Aksi" />
            </tr>
          </thead>
          <tbody>
            {posts.map((post, idx) => {
              const animalLabel = ANIMAL_META[post.animal_type]?.label || post.animal_type;
              const isExpanded = expandedId === post.id;
              const thumb = post.image_urls?.[0] || '';

              return (
                <tr
                  key={post.id}
                  data-cursor="lihat"
                  onMouseEnter={() => !isMobile && setHovered(post)}
                  onMouseLeave={() => !isMobile && setHovered(null)}
                  onClick={() => {
                    if (isMobile && !isExpanded) {
                      setExpandedId(post.id);
                    } else {
                      onOpen(post);
                    }
                  }}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onOpen(post);
                    }
                  }}
                  className="group cursor-pointer border-b transition-colors last:border-b-0 focus-visible:outline-2"
                  style={{
                    borderColor: 'var(--line)',
                    backgroundColor: isExpanded ? 'var(--surface)' : 'transparent',
                  }}
                >
                  <td className="px-4 py-4 font-mono-meta text-xs tabular-nums" style={{ color: 'var(--ink-subtle)' }}>
                    {String(idx + 1).padStart(2, '0')}
                  </td>
                  <td className="px-4 py-4 text-sm font-medium">{animalLabel}</td>
                  <td className="px-4 py-4">
                    <StatusBadge status={post.status} compact />
                  </td>
                  <td className="px-4 py-4">
                    <div className="font-display text-sm font-semibold">{post.city}</div>
                    <div className="max-w-xs truncate text-xs" style={{ color: 'var(--ink-muted)' }}>
                      {post.location_detail}
                    </div>
                    {isMobile && isExpanded && thumb && (
                      <div className="mt-3 flex items-center gap-3">
                        <img
                          src={thumb}
                          alt={`${animalLabel} di ${post.city}`}
                          width={72}
                          height={72}
                          referrerPolicy="no-referrer"
                          className="h-18 w-18 border object-cover"
                          style={{ borderColor: 'var(--line-strong)' }}
                        />
                        <span className="font-mono-meta text-xs underline underline-offset-4" style={{ color: 'var(--signal)' }}>
                          Ketuk lagi untuk buka detail
                        </span>
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-4 text-right font-mono-meta text-xs whitespace-nowrap" style={{ color: 'var(--ink-muted)' }}>
                    {formatRelativeTime(post.created_at)}
                  </td>
                  <td className="px-4 py-4 text-right">
                    <ArrowUpRight
                      className="inline-block h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      style={{ color: 'var(--ink-muted)' }}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Desktop floating image preview following cursor */}
      {!isMobile && hovered && hovered.image_urls?.[0] && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none fixed left-0 top-0 z-50 h-44 w-44 overflow-hidden border shadow-2xl"
          style={{
            x: springX,
            y: springY,
            borderColor: 'var(--line-strong)',
            backgroundColor: 'var(--bg)',
          }}
        >
          <img
            src={hovered.image_urls[0]}
            alt=""
            width={176}
            height={176}
            referrerPolicy="no-referrer"
            className={`h-full w-full object-cover ${hovered.status === 'adopted' ? 'opacity-65 grayscale' : ''}`}
          />
        </motion.div>
      )}
    </div>
  );
}
