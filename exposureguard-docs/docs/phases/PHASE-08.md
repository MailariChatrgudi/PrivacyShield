# Phase 8 – Public immersive website

**Goal**: Impressive, fast, honest public site per `07-DESIGN.md`, including the 3D hero, scroll storytelling and skill-showcase architecture section. Use skill `immersive-frontend`.

## Build order (verify each step visually before the next)
1. Design system components (`components/ui`, `components/motion`) and global layout, nav, footer, smooth scroll (Lenis) with reduced-motion switch.
2. Home sections in storyboard order: Hero (static first) -> marquee -> problem teaser -> pinned How-it-works -> bento -> dashboard preview -> limits -> built-with -> FAQ -> CTA.
3. 3D `NetworkOrb` + scroll progress link + `useIsLowPower` fallback.
4. Other pages: Problem, Solution, How it works, Privacy, About.
5. Performance pass: lazy-load 3D and heavy libs, optimise fonts, check bundle sizes.
6. Link CTAs to `/app/register`.

## Verification (manual + scripted)
- Script `verify/phase8.mjs`: fetch the built client (`npm run build` + `vite preview`) and check every public route returns 200 and contains its `<h1>`; check no route references unmasked data; check `robots` and title tags exist.
- Manual at 1440 / 768 / 390 px: no horizontal scroll, text readable, CTA visible.
- Manual with OS "reduce motion" on: hero is static, no pinned scrubbing, site fully usable.
- Manual with 3D blocked/low power: fallback shows.
- Keyboard-only walk through nav and CTA.
- Lighthouse run in Chrome DevTools on `/`: record real Performance and Accessibility scores in the report (target Perf >= 80, A11y >= 90; if lower, list what you changed or why).
- Console has no errors or warnings about missing keys/props.
- Copy audit: no claim that data is deleted/guaranteed; illustrative numbers are labelled; limits section present.

## Acceptance checklist
- [ ] All 7 public routes complete with content from design doc
- [ ] 3D hero runs smoothly (report FPS impression honestly) and has a fallback
- [ ] Reduced-motion and mobile modes verified
- [ ] Screenshots saved: `docs/screenshots/phase8-*.png` (desktop + mobile, each page)
- [ ] `npm run verify:phase8` (+ regression) all PASS

## Student task
Add one new bento card and one new FAQ item with your own copy, matching the style.

## Viva prep
How does the 3D scene work (scene, camera, instanced mesh)? How did you keep it fast? What is ScrollTrigger? How do you support users who prefer reduced motion?
