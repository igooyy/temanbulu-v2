import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Flag,
  MapPin,
  MessageCircle,
  Share2,
  Trash2,
  CheckCircle2,
  X,
  Lock,
  ChevronDown,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ANIMAL_META, STATUS_META } from '../config.js';
import {
  getReportedPostIds,
  markPostReportedLocally,
  triggerHaptic,
} from '../lib/clientState.js';
import { isSupabaseConfigured, PUBLIC_COLUMNS, supabase } from '../lib/supabase.js';
import { formatAbsoluteDate, formatRelativeTime } from '../lib/time.js';
import { sanitizeExternalUrl } from '../lib/validators.js';
import { buildWhatsappUrl, formatWhatsappPreview } from '../lib/whatsapp.js';
import { CropMarks } from '../components/ui/CropMarks.jsx';
import { triggerPawRain } from '../components/ui/PawConfetti.jsx';
import { PinInput } from '../components/ui/PinInput.jsx';
import { StatusBadge } from '../components/ui/StatusBadge.jsx';
import { ConfigNotice } from '../components/features/ConfigNotice.jsx';

export function PostDetailView({
  post,
  isModal = false,
  onClose,
  onStatusUpdated,
  onDeleted,
}) {
  const prefersReduced = useReducedMotion();
  const scrollRef = useRef(null);
  const closeBtnRef = useRef(null);
  const dialogRef = useRef(null);

  const [activeSlide, setActiveSlide] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const [manageOpen, setManageOpen] = useState(false);
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [busyAction, setBusyAction] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [hasReported, setHasReported] = useState(() =>
    post?.id ? getReportedPostIds().includes(post.id) : false
  );
  const [confirmReport, setConfirmReport] = useState(false);
  const [reporting, setReporting] = useState(false);

  const images = Array.isArray(post?.image_urls) ? post.image_urls : [];
  const animalLabel = ANIMAL_META[post?.animal_type]?.label || 'Hewan';
  const statusMeta = STATUS_META[post?.status] || STATUS_META.adopt;
  const isAdopted = post?.status === 'adopted';
  const safeGmaps = sanitizeExternalUrl(post?.gmaps_url);
  const waUrl = buildWhatsappUrl(post?.whatsapp, post);

  useEffect(() => {
    setHasReported(post?.id ? getReportedPostIds().includes(post.id) : false);
    setActiveSlide(0);
    setManageOpen(false);
    setPin('');
    setPinError('');
    setConfirmDelete(false);
    setConfirmReport(false);
  }, [post?.id]);

  // Esc close + simple focus trap in modal mode
  useEffect(() => {
    if (!isModal) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();

    const handleKey = (event) => {
      if (event.key === 'Escape') {
        if (lightboxOpen) {
          setLightboxOpen(false);
        } else if (onClose) {
          onClose();
        }
      }
      if (event.key === 'Tab' && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll(
          'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isModal, lightboxOpen, onClose]);

  const handleScrollSnap = () => {
    const el = scrollRef.current;
    if (!el || !el.clientWidth) return;
    const index = Math.round(el.scrollLeft / el.clientWidth);
    setActiveSlide(Math.max(0, Math.min(images.length - 1, index)));
  };

  const scrollToSlide = (idx) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({
      left: idx * el.clientWidth,
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
    setActiveSlide(idx);
  };

  const handleShare = async () => {
    triggerHaptic(10);
    const shareUrl = `${window.location.origin}/hewan/${post.id}`;
    const shareData = {
      title: `${statusMeta.label}: ${animalLabel} di ${post.city}`,
      text: post.description || post.location_detail,
      url: shareUrl,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(shareUrl);
        toast.success('Tautan disalin!', {
          description: 'Siap ditempel ke WhatsApp atau media sosial.',
        });
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        try {
          await navigator.clipboard.writeText(shareUrl);
          toast.success('Tautan disalin!');
        } catch {
          toast.error('Tidak dapat menyalin tautan.');
        }
      }
    }
  };

  const handlePinRpc = async (rpcName) => {
    if (!/^[0-9]{4}$/.test(pin)) {
      setPinError('Masukkan 4 angka PIN terlebih dahulu.');
      return;
    }
    if (!supabase) return;

    setPinError('');
    setBusyAction(rpcName);
    triggerHaptic(14);

    try {
      const { data, error } = await supabase.rpc(rpcName, {
        p_id: post.id,
        p_pin: pin,
      });

      if (error) throw error;

      if (data === 'ok') {
        if (rpcName === 'mark_adopted') {
          triggerPawRain('adopted');
          toast.success('Yeay! Status diperbarui menjadi Sudah Pulang.', {
            description: 'Terima kasih telah membantu menemukan rumah baru.',
          });
          onStatusUpdated?.(post.id, 'adopted');
          setPin('');
          setManageOpen(false);
        } else {
          toast.success('Postingan berhasil dihapus.');
          onDeleted?.(post.id);
        }
      } else if (data === 'wrong_pin') {
        setPinError('PIN salah. Periksa kembali 4 angka yang dibuat saat posting.');
        toast.error('PIN tidak cocok.');
      } else if (data === 'locked') {
        setPinError('Terlalu banyak percobaan salah. Postingan terkunci selama 15 menit.');
        toast.error('Aksi terkunci sementara (15 menit).');
      } else if (data === 'not_found') {
        setPinError('Postingan tidak ditemukan atau sudah dihapus.');
        toast.error('Postingan tidak ditemukan.');
      } else {
        setPinError('Terjadi kendala saat memproses permintaan.');
      }
    } catch (err) {
      toast.error(err?.message || 'Gagal menghubungi server.');
    } finally {
      setBusyAction('');
      setConfirmDelete(false);
    }
  };

  const handleReport = async () => {
    if (!supabase || hasReported) return;
    setReporting(true);
    try {
      const { error } = await supabase.rpc('report_post', { p_id: post.id });
      if (error) throw error;
      markPostReportedLocally(post.id);
      setHasReported(true);
      setConfirmReport(false);
      toast.success('Laporan diterima.', {
        description: 'Postingan akan disembunyikan otomatis bila mendapat 3 laporan.',
      });
    } catch (err) {
      toast.error(err?.message || 'Gagal mengirim laporan.');
    } finally {
      setReporting(false);
    }
  };

  const content = (
    <motion.div
      ref={dialogRef}
      layoutId={isModal && !prefersReduced ? `post-card-${post.id}` : undefined}
      role={isModal ? 'dialog' : undefined}
      aria-modal={isModal ? 'true' : undefined}
      aria-label={`Detail ${animalLabel} di ${post.city}`}
      className={`crop-frame relative grid w-full border md:grid-cols-12 ${
        isModal ? 'max-h-[90vh] max-w-5xl overflow-y-auto' : 'mx-auto max-w-5xl'
      }`}
      style={{
        backgroundColor: 'var(--bg)',
        borderColor: 'var(--line-strong)',
      }}
    >
      <CropMarks />

      {/* Top Modal Close Bar */}
      {isModal && (
        <div
          className="sticky top-0 z-20 flex items-center justify-between border-b px-4 py-3 backdrop-blur-md md:col-span-12 md:px-6"
          style={{
            borderColor: 'var(--line)',
            backgroundColor: 'var(--header-bg)',
          }}
        >
          <span className="font-mono-meta text-[11px] uppercase tracking-[0.12em]" style={{ color: 'var(--ink-muted)' }}>
            Detail Laporan · {animalLabel}
          </span>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Tutup detail"
            className="inline-flex h-10 w-10 items-center justify-center border transition-opacity hover:opacity-75"
            style={{ borderColor: 'var(--line-strong)' }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Photo Gallery */}
      <div
        className="relative flex flex-col border-b md:col-span-6 md:border-b-0 md:border-r"
        style={{
          borderColor: 'var(--line)',
          backgroundColor: 'var(--surface)',
        }}
      >
        <div className="relative aspect-square w-full overflow-hidden">
          <div
            ref={scrollRef}
            onScroll={handleScrollSnap}
            className="no-scrollbar flex h-full w-full snap-x snap-mandatory overflow-x-auto"
          >
            {images.map((url, idx) => (
              <button
                key={`${url}-${idx}`}
                type="button"
                onClick={() => setLightboxOpen(true)}
                className="relative h-full w-full shrink-0 snap-center cursor-zoom-in"
                aria-label={`Perbesar foto ${idx + 1}`}
              >
                <img
                  src={url}
                  alt={`${animalLabel} di ${post.city} — foto ${idx + 1}`}
                  referrerPolicy="no-referrer"
                  className={`h-full w-full object-cover ${isAdopted ? 'opacity-65 grayscale' : ''}`}
                />
              </button>
            ))}
          </div>

          {images.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Foto sebelumnya"
                onClick={() => scrollToSlide(Math.max(0, activeSlide - 1))}
                disabled={activeSlide === 0}
                className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center border backdrop-blur-sm disabled:opacity-35"
                style={{ backgroundColor: 'var(--header-bg)', borderColor: 'var(--line-strong)' }}
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Foto berikutnya"
                onClick={() => scrollToSlide(Math.min(images.length - 1, activeSlide + 1))}
                disabled={activeSlide === images.length - 1}
                className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center border backdrop-blur-sm disabled:opacity-35"
                style={{ backgroundColor: 'var(--header-bg)', borderColor: 'var(--line-strong)' }}
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </>
          )}

          {isAdopted && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <span
                className="-rotate-12 border-2 px-4 py-1.5 font-mono-meta text-sm font-medium uppercase tracking-[0.18em]"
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

        {images.length > 1 && (
          <div className="flex items-center justify-center gap-2 border-t py-3" style={{ borderColor: 'var(--line)' }}>
            {images.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => scrollToSlide(idx)}
                aria-label={`Lihat foto ${idx + 1}`}
                aria-current={activeSlide === idx ? 'true' : undefined}
                className="h-2.5 transition-all"
                style={{
                  width: activeSlide === idx ? 26 : 10,
                  backgroundColor: activeSlide === idx ? 'var(--signal)' : 'var(--line-strong)',
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Info & Actions */}
      <div className="flex flex-col gap-6 p-5 md:col-span-6 md:p-8">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <StatusBadge status={post.status} />
            <span className="font-mono-meta text-xs" style={{ color: 'var(--ink-subtle)' }}>
              {formatRelativeTime(post.created_at)}
            </span>
          </div>

          <h1 className="mt-4 font-display text-3xl font-semibold tracking-[-0.03em] md:text-4xl">
            {animalLabel} di {post.city}
          </h1>

          <p className="mt-2 font-mono-meta text-[11px] uppercase tracking-[0.08em]" style={{ color: 'var(--ink-subtle)' }}>
            {animalLabel} · {post.city} · {formatAbsoluteDate(post.created_at)}
          </p>
        </div>

        {/* Location card */}
        <div
          className="border p-4"
          style={{ borderColor: 'var(--line)', backgroundColor: 'var(--surface)' }}
        >
          <div className="flex items-start gap-2.5">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--signal)' }} />
            <div>
              <p className="font-mono-meta text-[11px] uppercase tracking-[0.1em]" style={{ color: 'var(--ink-subtle)' }}>
                Patokan Lokasi
              </p>
              <p className="mt-1 text-sm font-medium leading-relaxed">{post.location_detail}</p>
            </div>
          </div>
        </div>

        {/* Description */}
        {post.description && (
          <div>
            <p className="font-mono-meta text-[11px] uppercase tracking-[0.1em]" style={{ color: 'var(--ink-subtle)' }}>
              Catatan Kondisi
            </p>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed md:text-base" style={{ color: 'var(--ink-muted)' }}>
              {post.description}
            </p>
          </div>
        )}

        {/* Primary Actions */}
        <div className="flex flex-col gap-2.5 pt-1">
          {isAdopted ? (
            <div
              className="flex items-center gap-3 border p-4 text-sm font-medium"
              style={{ borderColor: 'var(--line-strong)', backgroundColor: 'var(--surface)' }}
            >
              <CheckCircle2 className="h-5 w-5 shrink-0" style={{ color: 'var(--signal)' }} />
              <span>Hewan ini sudah menemukan rumah. Terima kasih telah peduli!</span>
            </div>
          ) : (
            waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => triggerHaptic(12)}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 px-5 text-sm font-semibold transition-transform active:scale-[0.98]"
                style={{
                  backgroundColor: 'var(--signal)',
                  color: 'var(--signal-ink)',
                }}
              >
                <MessageCircle className="h-4 w-4" />
                Hubungi via WhatsApp ({formatWhatsappPreview(post.whatsapp)})
              </a>
            )
          )}

          <div className="grid gap-2.5 sm:grid-cols-2">
            {safeGmaps && (
              <a
                href={safeGmaps}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 border px-4 text-sm font-medium transition-colors hover:opacity-80"
                style={{ borderColor: 'var(--line-strong)' }}
              >
                <ExternalLink className="h-4 w-4" />
                Buka di Google Maps
              </a>
            )}
            <button
              type="button"
              onClick={handleShare}
              className={`inline-flex min-h-[44px] items-center justify-center gap-2 border px-4 text-sm font-medium transition-colors hover:opacity-80 ${
                safeGmaps ? '' : 'sm:col-span-2'
              }`}
              style={{ borderColor: 'var(--line-strong)' }}
            >
              <Share2 className="h-4 w-4" />
              Bagikan tautan
            </button>
          </div>
        </div>

        {/* Manage post accordion */}
        <div className="border-t pt-5" style={{ borderColor: 'var(--line)' }}>
          <button
            type="button"
            onClick={() => setManageOpen((prev) => !prev)}
            aria-expanded={manageOpen}
            className="flex min-h-[44px] w-full items-center justify-between text-left text-sm font-medium"
          >
            <span className="inline-flex items-center gap-2">
              <Lock className="h-3.5 w-3.5" style={{ color: 'var(--ink-subtle)' }} />
              Kelola postingan (khusus pengirim)
            </span>
            <ChevronDown
              className={`h-4 w-4 transition-transform ${manageOpen ? 'rotate-180' : ''}`}
              style={{ color: 'var(--ink-muted)' }}
            />
          </button>

          <AnimatePresence initial={false}>
            {manageOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="overflow-hidden"
              >
                <div
                  className="mt-3 space-y-4 border p-4"
                  style={{ borderColor: 'var(--line)', backgroundColor: 'var(--surface)' }}
                >
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                    Masukkan PIN 4 digit yang dibuat saat mengirim postingan ini. Terkunci 15 menit setelah 5 kali salah.
                  </p>

                  <PinInput
                    value={pin}
                    onChange={(next) => {
                      setPin(next);
                      if (pinError) setPinError('');
                    }}
                    idPrefix={`manage-pin-${post.id}`}
                    label="PIN pengelolaan"
                    disabled={Boolean(busyAction)}
                    error={pinError}
                  />

                  <div className="flex flex-wrap items-center gap-2.5">
                    {!isAdopted && (
                      <button
                        type="button"
                        disabled={Boolean(busyAction)}
                        onClick={() => handlePinRpc('mark_adopted')}
                        className="inline-flex min-h-[44px] items-center gap-2 px-4 text-xs font-semibold disabled:opacity-60"
                        style={{
                          backgroundColor: 'var(--signal)',
                          color: 'var(--signal-ink)',
                        }}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        {busyAction === 'mark_adopted' ? 'Memproses...' : 'Tandai Sudah Teradopsi'}
                      </button>
                    )}

                    {!confirmDelete ? (
                      <button
                        type="button"
                        disabled={Boolean(busyAction)}
                        onClick={() => setConfirmDelete(true)}
                        className="inline-flex min-h-[44px] items-center gap-2 border px-4 text-xs font-medium disabled:opacity-60"
                        style={{ borderColor: 'var(--urgent)', color: 'var(--urgent)' }}
                      >
                        <Trash2 className="h-4 w-4" />
                        Hapus postingan
                      </button>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-medium" style={{ color: 'var(--urgent)' }}>
                          Yakin hapus permanen?
                        </span>
                        <button
                          type="button"
                          disabled={Boolean(busyAction)}
                          onClick={() => handlePinRpc('delete_post')}
                          className="min-h-[40px] px-3 text-xs font-semibold text-white"
                          style={{ backgroundColor: 'var(--urgent)' }}
                        >
                          {busyAction === 'delete_post' ? 'Menghapus...' : 'Ya, hapus'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(false)}
                          className="min-h-[40px] border px-3 text-xs"
                          style={{ borderColor: 'var(--line-strong)' }}
                        >
                          Batal
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Report abuse */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          {hasReported ? (
            <span className="font-mono-meta text-[11px]" style={{ color: 'var(--ink-subtle)' }}>
              Kamu sudah melaporkan postingan ini.
            </span>
          ) : !confirmReport ? (
            <button
              type="button"
              onClick={() => setConfirmReport(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 font-mono-meta text-[11px] underline-offset-4 hover:underline"
              style={{ color: 'var(--ink-subtle)' }}
            >
              <Flag className="h-3 w-3" />
              Laporkan postingan
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span style={{ color: 'var(--ink-muted)' }}>Laporkan sebagai spam/penipuan?</span>
              <button
                type="button"
                disabled={reporting}
                onClick={handleReport}
                className="min-h-[36px] px-3 font-semibold text-white"
                style={{ backgroundColor: 'var(--urgent)' }}
              >
                {reporting ? 'Mengirim...' : 'Kirim laporan'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmReport(false)}
                className="min-h-[36px] border px-3"
                style={{ borderColor: 'var(--line-strong)' }}
              >
                Batal
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Lightbox Zoom */}
      <AnimatePresence>
        {lightboxOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxOpen(false)}
            className="fixed inset-0 z-[110] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
            role="dialog"
            aria-label="Foto diperbesar"
          >
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Tutup foto"
              className="absolute right-4 top-4 inline-flex h-11 w-11 items-center justify-center border border-white/30 text-white"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={images[activeSlide]}
              alt={`${animalLabel} di ${post.city}`}
              referrerPolicy="no-referrer"
              className="max-h-[90vh] max-w-full object-contain"
              onClick={(e) => e.stopPropagation()}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );

  if (isModal) {
    return (
      <div
        className="fixed inset-0 z-[75] flex items-center justify-center p-3 backdrop-blur-md md:p-6"
        style={{ backgroundColor: 'rgba(10, 12, 15, 0.72)' }}
        onClick={(e) => {
          if (e.target === e.currentTarget && onClose) onClose();
        }}
      >
        {content}
      </div>
    );
  }

  return content;
}

export default function Detail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !id) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    supabase
      .from('posts')
      .select(PUBLIC_COLUMNS)
      .eq('id', id)
      .maybeSingle()
      .then(({ data, error: queryError }) => {
        if (cancelled) return;
        if (queryError) {
          setError(queryError.message);
        } else if (!data) {
          setError('Postingan tidak ditemukan atau telah disembunyikan.');
        } else {
          setPost(data);
        }
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-8 md:px-8 md:py-12">
      <div className="mb-6">
        <Link
          to="/"
          className="inline-flex min-h-[44px] items-center gap-2 font-mono-meta text-xs uppercase tracking-[0.1em] hover:underline underline-offset-4"
          style={{ color: 'var(--ink-muted)' }}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke papan
        </Link>
      </div>

      {!isSupabaseConfigured ? (
        <ConfigNotice />
      ) : loading ? (
        <div className="mx-auto max-w-5xl border p-8" style={{ borderColor: 'var(--line)' }}>
          <div className="skeleton-surface h-[420px] w-full" />
        </div>
      ) : error || !post ? (
        <div
          className="mx-auto max-w-2xl border p-10 text-center"
          style={{ borderColor: 'var(--line-strong)', backgroundColor: 'var(--surface)' }}
        >
          <p className="font-mono-meta text-xs uppercase tracking-[0.12em]" style={{ color: 'var(--signal)' }}>
            Tidak tersedia
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-[-0.03em]">
            {error || 'Postingan tidak ditemukan.'}
          </h1>
          <Link
            to="/"
            className="mt-6 inline-flex min-h-[44px] items-center px-6 text-sm font-semibold"
            style={{ backgroundColor: 'var(--signal)', color: 'var(--signal-ink)' }}
          >
            Lihat postingan lain
          </Link>
        </div>
      ) : (
        <PostDetailView
          post={post}
          onStatusUpdated={(postId, status) =>
            setPost((prev) => (prev && prev.id === postId ? { ...prev, status } : prev))
          }
          onDeleted={() => navigate('/', { replace: true })}
        />
      )}
    </main>
  );
}
