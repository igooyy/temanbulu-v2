import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { triggerHaptic } from '../../lib/clientState.js';
import { triggerPawRain } from '../ui/PawConfetti.jsx';

export function EasterEggListener() {
  const bufferRef = useRef('');

  useEffect(() => {
    const onKeyDown = (event) => {
      const target = event.target;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key.length !== 1) return;

      bufferRef.current = (bufferRef.current + event.key.toLowerCase()).slice(-8);

      if (bufferRef.current.endsWith('meow')) {
        bufferRef.current = '';
        triggerHaptic([12, 24, 12]);
        triggerPawRain('meow');
        toast('Meong! Hujan tapak kucing aktif.');
      } else if (bufferRef.current.endsWith('guguk')) {
        bufferRef.current = '';
        triggerHaptic([12, 24, 12]);
        triggerPawRain('guguk');
        toast('Guk guk! Hujan tapak anjing aktif.');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return null;
}
