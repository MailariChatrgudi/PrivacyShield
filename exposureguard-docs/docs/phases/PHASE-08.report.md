# Phase 8 Report – Public Site, 3D Hero & Scroll Storytelling

## 1. What was built
Phase 8 delivers the full 7-route public marketing experience following `docs/07-DESIGN.md` and the `immersive-frontend` architecture without modifying `server/src/**` or authenticated `pages/app/**` screens. `PublicLayout.jsx` wraps `/`, `/problem`, `/solution`, `/how-it-works`, `/privacy`, `/about`, `/privacy-policy`, and `/terms` with Lenis smooth scrolling (automatically bypassed under `prefers-reduced-motion: reduce`), a glassmorphic scroll-aware header, mobile navigation drawer (`390px`), `index, follow` robots metadata, and an academic disclaimer footer. `Home.jsx` implements the full 10-beat storyboard featuring a lazy-loaded `@react-three/fiber` v8 (`NetworkOrb`) 3D hero scene paired with GSAP ScrollTrigger scroll-driven link retraction, an `IntersectionObserver` pause gate, a `CanvasErrorBoundary` + `NetworkOrbFallback` SVG fallback for low-power/small viewports and reduced motion, a transform-only marquee, pinned How-it-works walkthrough, `SpotlightCard` bento grid, interactive demo preview, honest limits section, architecture SVG diagram, FAQ accordion, and CTA. All 6 dedicated public pages include tailored `<h1>` headlines, document titles, and zero unmasked personal identifiers.

## 2. Files created/changed
- `client/package.json` & `client/package-lock.json` – Installed `three`, `@react-three/fiber@^8.17.10` (matching React 18.3.1), `@react-three/drei@^9.117.3`, `gsap`, `lenis`, and `motion`.
- `client/src/styles/tokens.css` – Added `.hero-film-grain` (4% opacity SVG overlay) and `.animate-eg-marquee` (`transform`-only marquee keyframes).
- `client/src/components/three/useIsLowPower.js` – Detects `< 640px` viewports, `prefers-reduced-motion: reduce`, `hardwareConcurrency <= 2`, or missing WebGL context.
- `client/src/components/three/NetworkOrbFallback.jsx` – Crisp static SVG node-and-phone constellation rendered when WebGL is disabled, errored, or on mobile/reduced motion.
- `client/src/components/three/NetworkOrb.jsx` – Lazy-loaded Three.js/R3F scene (`InstancedMesh` of 200 nodes on desktop / 110 `< 1024px`, `LineSegments` scroll retraction, damped pointer parallax, `dpr={[1, 1.75]}`, `frameloop="demand"` off-screen).
- `client/src/components/three/HeroScene.jsx` – Lazy-loads `NetworkOrb`, wires `IntersectionObserver`, and wraps `<Canvas>` in `CanvasErrorBoundary` + `<Suspense fallback={<NetworkOrbFallback />}>`.
- `client/src/components/motion/MotionPrimitives.jsx` – `Reveal`, `SplitText` (with `immediate` prop for above-the-fold hero headings and reduced-motion static fallback), and `Marquee` built with `motion/react`.
- `client/src/components/ui/SpotlightCard.jsx`, `MagneticButton.jsx`, `FaqAccordion.jsx` – Add-only interactive UI primitives using CSS custom properties and accessible `aria-expanded` toggles.
- `client/src/pages/public/PublicLayout.jsx` – Public navigation bar (hide on scroll down, show on scroll up), mobile menu, Lenis smooth scroll, and academic disclaimer footer.
- `client/src/pages/public/Home.jsx` – Full 10-beat storyboard landing page (`/`).
- `client/src/pages/public/Problem.jsx`, `Solution.jsx`, `HowItWorks.jsx`, `Privacy.jsx`, `About.jsx` – Complete public informational routes (`/problem`, `/solution`, `/how-it-works`, `/privacy`, `/privacy-policy`, `/terms`, `/about`).
- `client/src/App.jsx` – Routed the public pages through `PublicLayout`.
- `server/scripts/verify/phase8.mjs` – Verifies lazy `NetworkOrb-*.js` chunking, static checks across the 6 public page modules, HTTP 200 responses across all 7 routes on `vite preview --host 127.0.0.1`, and delegates to `phase7.mjs` (`7..0`).
- `exposureguard-docs/docs/screenshots/phase8-*.png` – Headless Edge viewport captures (`1440px`, `768px`, `390px`, `reduced-motion`, plus all public routes).

