export const APP_CONFIG = {
  brandName: 'Temanbulu',
  tagline: 'Setiap bulu berhak punya rumah.',
  domain: 'temanbulu.id',
  pageSize: 12,
  postCooldownMs: 60_000,
  maxImages: 3,
  maxDescriptionLength: 600,
  imageBucket: 'pet-images',
  storageKeys: {
    theme: 'temanbulu:theme',
    accent: 'temanbulu:accent',
    loaderSeen: 'temanbulu:loader-seen',
    lastPostedAt: 'temanbulu:last-posted-at',
    reportedPosts: 'temanbulu:reported-posts',
  },
};

export const STATUS_META = {
  adopt: {
    label: 'Open Adopt',
    shortLabel: 'Adopsi',
    description: 'Siap diadopsi ke rumah baru.',
    tone: 'signal',
  },
  foster: {
    label: 'Butuh Foster',
    shortLabel: 'Foster',
    description: 'Membutuhkan rumah sementara.',
    tone: 'foster',
  },
  darurat: {
    label: 'Darurat / Ditemukan',
    shortLabel: 'Darurat',
    description: 'Perlu pertolongan atau penampungan segera.',
    tone: 'urgent',
  },
  adopted: {
    label: 'Sudah Teradopsi',
    shortLabel: 'Sudah Pulang',
    description: 'Hewan ini telah menemukan rumah yang aman.',
    tone: 'adopted',
  },
};

export const ANIMAL_META = {
  kucing: { label: 'Kucing' },
  anjing: { label: 'Anjing' },
};
