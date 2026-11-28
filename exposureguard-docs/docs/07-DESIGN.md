# 07 – Design System and Immersive Public Site

Goal: a site that looks like a polished product studio made it, shows the developer's skill (motion, 3D, architecture clarity), and still stays honest and fast. **Dark, cinematic, precise.** The reel that inspired the idea used a minimal black-and-white "concept" style; we keep that clarity but add depth, light and motion.

## 1. Design principles
1. **Show the mechanism**: the site explains scanning -> consent -> removal visually, not with stock images.
2. **Calm, trustworthy, a little futuristic.** Privacy tool, not a hacker toy: no green-matrix clichés.
3. **One big moment per section.** Everything else is quiet.
4. **Honest copy.** A visible "What we cannot do" section. Illustrative numbers are labelled.
5. **Fast and accessible.** Reduced-motion and low-power fallbacks are mandatory.

## 2. Tokens (`client/src/styles/tokens.css`, mirrored in Tailwind theme)
```
--bg:        #07080C   (page)
--bg-raised: #0D1017   (cards)
--bg-glass:  rgba(255,255,255,0.04)
--line:      rgba(255,255,255,0.09)
--text:      #E9EDF5
--muted:     #8B94A7
--signal:    #7CF5C8   (safe / primary accent, mint)
--signal-2:  #5CC8FF   (info / links, cyan)
--alert:     #FF6B6B   (exposed / danger)
--warn:      #FFC857   (pending)
--ok:        #7CF5C8   (removed)
--radius: 16px   --radius-lg: 28px
--ease: cubic-bezier(0.2, 0.8, 0.2, 1)
```
Gradients: hero glow `radial-gradient(60% 50% at 50% 0%, rgba(92,200,255,.18), transparent)`; accent line `linear-gradient(90deg, var(--signal), var(--signal-2))`. Add subtle film grain (SVG noise, 4% opacity) on hero only.
Status colours: exposed = alert, pending = warn, removed = ok, not removable = muted with a lock icon. Never rely on colour alone: always icon + label.

## 3. Typography (Google Fonts, self-host if possible)
- Display: **Sora** 600/700, tight tracking (-0.02em), sizes `clamp(2.6rem, 7vw, 6.5rem)`.
- Body: **Inter** 400/500, 16-18px, line-height 1.6.
- Data/labels: **JetBrains Mono** 12-13px uppercase, letter-spacing .08em (the "DATA REMOVAL · CONCEPT · INDIA" label look).

## 4. Layout and components
- 12-col grid, max width 1200px, section padding `clamp(72px, 12vw, 160px)`.
- Components (`components/ui`): Button (primary glow, ghost), MagneticButton, Card (glass + 1px border + hover spotlight), Badge/StatusPill, Input, Checkbox (animated tick), Modal, Toast, Skeleton, Stat (animated counter), Stepper, Timeline.
- Motion helpers (`components/motion`): `Reveal` (fade-up on view), `SplitText` headline reveal, `Marquee`, `Parallax`, `PinnedSteps`.
- Three helpers (`components/three`): `HeroScene`, `NetworkOrb`, `ScanRing`, `useIsLowPower`.

## 5. Site map
Public: `/` Home | `/problem` | `/solution` | `/how-it-works` | `/privacy` (consent, data handling, limits) | `/about` (project, team, tech, architecture) | `/start` (CTA -> register).
App: `/app/login` `/app/register` `/app/consent` `/app` (dashboard) `/app/identifiers` `/app/scans/:id` `/app/requests` `/app/history`.
Admin: `/admin/sources` `/admin/requests`.

## 6. Home page storyboard (scroll story)
1. **Nav**: logo + links + "Start free scan". Glass blur, hides on scroll down, shows on scroll up.
2. **Hero** (3D): headline "Your number belongs to you." sub: "Find where your phone number and email are exposed. Ask for removal. Track every request." CTAs: *Start scan* / *See how it works*. Background = 3D **NetworkOrb**: a glowing phone-shaped node in the centre, ~200 small nodes (websites) orbiting and connected by thin lines; mouse parallax tilts the scene; on scroll, lines retract one by one (data being pulled back). Fallback: CSS/SVG animated network.
3. **Marquee strip** of spam-call lines in mono text: "Pre-approved personal loan", "Credit card offer", "Investment opportunity", "Limited time insurance"... scrolling slowly. (Illustrative.)
4. **Problem teaser**: three big statements that reveal on scroll ("It rings daily." / "You never signed up." / "Nobody told you where it came from.") with a phone mock that vibrates.
5. **How it works (pinned)**: 4 steps pin the viewport; a phone mock on the right changes screen per step: *Verify* (OTP boxes) -> *Scan* (list of listing cards with a scan beam sweeping, matches highlight in alert colour) -> *Authorise* (checkboxes tick) -> *Track* (dashboard counters 04 / 03 / 02 animating). Left text swaps with `SplitText`.
6. **Feature bento grid**: consent-first, masked results, one dashboard, honest statuses, encrypted storage, admin-reviewed sources. Cards have spotlight hover.
7. **Live dashboard preview**: counters count up when visible (labelled "demo data").
8. **What we cannot do (honest limits)**: 4 short cards: cannot delete data held by others; cannot stop every spam call; scans only supported sources; removal depends on each organisation.
9. **Skill showcase / "Built with"**: animated architecture diagram (client -> API -> MySQL / mock sources / breach API / mail) drawn with SVG path animation as you scroll. Tech chips: React, Vite, Tailwind, Node, Express, MySQL, JWT, Three.js, GSAP.
10. **FAQ** accordion, **final CTA** with big glow, **footer** with disclaimer: "Academic mini project. Not a commercial service."

