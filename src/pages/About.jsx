import { motion, useReducedMotion } from 'motion/react';
import { Link } from 'react-router-dom';
import { APP_CONFIG } from '../config.js';
import { CropMarks } from '../components/ui/CropMarks.jsx';

const STEPS = [
  {
    num: '01',
    title: 'Foto & ceritakan singkat',
    desc: 'Unggah 1–3 foto (otomatis dikompres agar ringan), pilih status Open Adopt, Foster, atau Darurat, lalu tambahkan patokan lokasi.',
    svg: (shouldAnimate) => (
      <svg viewBox="0 0 160 120" className="h-28 w-36" fill="none" aria-hidden="true">
        <motion.rect
          x="20"
          y="20"
          width="120"
          height="84"
          stroke="var(--ink)"
          strokeWidth="2"
          initial={shouldAnimate ? { pathLength: 0 } : false}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        />
        <motion.circle
          cx="80"
          cy="62"
          r="20"
          stroke="var(--signal)"
          strokeWidth="2.5"
          initial={shouldAnimate ? { pathLength: 0 } : false}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.9, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
        />
        <motion.path
          d="M52 20L60 10H100L108 20"
          stroke="var(--ink)"
          strokeWidth="2"
          initial={shouldAnimate ? { pathLength: 0 } : false}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.7, delay: 0.35 }}
        />
      </svg>
    ),
  },
  {
    num: '02',
    title: 'Kunci dengan PIN 4 digit',
    desc: 'Tanpa akun dan tanpa email. Cukup buat PIN 4 angka yang dienkripsi di server untuk menandai status sudah pulang atau menghapus postingan nanti.',
    svg: (shouldAnimate) => (
      <svg viewBox="0 0 160 120" className="h-28 w-36" fill="none" aria-hidden="true">
        <motion.rect
          x="36"
          y="50"
          width="88"
          height="54"
          stroke="var(--ink)"
          strokeWidth="2"
          initial={shouldAnimate ? { pathLength: 0 } : false}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
        />
        <motion.path
          d="M56 50V36C56 22 66 14 80 14C94 14 104 22 104 36V50"
          stroke="var(--signal)"
          strokeWidth="2.5"
          initial={shouldAnimate ? { pathLength: 0 } : false}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.9, delay: 0.2 }}
        />
        <circle cx="80" cy="76" r="6" fill="var(--signal)" />
      </svg>
    ),
  },
  {
    num: '03',
    title: 'Terhubung langsung via WhatsApp',
    desc: 'Calon pengadopsi atau relawan langsung menghubungi pengirim melalui WhatsApp dengan pesan siap kirim — tanpa perantara.',
    svg: (shouldAnimate) => (
      <svg viewBox="0 0 160 120" className="h-28 w-36" fill="none" aria-hidden="true">
        <motion.path
          d="M28 88L46 66L76 80L116 32L134 44"
          stroke="var(--signal)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={shouldAnimate ? { pathLength: 0 } : false}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
        />
        <motion.path
          d="M80 18L98 34V100H62V34L80 18Z"
          stroke="var(--ink)"
          strokeWidth="2"
          strokeLinejoin="round"
          initial={shouldAnimate ? { pathLength: 0 } : false}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.85, delay: 0.2 }}
        />
      </svg>
    ),
  },
];

const SAFETY_TIPS = [
  'Jangan pernah mentransfer uang (biaya vaksin, ongkir, atau DP) sebelum bertemu langsung dengan hewan dan pengirim.',
  'Pilih tempat temu di area publik atau klinik hewan terdekat saat proses serah terima.',
  'Pastikan kesiapan waktu, ruang, dan biaya perawatan jangka panjang sebelum mengadopsi.',
  'Laporkan postingan yang mencurigakan lewat tombol “Laporkan postingan” agar cepat ditangani komunitas.',
];

