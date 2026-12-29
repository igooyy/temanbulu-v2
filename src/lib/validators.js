import { isValidWhatsapp, normalizeWhatsapp } from './whatsapp.js';

const GMAPS_REGEX =
  /^https:\/\/((www\.)?google\.com\/maps([/?#]|$)|maps\.google\.com([/?#]|$)|maps\.app\.goo\.gl\/[^\s?#]+|goo\.gl\/maps\/[^\s?#]+)/i;

export function toTitleCase(input) {
  return String(input || '')
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .map((word) => {
      if (!word) return '';
      if (word.toUpperCase() === 'DKI' || word.toUpperCase() === 'DIY') {
        return word.toUpperCase();
      }
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
}

export function isValidGmapsUrl(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return true;
  if (!GMAPS_REGEX.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function sanitizeExternalUrl(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return '';
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

export function validatePostForm({
  images,
  animalType,
  status,
  city,
  locationDetail,
  gmapsUrl,
  description,
  whatsapp,
  pin,
  pinConfirm,
  agreed,
}) {
  const errors = {};

  if (!Array.isArray(images) || images.length < 1) {
    errors.images = 'Unggah minimal 1 foto hewan.';
  } else if (images.length > 3) {
    errors.images = 'Maksimal 3 foto untuk setiap postingan.';
  }

  if (!['kucing', 'anjing'].includes(animalType)) {
    errors.animalType = 'Pilih jenis hewan.';
  }

  if (!['adopt', 'foster', 'darurat'].includes(status)) {
    errors.status = 'Pilih status postingan.';
  }

  const cleanCity = toTitleCase(city);
  if (cleanCity.length < 2 || cleanCity.length > 60) {
    errors.city = 'Nama kota harus antara 2 sampai 60 karakter.';
  }

  const cleanLocation = String(locationDetail || '').trim();
  if (cleanLocation.length < 3 || cleanLocation.length > 200) {
    errors.locationDetail = 'Detail lokasi harus antara 3 sampai 200 karakter.';
  }

  const cleanGmaps = String(gmapsUrl || '').trim();
  if (cleanGmaps && !isValidGmapsUrl(cleanGmaps)) {
    errors.gmapsUrl =
      'Gunakan tautan https:// dari google.com/maps, maps.google.com, maps.app.goo.gl, atau goo.gl/maps.';
  }

  const cleanDesc = String(description || '').trim();
  if (cleanDesc.length > 600) {
    errors.description = 'Catatan kondisi maksimal 600 karakter.';
  }

  const normalizedWa = normalizeWhatsapp(whatsapp);
  if (!isValidWhatsapp(normalizedWa)) {
    errors.whatsapp = 'Masukkan nomor WhatsApp Indonesia yang valid (contoh: 081234567890).';
  }

  if (!/^[0-9]{4}$/.test(String(pin || ''))) {
    errors.pin = 'PIN harus terdiri dari 4 angka.';
  }

  if (String(pin || '') !== String(pinConfirm || '')) {
    errors.pinConfirm = 'Konfirmasi PIN belum cocok.';
  }

  if (!agreed) {
    errors.agreed = 'Centang pernyataan bahwa hewan tidak diperjualbelikan.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    normalized: {
      animalType,
      status,
      city: cleanCity,
      locationDetail: cleanLocation,
      gmapsUrl: cleanGmaps || null,
      description: cleanDesc || null,
      whatsapp: normalizedWa,
      pin: String(pin || ''),
    },
  };
}