## 7. Other public pages (each has one signature visual)
- **Problem**: scroll-driven "spread" animation: one phone node, then websites appear until 17 nodes connect (echoes the "17 websites" slide). Sections: how data spreads (breaches, public listings, shared lead lists - keep wording general and careful), what it feels like, why removal is hard (many sites, no single window).
- **Solution**: the three-part flow as a horizontal timeline: Discover, Consent, Request & Track, with the dashboard card.
- **How it works**: expanded version of the pinned steps + simple sequence diagram + FAQ.
- **Privacy**: plain-English data handling table (what we store, how, why), consent text, deletion option, limits. This page doubles as viva material.
- **About**: project goal, team placeholders `[TEAM NAMES]`, architecture diagram, ER mini-diagram, stack, future scope.

## 8. App UI (dashboard side)
Same tokens, calmer motion. Sidebar + top bar. Dashboard: 4 stat cards (Tracked, Removed, Pending, Not removable) with progress bar split (as in the concept slide), recent requests list, "Run new scan" button. Results page: cards with masked value, source, `removable` badge, checkbox, sticky "Authorise removal (n)" bar. Empty states with small illustrations; toasts for actions.

## 9. 3D and animation specification
| Item | Spec |
|---|---|
| Stack | three, @react-three/fiber, @react-three/drei; postprocessing Bloom optional |
| NetworkOrb | one `InstancedMesh` for nodes (<=300 desktop, <=120 mobile), `LineSegments` for links, slow rotation, mouse parallax (damped), colour = signal/cyan, central node emissive |
| Scroll link | GSAP ScrollTrigger sets a `progress` uniform (0..1): nodes drift outward and links fade as progress rises ("removal") |
| Lighting | one rim light + ambient; no heavy shadows |
| Renderer | `dpr=[1,1.75]`, `frameloop="demand"` when off-screen, antialias on desktop only |
| Fallback | `useIsLowPower` (device memory/cores, `prefers-reduced-motion`, small screens) -> static SVG network with CSS pulse |
| Smooth scroll | Lenis, disabled for reduced motion |
| Text | SplitType or manual span split; stagger 40ms |
| Cursor | optional custom cursor (desktop only) with hover scale on links |

## 10. Libraries and install notes
```
cd client
npm i react-router-dom axios motion gsap lenis three @react-three/fiber @react-three/drei lucide-react
npm i -D tailwindcss @tailwindcss/vite
```
Check `@react-three/fiber` version against React version (v8 for React 18, v9 for React 19). Optional: `@react-three/postprocessing`, `split-type`, `@fontsource-variable/inter`, `@fontsource/sora`, `@fontsource/jetbrains-mono`.

## 11. IDE extensions to install (Antigravity is VS Code-based; availability on its extension registry may differ, search by name)
ESLint | Prettier | Tailwind CSS IntelliSense | ES7+ React snippets | Error Lens | a MySQL client extension | REST/Thunder-style API client | GitLens | Path Intellisense | glTF/3D viewer (only if you add models) | Color Highlight.
Antigravity-side: our `.agents/rules` and `.agents/skills` are already included. Use its browser/preview tooling (if available in your version) so the agent can look at the page at 1440, 768 and 390 px.

## 12. Inspiration sources (ideas only; never copy layouts, assets, code or text)
Awwwards, Godly, Siteinspire, Land-book, Lapa Ninja, Dribbble, Mobbin (app patterns). Search terms: "dark SaaS landing 3D hero", "scroll storytelling", "bento grid features", "privacy product website". The agent may browse these to collect **patterns** and must list which patterns were used in the phase report.

## 13. Accessibility and performance checklist
- Contrast >= 4.5:1; focus ring visible; keyboard reachable; `aria-label` on icon buttons.
- `prefers-reduced-motion`: no parallax, no pin scrubbing, static hero.
- Images `loading="lazy"`; fonts `display=swap`; 3D chunk lazy-loaded with `React.lazy`.
- Lighthouse (Chrome DevTools) target on `/`: Performance >= 80, Accessibility >= 90 on a normal laptop. Report real scores.