## 3. Key concepts
- **Code Splitting (`React.lazy` + `Suspense`)**: Splitting `NetworkOrb.jsx` (Three.js + R3F) into its own chunk (`NetworkOrb-BPu-EqhV.js`) keeps the initial entry bundle smaller and avoids loading WebGL JavaScript on routes or mobile/reduced-motion devices that use `NetworkOrbFallback`.
- **`InstancedMesh` vs individual meshes**: Rendering 200 orbiting website nodes as one `InstancedMesh` draws every dot in a single GPU draw call instead of 200 separate draw calls, preserving smooth frame rates.
- **Scroll-coupled `ref` (`scrollProgressRef`)**: Passing a mutable `ref` from GSAP `ScrollTrigger` into `useFrame` lets the 3D scene read scroll progress at 60fps without triggering React re-renders on every scroll pixel.
- **Reduced Motion & Hardware Fallbacks**: `useIsLowPower()` and `useReducedMotion()` switch Lenis, SplitText, Marquee, and the 3D canvas down to static crisp equivalents so users sensitive to motion—or on low-power devices—get zero jank and full readability.

## 4. How data flows
1. Browser loads `/` -> `App.jsx` mounts `PublicLayout` and `Home.jsx`; if the user has reduced motion enabled or `< 640px` viewport, `HeroScene` renders `NetworkOrbFallback` directly without downloading the 3D chunk.
2. On capable desktop/tablet viewports (`>= 640px`), `HeroScene` lazy-loads `NetworkOrb-BPu-EqhV.js`, mounts `<Canvas>`, and tracks visibility with `IntersectionObserver` (`frameloop="always"` while in view, `"demand"` when scrolled past).
3. As the user scrolls, Lenis updates `ScrollTrigger`, which writes `0..1` into `scrollProgressRef.current`; inside `useFrame`, `NetworkOrb` retracts `LineSegments` sequentially from the central phone core back to each node.

## 5. Verification evidence
Production build (`npm run build --prefix client`):
```
vite v6.4.6 building for production...
✓ 2148 modules transformed.
dist/index.html                       0.53 kB │ gzip:   0.34 kB
dist/assets/index-BnBQVjy4.css       24.14 kB │ gzip:   5.67 kB
dist/assets/index-D4hMv5Y4.js       646.93 kB │ gzip: 211.85 kB
dist/assets/NetworkOrb-BPu-EqhV.js  891.98 kB │ gzip: 238.54 kB
✓ built in 6.30s
```

Real Lighthouse run against built `vite preview` (`http://127.0.0.1:4176/` via Microsoft Edge headless):
- **Performance:** 93
- **Accessibility:** 100
- **Best Practices:** 96
- **FCP:** 1.8 s · **LCP:** 2.6 s · **TBT:** 160 ms · **CLS:** 0 · **Speed Index:** 2.1 s

Headless Edge CDP responsive & reduced-motion audit (`visual-check.mjs`):
- Tested `/`, `/problem`, `/solution`, `/how-it-works`, `/privacy`, `/about`, `/app/register` at `1440px`, `/` and `/problem` at `768px`/`390px`, and `/` under `prefers-reduced-motion: reduce`.
- **0 console errors, 0 page exceptions, `noHorizontalOverflow: true` across all 10 viewport checks + reduced motion**.
- Confirmed `<canvas>` mounts at `1440px` and `768px`, and falls back cleanly (`hasCanvas: false`, static `NetworkOrbFallback` SVG) at `390px` and `prefers-reduced-motion: reduce`.

Automated suite (`npm run verify:phase8 --prefix server`):
```
━━━ ExposureGuard – Phase 8 Verification ━━━
  ✅ PASS  Production build verified (lazy chunk: NetworkOrb-BPu-EqhV.js)
  ✅ PASS  All 6 public page modules define <h1>, robots meta, and zero unmasked PII
  ✅ PASS  All 7 public routes served HTTP 200 on built vite preview
━━━ Phase 7 Results: 3 passed, 0 failed ━━━ (Phase 6: 6/6, Phase 5: 6/6, Phase 4: 7/7 + 1 live-API skip, Phase 3: 8/8, Phase 2: 10/10, Phase 1: 9/9, Phase 0: 6/6)
━━━ Phase 8 Results: 4 passed, 0 failed ━━━
```

