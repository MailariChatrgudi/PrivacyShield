---
name: immersive-frontend
description: Use when building the public marketing site, hero, scroll animations, 3D scenes or the visual design system of ExposureGuard. Defines the stack, motion rules, 3D rules and performance budgets.
---
# Immersive frontend skill
Read `docs/07-DESIGN.md` first; it is the source of truth for tokens, pages and scenes.
- Libraries: `tailwindcss`, `motion` (React animations), `gsap` + `ScrollTrigger`, `lenis` (smooth scroll), `three` + `@react-three/fiber` + `@react-three/drei` (+ `@react-three/postprocessing` optional), `lucide-react`.
- Check peer dependencies: `@react-three/fiber` v8 pairs with React 18, v9 with React 19. Install the one matching the project's React.
- Build a section only after its content (copy) exists in `docs/07-DESIGN.md`. Do not invent statistics; any illustrative number must be labelled "illustration".
- Motion: durations 200-700ms, easing `cubic-bezier(0.2, 0.8, 0.2, 1)`. Animate transform/opacity only. One hero moment per screen; avoid animating everything.
- 3D: lazy-load the canvas, clamp `dpr` to [1, 1.75], <= 300 instanced objects on desktop and <= 120 on mobile, pause rendering when off-screen, provide a static poster fallback and honour `prefers-reduced-motion`.
- Budgets: LCP < 2.5 s on a mid laptop, no layout shift from animation, 3D chunk < 600 KB gzip if possible.
- Verify visually at 1440px, 768px and 390px widths, and with reduced motion enabled. Report what you actually saw.
- Take inspiration from galleries (Awwwards, Godly, Siteinspire, Land-book, Lapa Ninja, Dribbble); copy **ideas and patterns, never layouts, assets or text**.
