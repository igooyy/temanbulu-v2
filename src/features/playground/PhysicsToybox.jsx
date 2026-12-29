import { Plus, RotateCcw, Shuffle, Compass } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useIsMobile } from '../../hooks/useIsMobile.js';
import { triggerHaptic } from '../../lib/clientState.js';
import { CropMarks } from '../../components/ui/CropMarks.jsx';

const LETTERS = ['T', 'E', 'M', 'A', 'N', 'B', 'U', 'L', 'U'];
const ICON_KINDS = ['paw', 'heart', 'bone', 'yarn'];

function drawPaw(ctx, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(-r * 0.42, -r * 0.25, r * 0.2, 0, Math.PI * 2);
  ctx.arc(-r * 0.14, -r * 0.48, r * 0.2, 0, Math.PI * 2);
  ctx.arc(r * 0.18, -r * 0.45, r * 0.19, 0, Math.PI * 2);
  ctx.arc(r * 0.45, -r * 0.2, r * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, r * 0.16, r * 0.48, r * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawHeart(ctx, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, r * 0.48);
  ctx.bezierCurveTo(-r * 0.65, r * 0.08, -r * 0.68, -r * 0.45, -r * 0.28, -r * 0.45);
  ctx.bezierCurveTo(-r * 0.06, -r * 0.45, 0, -r * 0.22, 0, -r * 0.14);
  ctx.bezierCurveTo(0, -r * 0.22, r * 0.06, -r * 0.45, r * 0.28, -r * 0.45);
  ctx.bezierCurveTo(r * 0.68, -r * 0.45, r * 0.65, r * 0.08, 0, r * 0.48);
  ctx.fill();
}

function drawBone(ctx, r, color) {
  ctx.fillStyle = color;
  const w = r * 0.62;
  const h = r * 0.22;
  ctx.fillRect(-w, -h, w * 2, h * 2);
  const knob = r * 0.22;
  [
    [-w, -h * 0.8],
    [-w, h * 0.8],
    [w, -h * 0.8],
    [w, h * 0.8],
  ].forEach(([cx, cy]) => {
    ctx.beginPath();
    ctx.arc(cx, cy, knob, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawYarn(ctx, r, color, strokeColor) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(-r * 0.08, -r * 0.06, r * 0.45, -0.5, 2.2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(r * 0.12, r * 0.1, r * 0.4, 2.5, 5.4);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(r * 0.35, r * 0.42);
  ctx.quadraticCurveTo(r * 0.65, r * 0.58, r * 0.72, r * 0.3);
  ctx.stroke();
}

function readThemePalette() {
  const styles = getComputedStyle(document.documentElement);
  return {
    bg: styles.getPropertyValue('--bg').trim() || '#0e1013',
    surface: styles.getPropertyValue('--surface').trim() || '#15181d',
    ink: styles.getPropertyValue('--ink').trim() || '#f4f1ea',
    line: styles.getPropertyValue('--line-strong').trim() || 'rgba(244,241,234,0.2)',
    signal: styles.getPropertyValue('--signal').trim() || '#f97316',
    signalInk: styles.getPropertyValue('--signal-ink').trim() || '#0e1013',
  };
}

export function PhysicsToybox({ accentHex }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const matterRef = useRef(null);
  const bodiesMetaRef = useRef(new Map());
  const isVisibleRef = useRef(false);
  const paletteRef = useRef(null);

  const isMobile = useIsMobile();
  const maxBodies = isMobile ? 35 : 46;

  const [inViewEver, setInViewEver] = useState(false);
  const [ready, setReady] = useState(false);
  const [count, setCount] = useState(0);
  const [tiltEnabled, setTiltEnabled] = useState(false);
  const [tiltSupported, setTiltSupported] = useState(false);

  useEffect(() => {
    setTiltSupported(typeof window !== 'undefined' && 'DeviceOrientationEvent' in window);
  }, []);

  useEffect(() => {
    paletteRef.current = readThemePalette();
  }, [accentHex]);

  const spawnBody = useCallback(
    (x, y, forcedMeta) => {
      const Matter = matterRef.current;
      const engine = engineRef.current;
      const container = containerRef.current;
      if (!Matter || !engine || !container) return;

      const existingCount = bodiesMetaRef.current.size;
      if (existingCount >= maxBodies) {
        const firstId = bodiesMetaRef.current.keys().next().value;
        const oldBody = engine.world.bodies.find((b) => b.id === firstId);
        if (oldBody) {
          Matter.World.remove(engine.world, oldBody);
          bodiesMetaRef.current.delete(firstId);
        }
      }

      const width = container.clientWidth || 640;
      const px = typeof x === 'number' ? x : 60 + Math.random() * Math.max(80, width - 120);
      const py = typeof y === 'number' ? y : 24 + Math.random() * 44;

      const meta =
        forcedMeta ||
        (Math.random() < 0.55
          ? {
              kind: 'icon',
              icon: ICON_KINDS[Math.floor(Math.random() * ICON_KINDS.length)],
              tone: Math.random() < 0.52 ? 'signal' : 'ink',
            }
          : {
              kind: 'letter',
              letter: LETTERS[Math.floor(Math.random() * LETTERS.length)],
              tone: Math.random() < 0.4 ? 'signal' : 'surface',
            });

      const baseSize = isMobile ? 22 : 28;
      let body;

      if (meta.kind === 'letter') {
        const s = baseSize * 1.9;
        body = Matter.Bodies.rectangle(px, py, s, s, {
          restitution: 0.45,
          friction: 0.35,
          density: 0.0022,
          chamfer: { radius: 4 },
        });
      } else {
        body = Matter.Bodies.circle(px, py, baseSize * 1.05, {
          restitution: 0.58,
          friction: 0.28,
          density: 0.002,
        });
      }

      Matter.Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.15);
      Matter.World.add(engine.world, body);
      bodiesMetaRef.current.set(body.id, { ...meta, radius: baseSize * 1.05 });
      setCount(bodiesMetaRef.current.size);
    },
    [isMobile, maxBodies]
  );

  const populateInitial = useCallback(() => {
    const container = containerRef.current;
    const width = container?.clientWidth || 680;
    const cols = isMobile ? 5 : 9;

    LETTERS.slice(0, isMobile ? 6 : 9).forEach((letter, idx) => {
      const col = idx % cols;
      const spacing = (width - 80) / Math.max(1, cols);
      spawnBody(44 + col * spacing + spacing * 0.5, 40 + Math.floor(idx / cols) * 64, {
        kind: 'letter',
        letter,
        tone: idx === 0 || idx === 5 ? 'signal' : 'surface',
      });
    });

    const iconCount = isMobile ? 8 : 14;
    for (let i = 0; i < iconCount; i += 1) {
      spawnBody(
        56 + Math.random() * Math.max(100, width - 112),
        10 + Math.random() * 90,
        {
          kind: 'icon',
          icon: ICON_KINDS[i % ICON_KINDS.length],
          tone: i % 2 === 0 ? 'signal' : 'ink',
        }
      );
    }
  }, [isMobile, spawnBody]);

  // IntersectionObserver triggers lazy dynamic import of matter-js
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisibleRef.current = entry.isIntersecting;
        if (entry.isIntersecting) {
          setInViewEver(true);
        }
      },
      { rootMargin: '180px 0px', threshold: 0.05 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!inViewEver) return undefined;
    let cancelled = false;
    let rafId = null;
    let cleanupFns = [];

    const setup = async () => {
      const MatterModule = await import('matter-js');
      const Matter = MatterModule.default || MatterModule;
      if (cancelled || !containerRef.current || !canvasRef.current) return;

      matterRef.current = Matter;
      paletteRef.current = readThemePalette();

      const container = containerRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      let width = container.clientWidth || 640;
      let height = container.clientHeight || 420;

      const resizeCanvas = () => {
        width = container.clientWidth || 640;
        height = container.clientHeight || 420;
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      resizeCanvas();

      const engine = Matter.Engine.create({
        gravity: { x: 0, y: 1.05 },
      });
      engineRef.current = engine;
      bodiesMetaRef.current.clear();

      const wallThick = 80;
      const createWalls = () => [
        Matter.Bodies.rectangle(width / 2, height + wallThick / 2, width + 160, wallThick, {
          isStatic: true,
        }),
        Matter.Bodies.rectangle(-wallThick / 2, height / 2, wallThick, height * 3, {
          isStatic: true,
        }),
        Matter.Bodies.rectangle(width + wallThick / 2, height / 2, wallThick, height * 3, {
          isStatic: true,
        }),
      ];
      let walls = createWalls();
      Matter.World.add(engine.world, walls);

      const mouse = Matter.Mouse.create(canvas);
      mouse.pixelRatio = 1;
      const mouseConstraint = Matter.MouseConstraint.create(engine, {
        mouse,
        constraint: {
          stiffness: 0.22,
          render: { visible: false },
        },
      });
      Matter.World.add(engine.world, mouseConstraint);

      // Allow vertical page scroll when not dragging a body
      mouse.element.removeEventListener('mousewheel', mouse.mousewheel);
      mouse.element.removeEventListener('DOMMouseScroll', mouse.mousewheel);

      const handleResize = () => {
        resizeCanvas();
        Matter.World.remove(engine.world, walls);
        walls = createWalls();
        Matter.World.add(engine.world, walls);
      };
      window.addEventListener('resize', handleResize);

      populateInitial();
      setReady(true);

      let lastTime = performance.now();
      const renderLoop = (now) => {
        rafId = requestAnimationFrame(renderLoop);
        if (!isVisibleRef.current || document.hidden) {
          lastTime = now;
          return;
        }

        const delta = Math.min(32, Math.max(8, now - lastTime));
        lastTime = now;
        Matter.Engine.update(engine, delta);

        const p = paletteRef.current || readThemePalette();
        ctx.clearRect(0, 0, width, height);

        // Subtle grid dots
        ctx.fillStyle = p.line;
        for (let gx = 24; gx < width; gx += 44) {
          for (let gy = 24; gy < height; gy += 44) {
            ctx.fillRect(gx, gy, 1.5, 1.5);
          }
        }

        const bodies = engine.world.bodies;
        for (let i = 0; i < bodies.length; i += 1) {
          const body = bodies[i];
          if (body.isStatic) continue;
          const meta = bodiesMetaRef.current.get(body.id);
          if (!meta) continue;

          ctx.save();
          ctx.translate(body.position.x, body.position.y);
          ctx.rotate(body.angle);

          if (meta.kind === 'letter') {
            const s = meta.radius * 1.82;
            const bg =
              meta.tone === 'signal' ? p.signal : p.surface;
            const fg =
              meta.tone === 'signal' ? p.signalInk : p.ink;
            ctx.fillStyle = bg;
            ctx.strokeStyle = meta.tone === 'signal' ? p.signal : p.line;
            ctx.lineWidth = 1.25;
            ctx.fillRect(-s / 2, -s / 2, s, s);
            ctx.strokeRect(-s / 2, -s / 2, s, s);

            ctx.fillStyle = fg;
            ctx.font = `700 ${Math.round(s * 0.56)}px "Bricolage Grotesque", sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(meta.letter, 0, 2);
          } else {
            const r = meta.radius;
            const bg = meta.tone === 'signal' ? p.signal : p.ink;
            const fg = meta.tone === 'signal' ? p.signalInk : p.bg;

            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.fillStyle = p.surface;
            ctx.fill();
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = meta.tone === 'signal' ? p.signal : p.line;
            ctx.stroke();

            if (meta.icon === 'paw') drawPaw(ctx, r * 0.72, bg);
            else if (meta.icon === 'heart') drawHeart(ctx, r * 0.75, bg);
            else if (meta.icon === 'bone') drawBone(ctx, r * 0.72, bg);
            else drawYarn(ctx, r * 0.78, bg, fg);
          }

          ctx.restore();
        }
      };

      rafId = requestAnimationFrame(renderLoop);

      const handleThemeChange = () => {
        paletteRef.current = readThemePalette();
      };
      const observer = new MutationObserver(handleThemeChange);
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class', 'style'],
      });

      cleanupFns = [
        () => window.removeEventListener('resize', handleResize),
        () => observer.disconnect(),
        () => {
          if (rafId) cancelAnimationFrame(rafId);
        },
        () => {
          Matter.World.clear(engine.world, false);
          Matter.Engine.clear(engine);
        },
      ];
    };

    setup();

    return () => {
      cancelled = true;
      cleanupFns.forEach((fn) => fn());
    };
  }, [inViewEver, populateInitial]);

  // Mobile gyroscope tilt support
  useEffect(() => {
    if (!tiltEnabled || !engineRef.current) return undefined;

    const handleOrientation = (event) => {
      if (!engineRef.current || !isVisibleRef.current) return;
      const gamma = typeof event.gamma === 'number' ? event.gamma : 0;
      const beta = typeof event.beta === 'number' ? event.beta : 45;
      engineRef.current.gravity.x = Math.max(-1.2, Math.min(1.2, gamma / 35));
      engineRef.current.gravity.y = Math.max(0.25, Math.min(1.4, beta / 45));
    };

    window.addEventListener('deviceorientation', handleOrientation);
    return () => {
      window.removeEventListener('deviceorientation', handleOrientation);
      if (engineRef.current) {
        engineRef.current.gravity.x = 0;
        engineRef.current.gravity.y = 1.05;
      }
    };
  }, [tiltEnabled]);

  const handleToggleTilt = async () => {
    if (tiltEnabled) {
      setTiltEnabled(false);
      return;
    }
    try {
      if (
        typeof DeviceOrientationEvent !== 'undefined' &&
        typeof DeviceOrientationEvent.requestPermission === 'function'
      ) {
        const res = await DeviceOrientationEvent.requestPermission();
        if (res === 'granted') {
          setTiltEnabled(true);
        }
      } else {
        setTiltEnabled(true);
      }
    } catch {
      setTiltEnabled(false);
    }
  };

  const handleShuffle = () => {
    const Matter = matterRef.current;
    const engine = engineRef.current;
    if (!Matter || !engine) return;
    triggerHaptic(14);
    engine.world.bodies.forEach((body) => {
      if (body.isStatic) return;
      Matter.Body.applyForce(body, body.position, {
        x: (Math.random() - 0.5) * 0.14,
        y: -0.09 - Math.random() * 0.08,
      });
      Matter.Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.35);
    });
  };

  const handleReset = () => {
    const Matter = matterRef.current;
    const engine = engineRef.current;
    if (!Matter || !engine) return;
    triggerHaptic(12);
    const dynamicBodies = engine.world.bodies.filter((b) => !b.isStatic);
    dynamicBodies.forEach((b) => Matter.World.remove(engine.world, b));
    bodiesMetaRef.current.clear();
    populateInitial();
  };

  const handleCanvasDoubleOrTap = (event) => {
    if (!isMobile && event.detail < 2) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    triggerHaptic(8);
    spawnBody(event.clientX - rect.left, event.clientY - rect.top);
  };

  return (
    <div
      className="crop-frame flex flex-col border"
      style={{
        backgroundColor: 'var(--bg)',
        borderColor: 'var(--line)',
      }}
    >
      <CropMarks />
      <div
        className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 md:px-5"
        style={{ borderColor: 'var(--line)' }}
      >
        <div>
          <p className="font-mono-meta text-[11px] uppercase tracking-[0.12em]" style={{ color: 'var(--ink-subtle)' }}>
            01 · Kotak Fisika Interaktif
          </p>
          <p className="text-sm font-medium">
            Seret, lempar, atau ketuk dua kali untuk menjatuhkan bentuk.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-meta text-[11px] mr-1" style={{ color: 'var(--ink-muted)' }}>
            {count}/{maxBodies}
          </span>
          {tiltSupported && isMobile && (
            <button
              type="button"
              onClick={handleToggleTilt}
              className="inline-flex min-h-[38px] items-center gap-1.5 border px-2.5 font-mono-meta text-[11px] transition-colors"
              style={{
                borderColor: tiltEnabled ? 'var(--signal)' : 'var(--line-strong)',
                color: tiltEnabled ? 'var(--signal)' : 'var(--ink)',
              }}
            >
              <Compass className="h-3.5 w-3.5" />
              {tiltEnabled ? 'Tilt Aktif' : 'Tilt'}
            </button>
          )}
          <button
            type="button"
            onClick={() => spawnBody()}
            className="inline-flex min-h-[38px] items-center gap-1.5 border px-3 font-mono-meta text-[11px] transition-colors hover:opacity-80"
            style={{ borderColor: 'var(--line-strong)' }}
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah
          </button>
          <button
            type="button"
            onClick={handleShuffle}
            className="inline-flex min-h-[38px] items-center gap-1.5 border px-3 font-mono-meta text-[11px] transition-colors hover:opacity-80"
            style={{ borderColor: 'var(--line-strong)' }}
          >
            <Shuffle className="h-3.5 w-3.5" />
            Acak
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex min-h-[38px] items-center gap-1.5 border px-3 font-mono-meta text-[11px] transition-colors hover:opacity-80"
            style={{ borderColor: 'var(--line-strong)' }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      <div
        ref={containerRef}
        data-cursor="seret"
        onClick={handleCanvasDoubleOrTap}
        className="relative h-[360px] w-full select-none overflow-hidden md:h-[440px]"
        style={{ backgroundColor: 'var(--bg)' }}
      >
        <canvas ref={canvasRef} className="block h-full w-full touch-pan-y" />
        {!ready && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="font-mono-meta text-xs uppercase tracking-[0.12em]" style={{ color: 'var(--ink-muted)' }}>
              Memuat simulasi fisika...
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