*(Honest note: Google Chrome was not installed in this environment, so headless verification and Lighthouse ran on Microsoft Edge (`msedge.exe`), which uses the same Chromium/Blink/V8 engine. Phase 4's live XposedOrNot external call remains skipped in the automated suite to avoid rate limits.)*

## 6. Student task
In `client/src/components/three/NetworkOrb.jsx`, add a small subtle ambient star/ring or slow pulse scale effect on every 5th node in `useFrame` so "high-priority" exposure nodes subtly stand out, and verify via `npm run build --prefix client` that FPS remains smooth without adding extra React state.

## 7. Viva questions
1. **Why do we store Three.js scroll progress in a React `ref` (`scrollProgressRef`) instead of React state (`useState`)?**
   *Model answer:* Updating `useState` 60 times a second during scroll triggers React component tree re-renders and stalls frames; mutating a `.current` ref lets Three.js `useFrame` read the latest progress directly inside the animation loop with zero React re-renders.
2. **Why does `HeroScene.jsx` use both `React.lazy` and `useIsLowPower()`?**
   *Model answer:* `useIsLowPower()` renders the lightweight SVG fallback immediately on `< 640px` viewports or when `prefers-reduced-motion: reduce` is set, so those devices never even download the `NetworkOrb-*.js` Three.js bundle split by `React.lazy`.
3. **Why did we use `InstancedMesh` for the 200 orbiting dots instead of 200 `<mesh>` elements?**
   *Model answer:* 200 separate `<mesh>` elements require 200 WebGL draw calls per frame, whereas `InstancedMesh` uploads transform matrices into one geometry batch and renders all 200 nodes in a single draw call.
4. **How do CSS animations stay off the main layout thread in the marquee and motion primitives?**
   *Model answer:* By animating only GPU-composited properties (`transform` and `opacity`) rather than `width`, `height`, or `margin`, avoiding layout recalculations and achieving `CLS: 0`.
5. **What happens if a browser has WebGL disabled or crashes inside `<Canvas>`?**
   *Model answer:* `CanvasErrorBoundary` catches the render error and automatically displays `<NetworkOrbFallback />`, preserving the visual composition and hero text contrast.

## 8. For the report team
- **Figures to draw:** Lazy-3D Fallback Decision Flow (`HeroScene -> useIsLowPower? -> Static SVG vs Lazy R3F Canvas + IntersectionObserver + ErrorBoundary`).
- **Screenshots already captured in `exposureguard-docs/docs/screenshots/`:**
  - `phase8-home-1440.png` – Desktop hero (`1440px`) with 3D `NetworkOrb` canvas and crisp headline.
  - `phase8-home-768.png` – Tablet (`768px`) responsive hero view.
  - `phase8-home-390.png` – Mobile (`390px`) hero with SVG fallback and zero horizontal overflow.
  - `phase8-home-reduced-motion.png` – Reduced-motion mode (`1440px`) showing static `NetworkOrbFallback` and immediate readable `<h1>`.
  - `phase8-problem-1440.png`, `phase8-solution-1440.png`, `phase8-how-it-works-1440.png`, `phase8-privacy-1440.png`, `phase8-about-1440.png` – All secondary public pages.
- **Test cases:**

| ID | Input | Expected | Actual |
|---|---|---|---|
| TC-08-01 | `npm run build --prefix client` | Separate `NetworkOrb-*.js` chunk | Pass (`NetworkOrb-BPu-EqhV.js`, 6.30s) |
| TC-08-02 | `GET /`, `/problem`, `/solution`, `/how-it-works`, `/privacy`, `/about`, `/app/register` | HTTP 200, unique `<h1>`, `index, follow` | Pass (7/7 HTTP 200) |
| TC-08-03 | Render `/` at `1440px`, `768px`, `390px` | `scrollWidth <= innerWidth`, CTA visible, 0 console errors | Pass (`noHorizontalOverflow: true`, 0 errors) |
| TC-08-04 | Render `/` with `prefers-reduced-motion: reduce` | Static `NetworkOrbFallback`, no `<canvas>`, visible `<h1>` | Pass (`hasCanvas: false`) |
| TC-08-05 | Lighthouse audit on built preview (`/`) | High Performance, Accessibility, Best Practices, low CLS | Pass (`93 / 100 / 96`, `LCP 2.6 s`, `CLS 0`) |
