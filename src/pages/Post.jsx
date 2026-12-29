import {
  Check,
  Copy,
  ImagePlus,
  Loader2,
  Trash2,
  ArrowLeft,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { APP_CONFIG } from '../config.js';
import { INDONESIA_CITIES } from '../lib/cities.js';
import {
  getPostCooldownRemainingMs,
  recordPostTimestamp,
  triggerHaptic,
} from '../lib/clientState.js';
import { compressPetImage, formatFileSize } from '../lib/image.js';
import { getPublicImageUrl, isSupabaseConfigured, supabase } from '../lib/supabase.js';
import { toTitleCase, validatePostForm } from '../lib/validators.js';
import { formatWhatsappPreview } from '../lib/whatsapp.js';
import { ConfigNotice } from '../components/features/ConfigNotice.jsx';
import { CropMarks } from '../components/ui/CropMarks.jsx';
import { triggerPawRain } from '../components/ui/PawConfetti.jsx';
import { PinInput } from '../components/ui/PinInput.jsx';

const STATUS_CHOICES = [
  { id: 'adopt', value: 'adopt', label: 'Open Adopt', desc: 'Siap pindah ke rumah baru.' },
  { id: 'foster', value: 'foster', label: 'Butuh Foster', desc: 'Butuh rumah sementara.' },
  { id: 'darurat', value: 'darurat', label: 'Darurat', desc: 'Sakit, terluka, atau terancam.' },
  {
    id: 'ditemukan',
    value: 'darurat',
    label: 'Ditemukan di Jalan',
    desc: 'Disimpan sebagai status Darurat.',
  },
];

export default function Post() {
  const fileInputRef = useRef(null);
  const [images, setImages] = useState([]); // { id, file, previewUrl, statusText, progress, error, uploadedUrl, sizeLabel }
  const [dragOver, setDragOver] = useState(false);

  const [animalType, setAnimalType] = useState('kucing');
  const [statusChoice, setStatusChoice] = useState('adopt');
  const [city, setCity] = useState('');
  const [locationDetail, setLocationDetail] = useState('');
  const [gmapsUrl, setGmapsUrl] = useState('');
  const [description, setDescription] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [pin, setPin] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [honeypot, setHoneypot] = useState('');

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitStep, setSubmitStep] = useState('');
  const [cooldownSec, setCooldownSec] = useState(() =>
    Math.ceil(getPostCooldownRemainingMs() / 1000)
  );
  const [createdPostId, setCreatedPostId] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (cooldownSec <= 0) return undefined;
    const timer = window.setInterval(() => {
      setCooldownSec(Math.ceil(getPostCooldownRemainingMs() / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSec]);

  const previewUrlsRef = useRef([]);

  useEffect(() => {
    previewUrlsRef.current = images.map((img) => img.previewUrl).filter(Boolean);
  }, [images]);

  useEffect(() => {
    return () => {
      previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const mappedStatus = useMemo(() => {
    const found = STATUS_CHOICES.find((c) => c.id === statusChoice);
    return found ? found.value : 'adopt';
  }, [statusChoice]);

  const completedSteps = useMemo(() => {
    let count = 0;
    if (images.length >= 1) count += 1;
    if (animalType && mappedStatus) count += 1;
    if (city.trim().length >= 2 && locationDetail.trim().length >= 3) count += 1;
    if (formatWhatsappPreview(whatsapp).length >= 10) count += 1;
    if (pin.length === 4 && pin === pinConfirm && agreed) count += 1;
    return count;
  }, [agreed, animalType, city, images.length, locationDetail, mappedStatus, pin, pinConfirm, whatsapp]);

  const addFiles = (fileList) => {
    const incoming = Array.from(fileList || []);
    if (!incoming.length) return;

    const remainingSlots = APP_CONFIG.maxImages - images.length;
    if (remainingSlots <= 0) {
      toast.error(`Maksimal ${APP_CONFIG.maxImages} foto per postingan.`);
      return;
    }

    const accepted = incoming.slice(0, remainingSlots);
    const additions = [];

    accepted.forEach((file) => {
      if (/\.(heic|heif)$/i.test(file.name) || /image\/(heic|heif)/i.test(file.type)) {
        toast.error('Format HEIC belum didukung.', {
          description: 'Ubah atau simpan foto sebagai JPG, PNG, atau WebP dulu ya.',
        });
        return;
      }
      if (!file.type || !file.type.startsWith('image/')) {
        toast.error(`"${file.name}" bukan file gambar yang didukung.`);
        return;
      }
      additions.push({
        id: crypto.randomUUID(),
        file,
        previewUrl: URL.createObjectURL(file),
        statusText: 'Siap dikompres',
        sizeLabel: formatFileSize(file.size),
        error: '',
      });
    });

    if (additions.length) {
      setImages((prev) => [...prev, ...additions]);
      setErrors((prev) => ({ ...prev, images: '' }));
    }
  };

  const removeImage = (id) => {
    setImages((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  };

  const updateImageState = (id, patch) => {
    setImages((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    // Silent honeypot trip
    if (honeypot.trim() !== '') {
      toast.error('Permintaan tidak dapat diproses.');
      return;
    }

    const remainingMs = getPostCooldownRemainingMs();
    if (remainingMs > 0) {
      const sec = Math.ceil(remainingMs / 1000);
      setCooldownSec(sec);
      toast.error(`Tunggu ${sec} detik sebelum mengirim postingan lagi.`);
      return;
    }

    const validation = validatePostForm({
      images,
      animalType,
      status: mappedStatus,
      city,
      locationDetail,
      gmapsUrl,
      description,
      whatsapp,
      pin,
      pinConfirm,
      agreed,
    });

    if (!validation.isValid) {
      setErrors(validation.errors);
      toast.error('Periksa kembali bagian yang bertanda merah.');
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      toast.error('Supabase belum dikonfigurasi.');
      return;
    }

    setErrors({});
    setSubmitting(true);
    triggerHaptic(14);

    const uploadedUrls = [];

    try {
      for (let i = 0; i < images.length; i += 1) {
        const item = images[i];
        setSubmitStep(`Memproses foto ${i + 1} dari ${images.length}...`);
        updateImageState(item.id, { statusText: 'Mengompres...', error: '' });

        const compressed = await compressPetImage(item.file);

        updateImageState(item.id, {
          statusText: `Mengunggah (${formatFileSize(compressed.sizeBytes)})...`,
          sizeLabel: formatFileSize(compressed.sizeBytes),
        });

        const { error: uploadError } = await supabase.storage
          .from(APP_CONFIG.imageBucket)
          .upload(compressed.fileName, compressed.file, {
            contentType: compressed.mimeType,
            cacheControl: '31536000',
            upsert: false,
          });

        if (uploadError) {
          updateImageState(item.id, { statusText: 'Gagal', error: uploadError.message });
          throw new Error(`Gagal mengunggah foto ${i + 1}: ${uploadError.message}`);
        }

        const publicUrl = getPublicImageUrl(compressed.fileName);
        if (!publicUrl) {
          throw new Error(`Gagal memperoleh URL publik foto ${i + 1}.`);
        }

        updateImageState(item.id, { statusText: 'Terunggah' });
        uploadedUrls.push(publicUrl);
      }

      setSubmitStep('Menyimpan postingan...');

      const { normalized } = validation;
      const { data: newId, error: rpcError } = await supabase.rpc('create_post', {
        p_animal_type: normalized.animalType,
        p_status: normalized.status,
        p_city: normalized.city,
        p_location_detail: normalized.locationDetail,
        p_gmaps_url: normalized.gmapsUrl,
        p_whatsapp: normalized.whatsapp,
        p_description: normalized.description,
        p_image_urls: uploadedUrls,
        p_pin: normalized.pin,
      });

      if (rpcError) throw rpcError;

      recordPostTimestamp();
      setCooldownSec(Math.ceil(APP_CONFIG.postCooldownMs / 1000));
      setCreatedPostId(newId);
      triggerPawRain('posted');
      toast.success('Postinganmu tayang!');
    } catch (err) {
      toast.error(err?.message || 'Gagal mengirim postingan.');
    } finally {
      setSubmitting(false);
      setSubmitStep('');
    }
  };

  const handleCopySuccessLink = async () => {
    if (!createdPostId) return;
    const url = `${window.location.origin}/hewan/${createdPostId}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      toast.success('Tautan postingan disalin!');
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      toast.error('Tidak dapat menyalin tautan.');
    }
  };

  if (createdPostId) {
    const shareUrl = `${window.location.origin}/hewan/${createdPostId}`;
    return (
      <main className="mx-auto max-w-2xl px-4 py-12 md:px-8 md:py-20">
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
          className="crop-frame border p-6 md:p-10"
          style={{
            borderColor: 'var(--signal)',
            backgroundColor: 'var(--surface)',
          }}
        >
          <CropMarks />
          <p className="font-mono-meta text-xs uppercase tracking-[0.14em]" style={{ color: 'var(--signal)' }}>
            Berhasil diterbitkan
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-[-0.035em] md:text-5xl">
            Postinganmu{' '}
            <span className="font-serif-editorial italic font-normal" style={{ color: 'var(--signal)' }}>
              tayang!
            </span>
          </h1>
          <p className="mt-4 text-sm leading-relaxed md:text-base" style={{ color: 'var(--ink-muted)' }}>
            Terima kasih telah membantu menyebarkan informasi. Bagikan tautan di bawah agar semakin
            banyak orang yang melihat.
          </p>

          <div
            className="mt-6 border p-4"
            style={{ borderColor: 'var(--line-strong)', backgroundColor: 'var(--bg)' }}
          >
            <p className="font-mono-meta text-[11px] uppercase tracking-[0.1em]" style={{ color: 'var(--signal)' }}>
              Pengingat PIN Pengelolaan
            </p>
            <p className="mt-1 text-sm" style={{ color: 'var(--ink-muted)' }}>
              Simpan baik-baik PIN 4 digit yang baru saja kamu buat. PIN ini satu-satunya kunci untuk
              menandai hewan sudah teradopsi atau menghapus postingan, dan tidak dapat dipulihkan.
            </p>
          </div>

          <div
            className="mt-4 flex items-center justify-between gap-3 border px-3 py-2.5"
            style={{ borderColor: 'var(--line)', backgroundColor: 'var(--bg)' }}
          >
            <span className="truncate font-mono-meta text-xs">{shareUrl}</span>
            <button
              type="button"
              onClick={handleCopySuccessLink}
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 border px-3 font-mono-meta text-xs"
              style={{ borderColor: 'var(--line-strong)' }}
            >
              {copiedLink ? <Check className="h-3.5 w-3.5" style={{ color: 'var(--signal)' }} /> : <Copy className="h-3.5 w-3.5" />}
              {copiedLink ? 'Disalin' : 'Salin link'}
            </button>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to={`/hewan/${createdPostId}`}
              className="inline-flex min-h-[48px] items-center gap-2 px-6 text-sm font-semibold"
              style={{ backgroundColor: 'var(--signal)', color: 'var(--signal-ink)' }}
            >
              Lihat postingan
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/"
              className="inline-flex min-h-[48px] items-center border px-6 text-sm font-medium"
              style={{ borderColor: 'var(--line-strong)' }}
            >
              Kembali ke papan
            </Link>
          </div>
        </motion.section>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 md:px-8 md:py-12">
      <div className="mb-6 flex items-center justify-between gap-4">
        <Link
          to="/"
          className="inline-flex min-h-[44px] items-center gap-2 font-mono-meta text-xs uppercase tracking-[0.1em] hover:underline underline-offset-4"
          style={{ color: 'var(--ink-muted)' }}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali
        </Link>
        <span className="font-mono-meta text-xs" style={{ color: 'var(--ink-muted)' }}>
          Progres {completedSteps}/5
        </span>
      </div>

      {/* Progress strip */}
      <div className="mb-8 h-1 w-full overflow-hidden" style={{ backgroundColor: 'var(--line)' }}>
        <div
          className="h-full origin-left transition-transform duration-300"
          style={{
            backgroundColor: 'var(--signal)',
            transform: `scaleX(${completedSteps / 5})`,
          }}
        />
      </div>

      <header className="mb-8">
        <p className="font-mono-meta text-[11px] uppercase tracking-[0.14em]" style={{ color: 'var(--signal)' }}>
          Formulir tanpa login
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-[-0.035em] md:text-5xl">
          Buat laporan baru dalam hitungan detik.
        </h1>
      </header>

      {!isSupabaseConfigured ? (
        <ConfigNotice compact />
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-8">
          {/* Honeypot field */}
          <div className="sr-only" aria-hidden="true">
            <label htmlFor="website_url">Jangan isi kolom ini</label>
            <input
              id="website_url"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </div>

          {/* 01. Foto */}
          <section className="crop-frame border p-5 md:p-6" style={{ borderColor: 'var(--line)', backgroundColor: 'var(--surface)' }}>
            <CropMarks />
            <div className="mb-4 flex items-baseline justify-between gap-2">
              <h2 className="font-display text-lg font-semibold">
                <span className="font-mono-meta mr-2 text-sm" style={{ color: 'var(--signal)' }}>01.</span>
                Foto Hewan (wajib 1–3)
              </h2>
              <span className="font-mono-meta text-[11px]" style={{ color: 'var(--ink-subtle)' }}>
                Otomatis dikompres &le; 300 KB
              </span>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                addFiles(e.dataTransfer.files);
              }}
              className="flex flex-col items-center justify-center border border-dashed p-6 text-center transition-colors"
              style={{
                borderColor: errors.images ? 'var(--urgent)' : dragOver ? 'var(--signal)' : 'var(--line-strong)',
                backgroundColor: 'var(--bg)',
              }}
            >
              <ImagePlus className="h-6 w-6" style={{ color: 'var(--signal)' }} />
              <p className="mt-2 text-sm font-medium">
                Tarik foto ke sini atau ketuk untuk memilih dari kamera / galeri
              </p>
              <p className="mt-1 font-mono-meta text-[11px]" style={{ color: 'var(--ink-subtle)' }}>
                JPG, PNG, WebP · Foto pertama menjadi sampul utama
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                aria-label="Unggah foto hewan"
                className="sr-only"
                onChange={(e) => {
                  addFiles(e.target.files);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                disabled={submitting || images.length >= APP_CONFIG.maxImages}
                onClick={() => fileInputRef.current?.click()}
                className="mt-4 inline-flex min-h-[44px] items-center border px-5 text-xs font-semibold disabled:opacity-45"
                style={{ borderColor: 'var(--line-strong)' }}
              >
                Pilih foto ({images.length}/{APP_CONFIG.maxImages})
              </button>
            </div>

            {errors.images && (
              <p className="mt-2 text-xs" style={{ color: 'var(--urgent)' }}>{errors.images}</p>
            )}

            {images.length > 0 && (
              <div className="mt-4 grid grid-cols-3 gap-3">
                {images.map((img, idx) => (
                  <div
                    key={img.id}
                    className="relative overflow-hidden border"
                    style={{ borderColor: idx === 0 ? 'var(--signal)' : 'var(--line)', backgroundColor: 'var(--bg)' }}
                  >
                    <div className="relative aspect-square w-full">
                      <img
                        src={img.previewUrl}
                        alt={`Pratinjau foto ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => removeImage(img.id)}
                        aria-label={`Hapus foto ${idx + 1}`}
                        className="absolute right-1.5 top-1.5 inline-flex h-8 w-8 items-center justify-center bg-black/75 text-white disabled:opacity-40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                      {idx === 0 && (
                        <span
                          className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 font-mono-meta text-[10px] font-medium uppercase"
                          style={{ backgroundColor: 'var(--signal)', color: 'var(--signal-ink)' }}
                        >
                          Utama
                        </span>
                      )}
                    </div>
                    <div className="px-2 py-1.5 font-mono-meta text-[10px]" style={{ color: img.error ? 'var(--urgent)' : 'var(--ink-muted)' }}>
                      <div className="truncate">{img.statusText}</div>
                      <div>{img.sizeLabel}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 02. Jenis & Status */}
          <section className="crop-frame border p-5 md:p-6" style={{ borderColor: 'var(--line)', backgroundColor: 'var(--surface)' }}>
            <CropMarks />
            <h2 className="mb-4 font-display text-lg font-semibold">
              <span className="font-mono-meta mr-2 text-sm" style={{ color: 'var(--signal)' }}>02.</span>
              Jenis &amp; Status
            </h2>

            <div className="space-y-5">
              <div>
                <span className="mb-2 block text-xs font-medium" style={{ color: 'var(--ink-muted)' }}>
                  Jenis hewan
                </span>
                <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Jenis hewan">
                  {[
                    { value: 'kucing', label: 'Kucing' },
                    { value: 'anjing', label: 'Anjing' },
                  ].map((opt) => {
                    const active = animalType === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setAnimalType(opt.value)}
                        className="min-h-[48px] border text-sm font-semibold transition-colors"
                        style={{
                          backgroundColor: active ? 'var(--signal)' : 'var(--bg)',
                          color: active ? 'var(--signal-ink)' : 'var(--ink)',
                          borderColor: active ? 'var(--signal)' : 'var(--line-strong)',
                        }}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="mb-2 block text-xs font-medium" style={{ color: 'var(--ink-muted)' }}>
                  Status laporan
                </span>
                <div className="grid gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label="Status laporan">
                  {STATUS_CHOICES.map((opt) => {
                    const active = statusChoice === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setStatusChoice(opt.id)}
                        className="min-h-[60px] border p-3 text-left transition-colors"
                        style={{
                          backgroundColor: active ? 'var(--ink)' : 'var(--bg)',
                          color: active ? 'var(--bg)' : 'var(--ink)',
                          borderColor: active ? 'var(--ink)' : 'var(--line)',
                        }}
                      >
                        <div className="text-sm font-semibold">{opt.label}</div>
                        <div
                          className="mt-0.5 text-xs"
                          style={{ color: active ? 'var(--bg)' : 'var(--ink-muted)', opacity: active ? 0.8 : 1 }}
                        >
                          {opt.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* 03. Lokasi & Catatan */}
          <section className="crop-frame border p-5 md:p-6" style={{ borderColor: 'var(--line)', backgroundColor: 'var(--surface)' }}>
            <CropMarks />
            <h2 className="mb-4 font-display text-lg font-semibold">
              <span className="font-mono-meta mr-2 text-sm" style={{ color: 'var(--signal)' }}>03.</span>
              Lokasi &amp; Catatan Kondisi
            </h2>

            <div className="space-y-4">
              <div>
                <label htmlFor="post-city" className="mb-1.5 block text-xs font-medium" style={{ color: 'var(--ink-muted)' }}>
                  Kota / Wilayah *
                </label>
                <input
                  id="post-city"
                  list="indonesia-cities"
                  type="text"
                  maxLength={60}
                  value={city}
                  onChange={(e) => {
                    setCity(e.target.value);
                    if (errors.city) setErrors((p) => ({ ...p, city: '' }));
                  }}
                  onBlur={() => setCity((prev) => toTitleCase(prev))}
                  placeholder="Contoh: Surabaya"
                  aria-invalid={Boolean(errors.city)}
                  aria-describedby={errors.city ? 'post-city-error' : undefined}
                  className="h-12 w-full border px-3.5 text-sm"
                  style={{
                    backgroundColor: 'var(--bg)',
                    borderColor: errors.city ? 'var(--urgent)' : 'var(--line-strong)',
                    color: 'var(--ink)',
                  }}
                />
                <datalist id="indonesia-cities">
                  {INDONESIA_CITIES.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
                {errors.city && (
                  <p id="post-city-error" className="mt-1.5 text-xs" style={{ color: 'var(--urgent)' }}>
                    {errors.city}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="post-loc" className="mb-1.5 block text-xs font-medium" style={{ color: 'var(--ink-muted)' }}>
                  Detail lokasi / patokan *
                </label>
                <input
                  id="post-loc"
                  type="text"
                  maxLength={200}
                  value={locationDetail}
                  onChange={(e) => {
                    setLocationDetail(e.target.value);
                    if (errors.locationDetail) setErrors((p) => ({ ...p, locationDetail: '' }));
                  }}
                  placeholder="Contoh: Dekat Indomaret Jl. Darmo, bisa COD area tengah kota"
                  aria-invalid={Boolean(errors.locationDetail)}
                  aria-describedby={errors.locationDetail ? 'post-loc-error' : undefined}
                  className="h-12 w-full border px-3.5 text-sm"
                  style={{
                    backgroundColor: 'var(--bg)',
                    borderColor: errors.locationDetail ? 'var(--urgent)' : 'var(--line-strong)',
                    color: 'var(--ink)',
                  }}
                />
                {errors.locationDetail && (
                  <p id="post-loc-error" className="mt-1.5 text-xs" style={{ color: 'var(--urgent)' }}>
                    {errors.locationDetail}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="post-gmaps" className="mb-1.5 block text-xs font-medium" style={{ color: 'var(--ink-muted)' }}>
                  Tautan Google Maps (opsional)
                </label>
                <input
                  id="post-gmaps"
                  type="url"
                  value={gmapsUrl}
                  onChange={(e) => {
                    setGmapsUrl(e.target.value);
                    if (errors.gmapsUrl) setErrors((p) => ({ ...p, gmapsUrl: '' }));
                  }}
                  placeholder="https://maps.app.goo.gl/..."
                  aria-invalid={Boolean(errors.gmapsUrl)}
                  aria-describedby={errors.gmapsUrl ? 'post-gmaps-error' : undefined}
                  className="h-12 w-full border px-3.5 text-sm"
                  style={{
                    backgroundColor: 'var(--bg)',
                    borderColor: errors.gmapsUrl ? 'var(--urgent)' : 'var(--line)',
                    color: 'var(--ink)',
                  }}
                />
                {errors.gmapsUrl && (
                  <p id="post-gmaps-error" className="mt-1.5 text-xs" style={{ color: 'var(--urgent)' }}>
                    {errors.gmapsUrl}
                  </p>
                )}
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="post-desc" className="text-xs font-medium" style={{ color: 'var(--ink-muted)' }}>
                    Catatan kondisi (opsional)
                  </label>
                  <span className="font-mono-meta text-[11px]" style={{ color: 'var(--ink-subtle)' }}>
                    {description.length}/{APP_CONFIG.maxDescriptionLength}
                  </span>
                </div>
                <textarea
                  id="post-desc"
                  rows={4}
                  maxLength={APP_CONFIG.maxDescriptionLength}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Ceritakan perkiraan usia, sifat, kondisi kesehatan, atau kebutuhan mendesak..."
                  className="w-full border p-3.5 text-sm leading-relaxed"
                  style={{
                    backgroundColor: 'var(--bg)',
                    borderColor: 'var(--line)',
                    color: 'var(--ink)',
                  }}
                />
              </div>
            </div>
          </section>

          {/* 04. WhatsApp */}
          <section className="crop-frame border p-5 md:p-6" style={{ borderColor: 'var(--line)', backgroundColor: 'var(--surface)' }}>
            <CropMarks />
            <h2 className="mb-4 font-display text-lg font-semibold">
              <span className="font-mono-meta mr-2 text-sm" style={{ color: 'var(--signal)' }}>04.</span>
              Kontak WhatsApp *
            </h2>

            <label htmlFor="post-wa" className="mb-1.5 block text-xs font-medium" style={{ color: 'var(--ink-muted)' }}>
              Nomor WhatsApp aktif
            </label>
            <input
              id="post-wa"
              type="tel"
              inputMode="tel"
              value={whatsapp}
              onChange={(e) => {
                setWhatsapp(e.target.value);
                if (errors.whatsapp) setErrors((p) => ({ ...p, whatsapp: '' }));
              }}
              placeholder="081234567890"
              aria-invalid={Boolean(errors.whatsapp)}
              aria-describedby={errors.whatsapp ? 'post-wa-error' : 'post-wa-hint'}
              className="h-12 w-full border px-3.5 font-mono-meta text-sm"
              style={{
                backgroundColor: 'var(--bg)',
                borderColor: errors.whatsapp ? 'var(--urgent)' : 'var(--line-strong)',
                color: 'var(--ink)',
              }}
            />
            {formatWhatsappPreview(whatsapp) && (
              <p className="mt-2 font-mono-meta text-xs" style={{ color: 'var(--signal)' }}>
                Pratinjau: {formatWhatsappPreview(whatsapp)}
              </p>
            )}
            <p id="post-wa-hint" className="mt-1.5 flex items-center gap-1.5 text-xs" style={{ color: 'var(--ink-muted)' }}>
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              Nomor ini akan tampil secara publik agar calon pengadopsi bisa langsung menghubungimu.
            </p>
            {errors.whatsapp && (
              <p id="post-wa-error" className="mt-1.5 text-xs" style={{ color: 'var(--urgent)' }}>
                {errors.whatsapp}
              </p>
            )}
          </section>

          {/* 05. PIN & Persetujuan */}
          <section className="crop-frame border p-5 md:p-6" style={{ borderColor: 'var(--line)', backgroundColor: 'var(--surface)' }}>
            <CropMarks />
            <h2 className="mb-2 font-display text-lg font-semibold">
              <span className="font-mono-meta mr-2 text-sm" style={{ color: 'var(--signal)' }}>05.</span>
              PIN Pengelolaan 4 Digit *
            </h2>
            <p className="mb-5 text-xs leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
              Dipakai nanti untuk menandai sudah teradopsi atau menghapus postingan. PIN dienkripsi di
              server dan <strong>tidak dapat dipulihkan jika lupa</strong>.
            </p>

            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <span className="mb-2 block text-xs font-medium" style={{ color: 'var(--ink-muted)' }}>
                  Buat PIN 4 angka
                </span>
                <PinInput
                  value={pin}
                  onChange={(val) => {
                    setPin(val);
                    if (errors.pin) setErrors((p) => ({ ...p, pin: '' }));
                  }}
                  idPrefix="create-pin"
                  label="PIN baru"
                  error={errors.pin}
                />
              </div>

              <div>
                <span className="mb-2 block text-xs font-medium" style={{ color: 'var(--ink-muted)' }}>
                  Ulangi PIN
                </span>
                <PinInput
                  value={pinConfirm}
                  onChange={(val) => {
                    setPinConfirm(val);
                    if (errors.pinConfirm) setErrors((p) => ({ ...p, pinConfirm: '' }));
                  }}
                  idPrefix="confirm-pin"
                  label="Konfirmasi PIN"
                  error={errors.pinConfirm}
                />
              </div>
            </div>

            <div className="mt-6 border-t pt-5" style={{ borderColor: 'var(--line)' }}>
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => {
                    setAgreed(e.target.checked);
                    if (errors.agreed) setErrors((p) => ({ ...p, agreed: '' }));
                  }}
                  className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--signal)]"
                />
                <span className="text-sm leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                  Saya menyatakan hewan ini tidak diperjualbelikan dan informasi yang ditulis adalah benar.
                </span>
              </label>
              {errors.agreed && (
                <p className="mt-2 text-xs" style={{ color: 'var(--urgent)' }}>{errors.agreed}</p>
              )}
            </div>
          </section>

          <button
            type="submit"
            disabled={submitting || cooldownSec > 0}
            className="inline-flex min-h-[54px] w-full items-center justify-center gap-2 px-6 text-base font-semibold transition-transform active:scale-[0.99] disabled:opacity-55"
            style={{
              backgroundColor: 'var(--signal)',
              color: 'var(--signal-ink)',
            }}
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {submitStep || 'Mengirim postingan...'}
              </>
            ) : cooldownSec > 0 ? (
              `Tunggu ${cooldownSec} detik untuk posting lagi`
            ) : (
              'Tayangkan Postingan Sekarang'
            )}
          </button>
        </form>
      )}
    </main>
  );
}
