import { STATUS_META, ANIMAL_META } from '../config.js';

export function normalizeWhatsapp(raw) {
  const digits = String(raw || '').replace(/\D+/g, '');
  if (!digits) return '';
  if (digits.startsWith('628')) return digits;
  if (digits.startsWith('08')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  if (digits.startsWith('00628')) return digits.slice(2);
  return digits;
}

export function isValidWhatsapp(normalized) {
  return /^628[0-9]{7,12}$/.test(String(normalized || ''));
}

export function formatWhatsappPreview(rawOrNormalized) {
  const n = normalizeWhatsapp(rawOrNormalized);
  if (!n) return '';
  if (!n.startsWith('62')) return `+${n}`;
  const rest = n.slice(2);
  const p1 = rest.slice(0, 3);
  const p2 = rest.slice(3, 7);
  const p3 = rest.slice(7, 11);
  const p4 = rest.slice(11);
  return `+62 ${[p1, p2, p3, p4].filter(Boolean).join('-')}`;
}

export function buildWhatsappUrl(whatsapp, post) {
  const clean = normalizeWhatsapp(whatsapp);
  if (!isValidWhatsapp(clean)) return '';

  const animalLabel = (ANIMAL_META[post?.animal_type]?.label || 'hewan').toLowerCase();
  const statusLabel = STATUS_META[post?.status]?.label || 'info';
  const city = post?.city || '';
  const shareUrl =
    typeof window !== 'undefined' && post?.id
      ? `${window.location.origin}/hewan/${post.id}`
      : '';

  const message = [
    `Halo, saya melihat info ${statusLabel} untuk ${animalLabel} di ${city} lewat Temanbulu.`,
    'Apakah saat ini masih membutuhkan rumah atau bantuan?',
    shareUrl ? `Tautan: ${shareUrl}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  return `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
}
