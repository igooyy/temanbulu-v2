import imageCompression from 'browser-image-compression';

const UNSUPPORTED_EXT = /\.(heic|heif|tiff|bmp|svg)$/i;
const UNSUPPORTED_MIME = /image\/(heic|heif|svg\+xml|tiff|bmp)/i;

export async function compressPetImage(file) {
  if (!file) {
    throw new Error('File gambar tidak ditemukan.');
  }

  if (UNSUPPORTED_MIME.test(file.type || '') || UNSUPPORTED_EXT.test(file.name || '')) {
    throw new Error(
      'Format HEIC/SVG belum didukung browser ini. Simpan atau ubah foto ke JPG, PNG, atau WebP dulu ya.'
    );
  }

  if (!file.type || !file.type.startsWith('image/')) {
    throw new Error('Hanya file gambar (JPG, PNG, atau WebP) yang dapat diunggah.');
  }

  const baseOptions = {
    maxSizeMB: 0.3,
    maxWidthOrHeight: 1280,
    useWebWorker: true,
    initialQuality: 0.84,
  };

  let compressed;
  let ext = 'webp';
  let mimeType = 'image/webp';

  try {
    compressed = await imageCompression(file, {
      ...baseOptions,
      fileType: 'image/webp',
    });
    if (compressed.type === 'image/jpeg') {
      ext = 'jpg';
      mimeType = 'image/jpeg';
    }
  } catch {
    try {
      compressed = await imageCompression(file, {
        ...baseOptions,
        fileType: 'image/jpeg',
      });
      ext = 'jpg';
      mimeType = 'image/jpeg';
    } catch {
      throw new Error(
        'Gagal mengompres foto. Pastikan file tidak rusak dan berformat JPG, PNG, atau WebP.'
      );
    }
  }

  if (compressed.size > 409600) {
    try {
      compressed = await imageCompression(compressed, {
        maxSizeMB: 0.28,
        maxWidthOrHeight: 1024,
        fileType: 'image/jpeg',
        useWebWorker: true,
        initialQuality: 0.72,
      });
      ext = 'jpg';
      mimeType = 'image/jpeg';
    } catch {
      throw new Error('Ukuran foto masih di atas 400 KB setelah dikompres. Coba pilih foto lain.');
    }
  }

  if (compressed.size > 409600) {
    throw new Error('Ukuran foto masih melebihi batas 400 KB. Coba gunakan foto beresolusi lebih kecil.');
  }

  const fileName = `${crypto.randomUUID()}.${ext}`;
  const finalFile = new File([compressed], fileName, { type: mimeType });

  return {
    file: finalFile,
    fileName,
    sizeBytes: finalFile.size,
    mimeType,
  };
}

export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}