export default function About() {
  const prefersReduced = useReducedMotion();

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-12 md:px-8 md:py-20">
      <section className="border-b pb-12 md:pb-16" style={{ borderColor: 'var(--line)' }}>
        <p className="font-mono-meta text-[11px] uppercase tracking-[0.14em]" style={{ color: 'var(--signal)' }}>
          Tentang {APP_CONFIG.brandName}
        </p>
        <h1
          className="mt-3 max-w-4xl font-display text-[clamp(2.4rem,6vw,5.2rem)] font-semibold leading-[0.96] tracking-[-0.04em]"
          style={{ textWrap: 'balance' }}
        >
          Satu papan cepat agar tidak ada lagi{' '}
          <span className="font-serif-editorial italic font-normal" style={{ color: 'var(--signal)' }}>
            kabar darurat
          </span>{' '}
          yang tenggelam di linimasa.
        </h1>
        <p className="mt-6 max-w-2xl text-base leading-relaxed md:text-lg" style={{ color: 'var(--ink-muted)' }}>
          {APP_CONFIG.brandName} dibangun sebagai ruang publik sederhana tanpa hambatan akun.
          Siapa pun yang menemukan kucing atau anjing terlantar dapat langsung membagikan lokasi dan
          kontak dalam hitungan detik.
        </p>
      </section>

      {/* 3 Steps */}
      <section className="py-12 md:py-16" aria-labelledby="how-it-works">
        <h2 id="how-it-works" className="mb-8 font-mono-meta text-xs uppercase tracking-[0.14em]" style={{ color: 'var(--ink-subtle)' }}>
          Cara kerja dalam 3 langkah
        </h2>
        <div className="grid gap-6 md:grid-cols-3">
          {STEPS.map((step) => (
            <div
              key={step.num}
              className="crop-frame flex flex-col justify-between gap-8 border p-6"
              style={{ borderColor: 'var(--line)', backgroundColor: 'var(--surface)' }}
            >
              <CropMarks />
              <div className="flex items-start justify-between gap-4">
                <span className="font-display text-6xl font-bold leading-none tracking-[-0.05em]" style={{ color: 'var(--signal)' }}>
                  {step.num}
                </span>
                {step.svg(!prefersReduced)}
              </div>
              <div>
                <h3 className="font-display text-xl font-semibold tracking-[-0.02em]">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                  {step.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Rules & Safety */}
      <section className="grid gap-8 border-t pt-12 md:grid-cols-12 md:pt-16" style={{ borderColor: 'var(--line)' }}>
        <div className="md:col-span-5">
          <p className="font-mono-meta text-[11px] uppercase tracking-[0.14em]" style={{ color: 'var(--urgent)' }}>
            Aturan Utama
          </p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-[-0.03em]">
            Dilarang keras memperjualbelikan hewan.
          </h2>
          <p className="mt-3 text-sm leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
            {APP_CONFIG.brandName} hanya untuk adopsi gratis/bertanggung jawab, foster sementara,
            dan penyelamatan darurat. Postingan yang terindikasi jual-beli atau penipuan dapat
            dilaporkan dan disembunyikan otomatis oleh komunitas.
          </p>
          <Link
            to="/posting"
            className="mt-6 inline-flex min-h-[48px] items-center px-6 text-sm font-semibold"
            style={{ backgroundColor: 'var(--signal)', color: 'var(--signal-ink)' }}
          >
            Buat postingan sekarang
          </Link>
        </div>

        <div className="md:col-span-7">
          <p className="mb-4 font-mono-meta text-[11px] uppercase tracking-[0.14em]" style={{ color: 'var(--ink-subtle)' }}>
            Tips keselamatan adopsi
          </p>
          <ul className="divide-y border" style={{ borderColor: 'var(--line)' }}>
            {SAFETY_TIPS.map((tip, idx) => (
              <li
                key={idx}
                className="flex gap-4 p-4 text-sm leading-relaxed md:p-5"
                style={{ borderColor: 'var(--line)', backgroundColor: 'var(--surface)' }}
              >
                <span className="font-mono-meta text-xs font-medium shrink-0" style={{ color: 'var(--signal)' }}>
                  0{idx + 1}
                </span>
                <span style={{ color: 'var(--ink-muted)' }}>{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
