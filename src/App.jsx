import { MotionConfig } from 'motion/react';
import { lazy, Suspense, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { Toaster } from 'sonner';
import { useAccent } from './hooks/useAccent.js';
import { useTheme } from './hooks/useTheme.js';
import { CustomCursor } from './components/features/CustomCursor.jsx';
import { EasterEggListener } from './components/features/EasterEggListener.jsx';
import { Footer } from './components/features/Footer.jsx';
import { Header } from './components/features/Header.jsx';
import { Loader } from './components/features/Loader.jsx';
import { PawRainOverlay } from './components/ui/PawConfetti.jsx';
import Home from './pages/Home.jsx';
import Detail from './pages/Detail.jsx';
import Post from './pages/Post.jsx';
import NotFound from './pages/NotFound.jsx';

const About = lazy(() => import('./pages/About.jsx'));

function ScrollHashManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const targetId = hash.replace('#', '');
      const timer = window.setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 120);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [hash, pathname]);

  return null;
}

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const { accent, setAccent, palettes } = useAccent();

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="relative flex min-h-screen flex-col"
        style={{ backgroundColor: 'var(--bg)', color: 'var(--ink)' }}
      >
        <div className="editorial-grain" aria-hidden="true" />
        <Loader />
        <CustomCursor />
        <EasterEggListener />
        <PawRainOverlay />
        <ScrollHashManager />

        <Header theme={theme} onToggleTheme={toggleTheme} />

        <div className="flex-1">
          <Routes>
            <Route
              path="/"
              element={
                <Home
                  accent={accent}
                  palettes={palettes}
                  onSelectAccent={setAccent}
                />
              }
            />
            <Route path="/hewan/:id" element={<Detail />} />
            <Route path="/posting" element={<Post />} />
            <Route
              path="/tentang"
              element={
                <Suspense
                  fallback={
                    <main className="mx-auto max-w-[1440px] px-4 py-24 text-center font-mono-meta text-xs uppercase tracking-[0.12em]">
                      Memuat halaman...
                    </main>
                  }
                >
                  <About />
                </Suspense>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </div>

        <Footer theme={theme} onToggleTheme={toggleTheme} />

        <Toaster
          theme={theme}
          position="bottom-center"
          toastOptions={{
            style: {
              background: 'var(--surface-elevated)',
              color: 'var(--ink)',
              border: '1px solid var(--line-strong)',
              borderRadius: '0px',
              fontFamily: 'var(--font-display)',
            },
          }}
        />
      </div>
    </MotionConfig>
  );
}
