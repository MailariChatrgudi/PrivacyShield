// components/three/useIsLowPower.js
// Detects reduced-motion preference, low-power devices, small viewports, or missing WebGL
// so the 3D NetworkOrb automatically falls back to a crisp SVG illustration.

import { useEffect, useState } from 'react';

function hasWebGL() {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

export default function useIsLowPower() {
  const [lowPower, setLowPower] = useState(false);

  useEffect(() => {
    const check = () => {
      const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const smallScreen = window.innerWidth < 640;
      const lowCores =
        typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 2;
      const lowMem = typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 2;
      setLowPower(Boolean(reducedMotion || smallScreen || lowCores || lowMem || !hasWebGL()));
    };

    check();
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    mq?.addEventListener?.('change', check);
    window.addEventListener('resize', check);
    return () => {
      mq?.removeEventListener?.('change', check);
      window.removeEventListener('resize', check);
    };
  }, []);

  return lowPower;
}
