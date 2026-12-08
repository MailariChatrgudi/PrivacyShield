// components/three/HeroScene.jsx
// Lazy-loads NetworkOrb, pauses rendering off-screen via IntersectionObserver,
// and falls back cleanly to NetworkOrbFallback on low-power, mobile, or reduced motion.

import { Component, Suspense, lazy, useEffect, useRef, useState } from 'react';
import useIsLowPower from './useIsLowPower.js';
import NetworkOrbFallback from './NetworkOrbFallback.jsx';

const NetworkOrb = lazy(() => import('./NetworkOrb.jsx'));

class CanvasErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export default function HeroScene({ scrollProgressRef }) {
  const lowPower = useIsLowPower();
  const containerRef = useRef(null);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  if (lowPower) {
    return (
      <div ref={containerRef} className="absolute inset-0">
        <NetworkOrbFallback />
      </div>
    );
  }

  return (
    <div ref={containerRef} className="absolute inset-0">
      <CanvasErrorBoundary fallback={<NetworkOrbFallback />}>
        <Suspense fallback={<NetworkOrbFallback />}>
          <NetworkOrb inView={inView} scrollProgressRef={scrollProgressRef} />
        </Suspense>
      </CanvasErrorBoundary>
    </div>
  );
}
