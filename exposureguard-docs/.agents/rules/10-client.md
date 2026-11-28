---
trigger: glob
globs: client/**
description: Frontend conventions for the React client
---
- Vite + React (JSX) + Tailwind. Follow `docs/07-DESIGN.md` tokens exactly; no random colours/fonts.
- Folders: `pages/public`, `pages/app`, `pages/admin`, `components/ui|layout|motion|three`, `lib/api.js`, `hooks`.
- All HTTP goes through `lib/api.js` (Axios instance, adds JWT, unwraps the response envelope).
- Every animation respects `prefers-reduced-motion`. 3D is lazy-loaded and has a static fallback.
- Every screen needs loading, empty and error states. Forms validate client-side AND rely on server validation.
- Accessibility: semantic HTML, labels on inputs, visible focus, contrast >= 4.5:1.
- Never display unmasked identifiers.
