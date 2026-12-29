import { Download } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { APP_CONFIG, STATUS_META } from '../../config.js';
import { triggerHaptic } from '../../lib/clientState.js';
import { formatWhatsappPreview } from '../../lib/whatsapp.js';
import { CropMarks } from '../../components/ui/CropMarks.jsx';

const LAYOUTS = [
  { id: 'editorial', label: 'Editorial' },
  { id: 'bold', label: 'Berani' },
  { id: 'minimal', label: 'Minimal' },
];

function wrapText(ctx, text, maxWidth, maxLines = 4) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';

  words.forEach((word) => {
    const next = current ? `${current} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  });
  if (current) lines.push(current);

  if (lines.length > maxLines) {
    const clipped = lines.slice(0, maxLines);
    clipped[maxLines - 1] = `${clipped[maxLines - 1].replace(/[.,;:\s]+$/, '')}…`;
    return clipped;
  }
  return lines;
}

function drawPawCanvas(ctx, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(-size * 0.42, -size * 0.25, size * 0.2, 0, Math.PI * 2);
  ctx.arc(-size * 0.14, -size * 0.48, size * 0.2, 0, Math.PI * 2);
  ctx.arc(size * 0.18, -size * 0.45, size * 0.19, 0, Math.PI * 2);
  ctx.arc(size * 0.45, -size * 0.2, size * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, size * 0.16, size * 0.48, size * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function AdoptionPosterGenerator({ posts = [], accent, palettes = [] }) {
  const [selectedPostId, setSelectedPostId] = useState('manual');
  const [layout, setLayout] = useState('editorial');
  const [posterColor, setPosterColor] = useState(accent?.hex || '#F97316');
  const [posterInk, setPosterInk] = useState(accent?.ink || '#0E1013');
  const [manual, setManual] = useState({
    title: 'Kucing Oren Siap Pulang',
    animalType: 'kucing',
    status: 'adopt',
    city: 'Bandung',
    note: 'Jinak, sudah bisa makan kering, mencari keluarga yang penyayang dan berkomitmen.',
    contact: '081234567890',
  });
  const [exporting, setExporting] = useState(false);

  const selectedPost = useMemo(
    () => posts.find((p) => p.id === selectedPostId) || null,
    [posts, selectedPostId]
  );

  const posterData = useMemo(() => {
    if (selectedPost) {
      const animalLabel = selectedPost.animal_type === 'anjing' ? 'Anjing' : 'Kucing';
      return {
        title: `${animalLabel} di ${selectedPost.city}`,
        animalType: selectedPost.animal_type,
        status: selectedPost.status,
        city: selectedPost.city,
        note:
          selectedPost.description ||
          selectedPost.location_detail ||
          'Hubungi pengirim untuk informasi kondisi dan lokasi temu.',
        contact: formatWhatsappPreview(selectedPost.whatsapp),
      };
    }
    return {
      ...manual,
      contact: formatWhatsappPreview(manual.contact) || manual.contact,
    };
  }, [manual, selectedPost]);

  const statusLabel = STATUS_META[posterData.status]?.label || 'Open Adopt';
  const themeBg = layout === 'minimal' ? '#F7F4EE' : layout === 'bold' ? posterColor : '#0E1013';
  const themeFg = layout === 'minimal' ? '#161412' : layout === 'bold' ? posterInk : '#F4F1EA';
  const themeMuted =
    layout === 'minimal'
      ? '#5C564F'
      : layout === 'bold'
        ? posterInk
        : '#B1ABA0';
  const themeAccent = layout === 'bold' ? themeFg : posterColor;
  const lineColor =
    layout === 'minimal'
      ? 'rgba(22,20,18,0.18)'
      : layout === 'bold'
        ? 'rgba(0,0,0,0.22)'
        : 'rgba(244,241,234,0.18)';

  const handleDownloadPng = async () => {
    setExporting(true);
    triggerHaptic(14);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = 1920;
      const ctx = canvas.getContext('2d');

      // Background
      ctx.fillStyle = themeBg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Outer editorial frame
      ctx.strokeStyle = lineColor;
      ctx.lineWidth = 3;
      ctx.strokeRect(56, 56, 968, 1808);

      // Top bar
      ctx.fillStyle = themeFg;
      ctx.font = '700 42px "Bricolage Grotesque", sans-serif';
      ctx.fillText(APP_CONFIG.brandName.toUpperCase(), 108, 146);

      ctx.fillStyle = themeMuted;
      ctx.font = '500 28px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(posterData.city.toUpperCase(), 972, 144);
      ctx.textAlign = 'left';

      // Hairline divider
      ctx.strokeStyle = lineColor;
      ctx.beginPath();
      ctx.moveTo(108, 196);
      ctx.lineTo(972, 196);
      ctx.stroke();

      // Status block
      ctx.fillStyle = layout === 'bold' ? '#0E1013' : themeAccent;
      ctx.fillRect(108, 256, 360, 74);
      ctx.fillStyle = layout === 'bold' ? '#F4F1EA' : posterInk;
      ctx.font = '700 28px "JetBrains Mono", monospace';
      ctx.fillText(statusLabel.toUpperCase(), 140, 303);

      // Giant geometric paw graphic centerpiece
      ctx.strokeStyle = lineColor;
      ctx.strokeRect(108, 386, 864, 540);
      drawPawCanvas(ctx, 540, 656, 210, themeAccent);

      // Corner metadata inside artwork box
      ctx.fillStyle = themeMuted;
      ctx.font = '500 24px "JetBrains Mono", monospace';
      ctx.fillText(`JENIS: ${posterData.animalType.toUpperCase()}`, 144, 886);
      ctx.textAlign = 'right';
      ctx.fillText('NO. POSTER 01', 936, 886);
      ctx.textAlign = 'left';

      // Headline
      ctx.fillStyle = themeFg;
      ctx.font = '700 94px "Bricolage Grotesque", sans-serif';
      const titleLines = wrapText(ctx, posterData.title, 864, 3);
      let y = 1068;
      titleLines.forEach((line) => {
        ctx.fillText(line, 108, y);
        y += 108;
      });

      // Description
      ctx.fillStyle = themeMuted;
      ctx.font = '400 40px "Bricolage Grotesque", sans-serif';
      const noteLines = wrapText(ctx, posterData.note, 864, 4);
      y += 28;
      noteLines.forEach((line) => {
        ctx.fillText(line, 108, y);
        y += 58;
      });

      // Bottom contact strip
      ctx.strokeStyle = lineColor;
      ctx.beginPath();
      ctx.moveTo(108, 1600);
      ctx.lineTo(972, 1600);
      ctx.stroke();

      ctx.fillStyle = themeMuted;
      ctx.font = '500 26px "JetBrains Mono", monospace';
      ctx.fillText('HUBUNGI VIA WHATSAPP', 108, 1672);

      ctx.fillStyle = themeAccent;
      ctx.font = '700 60px "JetBrains Mono", monospace';
      ctx.fillText(posterData.contact || '+62 8xx-xxxx-xxxx', 108, 1752);

      ctx.fillStyle = themeMuted;
      ctx.font = 'italic 34px "Instrument Serif", Georgia, serif';
      ctx.fillText(APP_CONFIG.tagline, 108, 1824);

      const url = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = url;
      link.download = `temanbulu-poster-${posterData.city.toLowerCase().replace(/\s+/g, '-') || 'adopsi'}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();

      toast.success('Poster siap dibagikan!', {
        description: 'File PNG berukuran 1080×1920 sudah diunduh.',
      });
    } catch {
      toast.error('Gagal membuat file PNG poster.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      className="crop-frame grid gap-8 border p-5 md:grid-cols-12 md:p-8"
      style={{
        backgroundColor: 'var(--bg)',
        borderColor: 'var(--line)',
      }}
    >
      <CropMarks />

      {/* Controls */}
      <div className="flex flex-col gap-5 md:col-span-7">
        <div>
          <p className="font-mono-meta text-[11px] uppercase tracking-[0.12em]" style={{ color: 'var(--ink-subtle)' }}>
            03 · Generator Poster Adopsi
          </p>
          <h3 className="mt-1 font-display text-2xl font-semibold tracking-[-0.03em]">
            Buat poster 9:16 untuk Story & WhatsApp
          </h3>
          <p className="mt-2 text-sm" style={{ color: 'var(--ink-muted)' }}>
            Pilih postingan aktif dari papan atau ketik detail manual, lalu unduh sebagai PNG siap sebar.
          </p>
        </div>

        {/* Source picker */}
        <div>
          <label
            htmlFor="poster-source"
            className="mb-1.5 block font-mono-meta text-[11px] uppercase tracking-[0.1em]"
            style={{ color: 'var(--ink-muted)' }}
          >
            Sumber data
          </label>
          <select
            id="poster-source"
            value={selectedPostId}
            onChange={(e) => setSelectedPostId(e.target.value)}
            className="h-11 w-full border px-3 text-sm"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--line-strong)',
              color: 'var(--ink)',
            }}
          >
            <option value="manual">Tulis manual</option>
            {posts.map((post) => (
              <option key={post.id} value={post.id}>
                {(post.animal_type === 'anjing' ? 'Anjing' : 'Kucing')} — {post.city} ({STATUS_META[post.status]?.shortLabel || post.status})
              </option>
            ))}
          </select>
        </div>

        {selectedPostId === 'manual' && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="poster-title" className="mb-1 block text-xs font-medium" style={{ color: 'var(--ink-muted)' }}>
                Judul poster
              </label>
              <input
                id="poster-title"
                type="text"
                maxLength={60}
                value={manual.title}
                onChange={(e) => setManual((prev) => ({ ...prev, title: e.target.value }))}
                className="h-11 w-full border px-3 text-sm"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderColor: 'var(--line)',
                  color: 'var(--ink)',
                }}
              />
            </div>

            <div>
              <label htmlFor="poster-city" className="mb-1 block text-xs font-medium" style={{ color: 'var(--ink-muted)' }}>
                Kota
              </label>
              <input
                id="poster-city"
                type="text"
                maxLength={40}
                value={manual.city}
                onChange={(e) => setManual((prev) => ({ ...prev, city: e.target.value }))}
                className="h-11 w-full border px-3 text-sm"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderColor: 'var(--line)',
                  color: 'var(--ink)',
                }}
              />
            </div>

            <div>
              <label htmlFor="poster-status" className="mb-1 block text-xs font-medium" style={{ color: 'var(--ink-muted)' }}>
                Status
              </label>
              <select
                id="poster-status"
                value={manual.status}
                onChange={(e) => setManual((prev) => ({ ...prev, status: e.target.value }))}
                className="h-11 w-full border px-3 text-sm"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderColor: 'var(--line)',
                  color: 'var(--ink)',
                }}
              >
                <option value="adopt">Open Adopt</option>
                <option value="foster">Butuh Foster</option>
                <option value="darurat">Darurat / Ditemukan</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="poster-note" className="mb-1 block text-xs font-medium" style={{ color: 'var(--ink-muted)' }}>
                Catatan singkat
              </label>
              <textarea
                id="poster-note"
                rows={2}
                maxLength={180}
                value={manual.note}
                onChange={(e) => setManual((prev) => ({ ...prev, note: e.target.value }))}
                className="w-full border p-3 text-sm"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderColor: 'var(--line)',
                  color: 'var(--ink)',
                }}
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="poster-contact" className="mb-1 block text-xs font-medium" style={{ color: 'var(--ink-muted)' }}>
                Nomor WhatsApp
              </label>
              <input
                id="poster-contact"
                type="tel"
                value={manual.contact}
                onChange={(e) => setManual((prev) => ({ ...prev, contact: e.target.value }))}
                className="h-11 w-full border px-3 font-mono-meta text-sm"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderColor: 'var(--line)',
                  color: 'var(--ink)',
                }}
              />
            </div>
          </div>
        )}

        {/* Layout & Signal color */}
        <div className="flex flex-wrap items-center gap-6 pt-1">
          <div>
            <span className="mb-2 block font-mono-meta text-[11px] uppercase tracking-[0.1em]" style={{ color: 'var(--ink-muted)' }}>
              Gaya tata letak
            </span>
            <div className="flex border" style={{ borderColor: 'var(--line-strong)' }}>
              {LAYOUTS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLayout(opt.id)}
                  className="min-h-[40px] px-3.5 text-xs font-medium transition-colors"
                  style={{
                    backgroundColor: layout === opt.id ? 'var(--ink)' : 'transparent',
                    color: layout === opt.id ? 'var(--bg)' : 'var(--ink)',
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="mb-2 block font-mono-meta text-[11px] uppercase tracking-[0.1em]" style={{ color: 'var(--ink-muted)' }}>
              Warna poster
            </span>
            <div className="flex items-center gap-2">
              {palettes.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-label={`Pilih warna poster ${p.name}`}
                  onClick={() => {
                    setPosterColor(p.hex);
                    setPosterInk(p.ink);
                  }}
                  className="h-8 w-8 border-2 transition-transform hover:scale-105"
                  style={{
                    backgroundColor: p.hex,
                    borderColor: posterColor === p.hex ? 'var(--ink)' : 'transparent',
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDownloadPng}
          disabled={exporting}
          className="mt-2 inline-flex min-h-[48px] w-full sm:w-fit items-center justify-center gap-2 px-6 text-sm font-semibold transition-transform active:scale-95 disabled:opacity-60"
          style={{
            backgroundColor: 'var(--signal)',
            color: 'var(--signal-ink)',
          }}
        >
          <Download className="h-4 w-4" />
          {exporting ? 'Menyiapkan PNG...' : 'Unduh Poster PNG (1080×1920)'}
        </button>
      </div>

      {/* Live SVG Preview */}
      <div className="flex items-center justify-center md:col-span-5">
        <div
          className="w-full max-w-[300px] border p-2"
          style={{ borderColor: 'var(--line-strong)', backgroundColor: 'var(--surface)' }}
        >
          <svg
            viewBox="0 0 360 640"
            className="block h-auto w-full"
            role="img"
            aria-label={`Pratinjau poster adopsi ${posterData.title}`}
          >
            <rect width="360" height="640" fill={themeBg} />
            <rect x="18" y="18" width="324" height="604" fill="none" stroke={lineColor} strokeWidth="1" />

            <text x="36" y="50" fill={themeFg} fontFamily="Bricolage Grotesque, sans-serif" fontSize="14" fontWeight="700">
              {APP_CONFIG.brandName.toUpperCase()}
            </text>
            <text x="324" y="49" fill={themeMuted} fontFamily="JetBrains Mono, monospace" fontSize="10" textAnchor="end">
              {(posterData.city || 'INDONESIA').toUpperCase()}
            </text>

            <line x1="36" y1="64" x2="324" y2="64" stroke={lineColor} strokeWidth="1" />

            <rect x="36" y="84" width="128" height="26" fill={layout === 'bold' ? '#0E1013' : themeAccent} />
            <text
              x="46"
              y="101"
              fill={layout === 'bold' ? '#F4F1EA' : posterInk}
              fontFamily="JetBrains Mono, monospace"
              fontSize="9.5"
              fontWeight="700"
            >
              {statusLabel.toUpperCase()}
            </text>

            <rect x="36" y="128" width="288" height="184" fill="none" stroke={lineColor} strokeWidth="1" />
            <g transform="translate(180, 220) scale(1.65)" fill={themeAccent}>
              <circle cx="-17" cy="-10" r="8" />
              <circle cx="-5.5" cy="-19" r="8" />
              <circle cx="7" cy="-18" r="7.5" />
              <circle cx="18" cy="-8" r="7" />
              <ellipse cx="0" cy="6" rx="19" ry="14" />
            </g>
            <text x="46" y="300" fill={themeMuted} fontFamily="JetBrains Mono, monospace" fontSize="8">
              JENIS: {posterData.animalType.toUpperCase()}
            </text>
            <text x="314" y="300" fill={themeMuted} fontFamily="JetBrains Mono, monospace" fontSize="8" textAnchor="end">
              NO. 01
            </text>

            <foreignObject x="36" y="330" width="288" height="175">
              <div
                xmlns="http://www.w3.org/1999/xhtml"
                style={{
                  color: themeFg,
                  fontFamily: 'Bricolage Grotesque, sans-serif',
                  lineHeight: 1.05,
                }}
              >
                <div style={{ fontSize: '26px', fontWeight: 700, letterSpacing: '-0.03em' }}>
                  {posterData.title || 'Temanbaru Mencari Rumah'}
                </div>
                <div
                  style={{
                    marginTop: '12px',
                    fontSize: '12px',
                    lineHeight: 1.45,
                    color: themeMuted,
                  }}
                >
                  {posterData.note}
                </div>
              </div>
            </foreignObject>

            <line x1="36" y1="532" x2="324" y2="532" stroke={lineColor} strokeWidth="1" />
            <text x="36" y="556" fill={themeMuted} fontFamily="JetBrains Mono, monospace" fontSize="8.5">
              HUBUNGI VIA WHATSAPP
            </text>
            <text x="36" y="582" fill={themeAccent} fontFamily="JetBrains Mono, monospace" fontSize="18" fontWeight="700">
              {posterData.contact || '+62 8xx-xxxx-xxxx'}
            </text>
            <text x="36" y="608" fill={themeMuted} fontFamily="Instrument Serif, Georgia, serif" fontStyle="italic" fontSize="12">
              {APP_CONFIG.tagline}
            </text>
          </svg>
        </div>
      </div>
    </div>
  );
}
