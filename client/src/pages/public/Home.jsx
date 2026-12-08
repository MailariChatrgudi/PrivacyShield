// pages/public/Home.jsx
// Full 10-beat storyboard from docs/07-DESIGN.md:
//   1. 3D NetworkOrb Hero (with GSAP scroll retraction + low-power/reduced-motion fallback)
//   2. Marquee strip (illustrative spam-call lines)
//   3. Problem teaser (3 reveal statements + phone mock)
//   4. Pinned How-it-works (4 steps + interactive phone preview)
//   5. Feature Bento grid (SpotlightCards)
//   6. Live dashboard preview (labelled Demo Data)
//   7. Honest limits ("What we cannot do")
//   8. Built-with SVG architecture showcase
//   9. FAQ accordion
//   10. Final CTA

import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ShieldCheck,
  EyeOff,
  LayoutDashboard,
  Scale,
  KeyRound,
  UserCheck,
  Ban,
  PhoneOff,
  Radar,
  Building2,
  Check,
  ArrowRight,
  Lock,
} from 'lucide-react';
import HeroScene from '../../components/three/HeroScene.jsx';
import { Reveal, SplitText, Marquee } from '../../components/motion/MotionPrimitives.jsx';
import SpotlightCard from '../../components/ui/SpotlightCard.jsx';
import MagneticButton from '../../components/ui/MagneticButton.jsx';
import Stat from '../../components/ui/Stat.jsx';
import FaqAccordion from '../../components/ui/FaqAccordion.jsx';

gsap.registerPlugin(ScrollTrigger);

const SPAM_LINES = [
  'Pre-approved personal loan',
  'Credit card offer',
  'Investment opportunity',
  'Limited time insurance',
  'Instant KYC update alert',
  'Zero-fee demat account',
];

const STEPS = [
  {
    num: '01',
    title: 'Verify',
    desc: 'Prove ownership of your phone number via simulated 6-digit OTP and record explicit privacy consent first.',
    screenTitle: 'OTP Verification',
    screenSub: '+91 XXXXX XX001',
  },
  {
    num: '02',
    title: 'Scan',
    desc: 'Your email checks XposedOrNot (cached in MySQL) while your phone scans our controlled mock listing sites in parallel.',
    screenTitle: 'Parallel Scan',
    screenSub: '9 mock directories · 144ms',
  },
  {
    num: '03',
    title: 'Authorise',
    desc: 'Review masked findings, tick the sources you choose, and confirm before a single erasure email goes out.',
    screenTitle: 'Select & Authorise',
    screenSub: '5 removable · 1 no contact',
  },
  {
    num: '04',
    title: 'Track',
    desc: 'Every request gets a Ref ER-{id} email and is tracked honestly as Pending, Removed, or Not removable.',
    screenTitle: 'Live Statuses',
    screenSub: '04 Removed · 03 Pending · 02 Locked',
  },
];

const BENTO_FEATURES = [
  {
    icon: ShieldCheck,
    title: 'Consent-first gate',
    desc: 'Every scan and removal endpoint checks server-side database consent (`requireConsent`) before running.',
  },
  {
    icon: EyeOff,
    title: 'Masked everywhere',
    desc: 'Raw phone numbers and emails never appear in API responses, logs, or UI cards (`+91 XXXXX XX001`).',
  },
  {
    icon: LayoutDashboard,
    title: 'One calm dashboard',
    desc: 'Tracked, Removed, Pending, and Not removable totals aggregated directly in MySQL per user.',
  },
  {
    icon: Scale,
    title: 'Honest statuses',
    desc: 'Sources without a published contact email are clearly marked Not removable instead of making false promises.',
  },
  {
    icon: KeyRound,
    title: 'Encrypted + hashed storage',
    desc: 'HMAC-SHA256 with secret pepper for uniqueness checks; AES-256-GCM ciphertext unlocked only in memory when needed.',
  },
  {
    icon: UserCheck,
    title: 'Admin-reviewed sources',
    desc: 'Admins update source contact emails, toggle inactive directories, and update request statuses when replies arrive.',
  },
];

const HONEST_LIMITS = [
  {
    icon: Ban,
    title: 'Cannot delete third-party data',
    desc: 'ExposureGuard sends and tracks erasure requests — only the organisation holding your data can erase it.',
  },
  {
    icon: PhoneOff,
    title: 'Cannot stop every spam call',
    desc: 'Removing a public directory listing reduces exposure over time, but never guarantees zero spam calls.',
  },
  {
    icon: Radar,
    title: 'Scans supported sources only',
    desc: 'Email checks use XposedOrNot; phone scans run safely on controlled mock sites (real-site scraping is out of scope).',
  },
  {
    icon: Building2,
    title: 'Depends on each reply',
    desc: 'Pending requests move to Removed only after the recipient organisation responds and an admin verifies it.',
  },
];

const FAQS = [
  {
    q: 'Does ExposureGuard actually delete my data from external websites?',
    a: 'No. No external app can legally or technically delete data inside another company’s database. ExposureGuard discovers exposure on supported sources, sends a formal Ref ER-{id} erasure-request email after your consent, and tracks the status.',
  },
  {
    q: 'Are real Indian websites scraped during the phone scan?',
    a: 'No. For legal, ethical, and reliability reasons in this academic mini project, phone scanning runs against our own controlled mock-sources Express app (:5001) returning real HTML parsed with Cheerio.',
  },
  {
    q: 'How is my phone number or email protected in the database?',
    a: 'Every identifier is normalised, hashed with HMAC-SHA256 + a server pepper for deduplication, encrypted with AES-256-GCM (random IV + auth tag), and masked (+91 XXXXX XX001) everywhere in API responses and UI.',
  },
  {
    q: 'Why are some findings marked "Not removable"?',
    a: 'If a listing archive or breach organisation has no published removal/grievance contact email, the system honestly marks it Not removable instead of pretending an email was sent.',
  },
];

const TECH_CHIPS = ['React 18', 'Vite', 'Tailwind v4', 'Node.js', 'Express', 'MySQL 8', 'JWT', 'Three.js', 'GSAP'];

export default function Home() {
  const heroRef = useRef(null);
  const scrollProgressRef = useRef(0);
  const pinSectionRef = useRef(null);
  const archPathRef = useRef(null);

  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    document.title = 'ExposureGuard – Find Exposure, Request Removal';
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return undefined;

    const ctx = gsap.context(() => {
      // 1. Hero 3D scroll retraction progress (0 -> 1)
      if (heroRef.current) {
        ScrollTrigger.create({
          trigger: heroRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
          onUpdate: (self) => {
            scrollProgressRef.current = self.progress;
          },
        });
      }

      // 2. Pinned How-it-works on desktop (>= 1024px)
      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px)', () => {
        if (!pinSectionRef.current) return;
        ScrollTrigger.create({
          trigger: pinSectionRef.current,
          start: 'top 12%',
          end: '+=1600',
          pin: true,
          scrub: 0.4,
          onUpdate: (self) => {
            const idx = Math.min(STEPS.length - 1, Math.floor(self.progress * STEPS.length));
            setActiveStep(idx);
          },
        });
      });

      // 3. Architecture SVG path draw-on-scroll
      if (archPathRef.current) {
        const paths = archPathRef.current.querySelectorAll('.arch-line');
        paths.forEach((p) => {
          const len = p.getTotalLength ? p.getTotalLength() : 200;
          gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
          gsap.to(p, {
            strokeDashoffset: 0,
            duration: 1.1,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: archPathRef.current,
              start: 'top 78%',
              once: true,
            },
          });
        });
      }
    });

    return () => ctx.revert();
  }, []);

  const currentStep = STEPS[activeStep];

  return (
    <div>
      {/* ── 1. Hero (3D NetworkOrb + film grain + glow) ────────────────────── */}
      <section
        ref={heroRef}
        className="relative min-h-[90vh] flex flex-col items-center justify-center text-center px-6 py-24 overflow-hidden gradient-hero-glow"
      >
        <div className="hero-film-grain absolute inset-0" aria-hidden="true" />
        <HeroScene scrollProgressRef={scrollProgressRef} />

        <div className="relative z-10 max-w-4xl mx-auto px-4 py-8 rounded-3xl bg-[radial-gradient(ellipse_at_center,rgba(7,8,12,0.72)_0%,rgba(7,8,12,0.38)_65%,transparent_100%)]">
          <p
            className="text-xs uppercase mb-6"
            style={{ fontFamily: 'var(--font-mono)', letterSpacing: '0.14em', color: 'var(--color-signal)' }}
          >
            Data Removal · Concept · India
          </p>

          <SplitText
            as="h1"
            immediate
            text="Your number belongs to you."
            className="font-bold mb-6"
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(2.6rem, 7vw, 6.2rem)',
              letterSpacing: '-0.02em',
              lineHeight: 1.04,
              color: 'var(--color-text)',
            }}
          />

          <p className="max-w-xl mx-auto text-base sm:text-lg mb-10" style={{ color: 'var(--color-muted)' }}>
            Find where your phone number and email are exposed. Ask for removal. Track every request.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link to="/app/register">
              <MagneticButton
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full text-sm font-semibold"
                style={{ background: 'var(--color-signal)', color: '#07080C' }}
              >
                Start scan <ArrowRight size={16} />
              </MagneticButton>
            </Link>

            <Link
              to="/how-it-works"
              className="px-7 py-3.5 rounded-full text-sm font-medium border transition-colors hover:border-white/30"
              style={{ borderColor: 'var(--color-line)', color: 'var(--color-text)', background: 'rgba(13 16 23 / 0.7)' }}
            >
              See how it works
            </Link>
          </div>
        </div>
      </section>

      {/* ── 2. Spam-call Marquee strip ─────────────────────────────────────── */}
      <section className="border-y py-6" style={{ borderColor: 'var(--color-line)', background: 'var(--color-bg-raised)' }}>
        <p
          className="text-center text-[11px] uppercase mb-2"
          style={{ fontFamily: 'var(--font-mono)', letterSpacing: '0.1em', color: 'var(--color-muted)' }}
        >
          Illustrative spam messages people receive daily
        </p>
        <Marquee items={SPAM_LINES} label="Illustrative spam call topics" />
      </section>

      {/* ── 3. Problem Teaser ──────────────────────────────────────────────── */}
      <section className="max-w-[1200px] mx-auto px-6" style={{ paddingBlock: 'clamp(72px, 10vw, 130px)' }}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <p
              className="text-xs uppercase"
              style={{ fontFamily: 'var(--font-mono)', letterSpacing: '0.1em', color: 'var(--color-alert)' }}
            >
              The everyday reality
            </p>
            {['It rings daily.', 'You never signed up.', 'Nobody told you where it came from.'].map((line, i) => (
              <Reveal key={line} delay={i * 0.08}>
                <p
                  className="text-3xl sm:text-5xl font-bold"
                  style={{ fontFamily: 'var(--font-display)', letterSpacing: '-0.02em', color: 'var(--color-text)' }}
                >
                  {line}
                </p>
              </Reveal>
            ))}
            <Reveal delay={0.25}>
              <Link
                to="/problem"
                className="inline-flex items-center gap-2 text-sm underline pt-2"
                style={{ color: 'var(--color-signal-2)' }}
              >
                See how one number spreads across sites <ArrowRight size={14} />
              </Link>
            </Reveal>
          </div>

          <div className="lg:col-span-5 flex justify-center">
            <Reveal>
              <div
                className="w-64 rounded-[32px] border p-5 space-y-3"
                style={{ background: 'var(--color-bg-raised)', borderColor: 'var(--color-line)' }}
              >
                <div className="w-12 h-1.5 rounded-full mx-auto mb-4" style={{ background: 'var(--color-line)' }} />
                <div
                  className="p-3 rounded-xl border text-xs"
                  style={{ borderColor: 'rgba(255 107 107 / 0.35)', background: 'rgba(255 107 107 / 0.08)' }}
                >
                  <p className="font-semibold" style={{ color: 'var(--color-alert)' }}>Incoming Spam · +91 XXXXX XX412</p>
                  <p className="mt-1" style={{ color: 'var(--color-muted)' }}>&ldquo;Pre-approved personal loan offer...&rdquo;</p>
                </div>
                <div
                  className="p-3 rounded-xl border text-xs"
                  style={{ borderColor: 'var(--color-line)', background: 'var(--color-bg)' }}
                >
                  <p className="font-semibold" style={{ color: 'var(--color-warn)' }}>SMS · Unknown Sender</p>
                  <p className="mt-1" style={{ color: 'var(--color-muted)' }}>&ldquo;Limited time credit limit increase...&rdquo;</p>
                </div>
                <p className="text-[11px] text-center pt-1" style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-muted)' }}>
                  ILLUSTRATION
                </p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── 4. Pinned How It Works (4 steps + changing phone screen) ───────── */}
      <section
        ref={pinSectionRef}
        className="border-y"
        style={{ borderColor: 'var(--color-line)', background: 'var(--color-bg-raised)' }}
      >
        <div className="max-w-[1200px] mx-auto px-6 py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-4">
            <p
              className="text-xs uppercase"
              style={{ fontFamily: 'var(--font-mono)', letterSpacing: '0.1em', color: 'var(--color-signal)' }}
            >
              How ExposureGuard works
            </p>
            <h2
              className="text-3xl sm:text-4xl font-bold mb-6"
              style={{ fontFamily: 'var(--font-display)', color: 'var(--color-text)' }}
            >
              Four transparent steps
            </h2>

            <div className="space-y-3">
              {STEPS.map((step, idx) => {
                const isActive = idx === activeStep;
                return (
                  <button
                    key={step.num}
                    type="button"
                    onClick={() => setActiveStep(idx)}
                    className="w-full text-left p-4 rounded-2xl border transition-colors cursor-pointer"
                    style={{
                      background: isActive ? 'var(--color-bg)' : 'transparent',
                      borderColor: isActive ? 'var(--color-signal)' : 'var(--color-line)',
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="text-xs font-bold"
                        style={{
                          fontFamily: 'var(--font-mono)',
                          color: isActive ? 'var(--color-signal)' : 'var(--color-muted)',
                        }}
                      >
                        {step.num}
                      </span>
                      <span className="font-semibold text-base" style={{ color: 'var(--color-text)' }}>
                        {step.title}
                      </span>
                    </div>
                    <p className="text-sm mt-1.5" style={{ color: 'var(--color-muted)' }}>
                      {step.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-6 flex justify-center">
            <div
              className="w-full max-w-sm rounded-[32px] border p-6"
              style={{ background: 'var(--color-bg)', borderColor: 'var(--color-line)' }}
            >
              <div className="flex items-center justify-between mb-5">
                <span
                  className="text-xs uppercase"
                  style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-signal)' }}
                >
                  Step {currentStep.num} · {currentStep.screenTitle}
                </span>
                <span className="text-xs" style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-muted)' }}>
                  {currentStep.screenSub}
                </span>
              </div>

              {activeStep === 0 && (
                <div className="space-y-4 py-4">
                  <p className="text-xs" style={{ color: 'var(--color-muted)' }}>Enter simulated 6-digit OTP</p>
                  <div className="grid grid-cols-6 gap-2">
                    {['4', '8', '2', '9', '1', '6'].map((d, i) => (
                      <div
                        key={i}
                        className="h-11 rounded-xl border flex items-center justify-center font-bold"
                        style={{ borderColor: 'var(--color-signal)', fontFamily: 'var(--font-mono)', color: 'var(--color-text)' }}
                      >
                        {d}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeStep === 1 && (
                <div className="space-y-2.5 py-2">
                  {[
                    { name: 'CityDirectory (mock)', hit: true },
                    { name: 'LoanLeadsHub (mock)', hit: true },
                    { name: 'AlumniBook (mock)', hit: false },
                  ].map((s) => (
                    <div
                      key={s.name}
                      className="p-3 rounded-xl border flex items-center justify-between text-xs"
                      style={{
                        borderColor: s.hit ? 'var(--color-alert)' : 'var(--color-line)',
                        background: s.hit ? 'rgba(255 107 107 / 0.08)' : 'var(--color-bg-raised)',
                      }}
                    >
                      <span style={{ color: 'var(--color-text)' }}>{s.name}</span>
                      <span style={{ color: s.hit ? 'var(--color-alert)' : 'var(--color-muted)', fontFamily: 'var(--font-mono)' }}>
                        {s.hit ? 'FOUND' : 'CLEAR'}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {activeStep === 2 && (
                <div className="space-y-2.5 py-2">
                  {['CityDirectory', 'JobBoardIndia', 'ContactPagesPlus (no email)'].map((name, i) => (
                    <div
                      key={name}
                      className="p-3 rounded-xl border flex items-center justify-between text-xs"
                      style={{ borderColor: 'var(--color-line)', background: 'var(--color-bg-raised)' }}
                    >
                      <span style={{ color: 'var(--color-text)' }}>{name}</span>
                      {i < 2 ? (
                        <Check size={15} color="var(--color-signal)" />
                      ) : (
                        <Lock size={14} color="var(--color-muted)" />
                      )}
                    </div>
                  ))}
                </div>
              )}

              {activeStep === 3 && (
                <div className="grid grid-cols-3 gap-2.5 py-4 text-center">
                  <div className="p-3 rounded-xl border" style={{ borderColor: 'var(--color-line)', background: 'var(--color-bg-raised)' }}>
                    <p className="text-2xl font-bold" style={{ color: 'var(--color-ok)', fontFamily: 'var(--font-display)' }}>04</p>
                    <p className="text-[11px]" style={{ color: 'var(--color-muted)' }}>Removed</p>
                  </div>
                  <div className="p-3 rounded-xl border" style={{ borderColor: 'var(--color-line)', background: 'var(--color-bg-raised)' }}>
                    <p className="text-2xl font-bold" style={{ color: 'var(--color-warn)', fontFamily: 'var(--font-display)' }}>03</p>
                    <p className="text-[11px]" style={{ color: 'var(--color-muted)' }}>Pending</p>
                  </div>
                  <div className="p-3 rounded-xl border" style={{ borderColor: 'var(--color-line)', background: 'var(--color-bg-raised)' }}>
                    <p className="text-2xl font-bold" style={{ color: 'var(--color-muted)', fontFamily: 'var(--font-display)' }}>02</p>
                    <p className="text-[11px]" style={{ color: 'var(--color-muted)' }}>Locked</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ── 5. Feature Bento Grid ──────────────────────────────────────────── */}
      <section className="max-w-[1200px] mx-auto px-6" style={{ paddingBlock: 'clamp(72px, 10vw, 130px)' }}>
        <Reveal>
          <p className="text-xs uppercase mb-2" style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-signal)' }}>
            Privacy by design
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold mb-10" style={{ fontFamily: 'var(--font-display)', color: 'var(--color-text)' }}>
            Built for clarity and safety
          </h2>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {BENTO_FEATURES.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <Reveal key={feat.title} delay={idx * 0.04}>
                <SpotlightCard className="h-full">
                  <Icon size={20} color="var(--color-signal)" className="mb-4" aria-hidden="true" />
                  <h3 className="text-lg font-semibold mb-2" style={{ color: 'var(--color-text)' }}>
                    {feat.title}
                  </h3>
                  <p className="text-sm" style={{ color: 'var(--color-muted)' }}>
                    {feat.desc}
                  </p>
                </SpotlightCard>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* ── 6. Live Dashboard Preview (Demo data) ──────────────────────────── */}
      <section
        className="border-y py-16 px-6"
        style={{ borderColor: 'var(--color-line)', background: 'var(--color-bg-raised)' }}
      >
        <div className="max-w-[1200px] mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs uppercase mb-2" style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-signal-2)' }}>
                Dashboard preview · Demo data (illustration)
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold" style={{ fontFamily: 'var(--font-display)', color: 'var(--color-text)' }}>
                Every request accounted for
              </h2>
            </div>
            <Link to="/app/register" className="text-sm underline" style={{ color: 'var(--color-signal)' }}>
              Try with your own demo scan →
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Stat label="Tracked" value={9} color="var(--color-text)" padTwo />
            <Stat label="Removed" value={4} color="var(--color-ok)" padTwo />
            <Stat label="Pending" value={3} color="var(--color-warn)" padTwo />
            <Stat label="Not removable" value={2} color="var(--color-muted)" padTwo />
          </div>
        </div>
      </section>

      {/* ── 7. What We Cannot Do (Honest Limits) ───────────────────────────── */}
      <section className="max-w-[1200px] mx-auto px-6" style={{ paddingBlock: 'clamp(72px, 10vw, 130px)' }}>
        <Reveal>
          <p className="text-xs uppercase mb-2" style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-warn)' }}>
            Honest boundaries
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold mb-10" style={{ fontFamily: 'var(--font-display)', color: 'var(--color-text)' }}>
            What we cannot do
          </h2>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {HONEST_LIMITS.map((item) => {
            const Icon = item.icon;
            return (
              <SpotlightCard key={item.title} accent="rgba(255, 200, 87, 0.1)">
                <div className="flex items-start gap-3.5">
                  <Icon size={20} color="var(--color-warn)" className="mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <h3 className="text-base font-semibold mb-1" style={{ color: 'var(--color-text)' }}>
                      {item.title}
                    </h3>
                    <p className="text-sm" style={{ color: 'var(--color-muted)' }}>
                      {item.desc}
                    </p>
                  </div>
                </div>
              </SpotlightCard>
            );
          })}
        </div>
      </section>

      {/* ── 8. Built With / Architecture Showcase ──────────────────────────── */}
      <section
        className="border-y py-16 px-6"
        style={{ borderColor: 'var(--color-line)', background: 'var(--color-bg-raised)' }}
      >
        <div className="max-w-[1200px] mx-auto">
          <p className="text-xs uppercase mb-2" style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-signal)' }}>
            Architecture showcase
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold mb-8" style={{ fontFamily: 'var(--font-display)', color: 'var(--color-text)' }}>
            Three decoupled services, one layered API
          </h2>

          <div
            ref={archPathRef}
            className="p-6 rounded-2xl border mb-6 overflow-x-auto"
            style={{ background: 'var(--color-bg)', borderColor: 'var(--color-line)' }}
          >
            <svg viewBox="0 0 840 200" className="w-full min-w-[600px] h-auto" role="img" aria-label="ExposureGuard 3-tier system architecture">
              {/* Connecting lines animated by GSAP */}
              <path className="arch-line" d="M 190 100 L 310 100" stroke="#7CF5C8" strokeWidth="2" fill="none" />
              <path className="arch-line" d="M 490 100 L 610 42" stroke="#5CC8FF" strokeWidth="2" fill="none" />
              <path className="arch-line" d="M 490 100 L 610 100" stroke="#7CF5C8" strokeWidth="2" fill="none" />
              <path className="arch-line" d="M 490 100 L 610 158" stroke="#FFC857" strokeWidth="2" fill="none" />

              {/* Client node */}
              <rect x="20" y="68" width="170" height="64" rx="12" fill="#0D1017" stroke="rgba(255,255,255,0.16)" />
              <text x="105" y="96" textAnchor="middle" fill="#E9EDF5" fontSize="13" fontWeight="600">React SPA</text>
              <text x="105" y="114" textAnchor="middle" fill="#8B94A7" fontSize="11">:5173 · Vite</text>

              {/* Server node */}
              <rect x="310" y="62" width="180" height="76" rx="12" fill="#0D1017" stroke="#7CF5C8" strokeWidth="1.5" />
              <text x="400" y="94" textAnchor="middle" fill="#E9EDF5" fontSize="13" fontWeight="600">Express API</text>
              <text x="400" y="113" textAnchor="middle" fill="#7CF5C8" fontSize="11">:5000 · JWT + Crypto</text>

              {/* MySQL */}
              <rect x="610" y="16" width="210" height="48" rx="10" fill="#0D1017" stroke="rgba(255,255,255,0.16)" />
              <text x="715" y="45" textAnchor="middle" fill="#E9EDF5" fontSize="12">MySQL 8 (:3306) · Raw SQL</text>

              {/* Mock sources */}
              <rect x="610" y="76" width="210" height="48" rx="10" fill="#0D1017" stroke="rgba(255,255,255,0.16)" />
              <text x="715" y="105" textAnchor="middle" fill="#E9EDF5" fontSize="12">Mock-Sources (:5001) + Cheerio</text>

              {/* External API & Mail */}
              <rect x="610" y="136" width="210" height="48" rx="10" fill="#0D1017" stroke="rgba(255,255,255,0.16)" />
              <text x="715" y="165" textAnchor="middle" fill="#E9EDF5" fontSize="12">XposedOrNot + Ethereal SMTP</text>
            </svg>
          </div>

          <div className="flex flex-wrap gap-2">
            {TECH_CHIPS.map((chip) => (
              <span
                key={chip}
                className="text-xs px-3 py-1.5 rounded-full border"
                style={{ fontFamily: 'var(--font-mono)', borderColor: 'var(--color-line)', color: 'var(--color-muted)' }}
              >
                {chip}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ── 9. FAQ + Final CTA ─────────────────────────────────────────────── */}
      <section className="max-w-[900px] mx-auto px-6" style={{ paddingBlock: 'clamp(72px, 10vw, 130px)' }}>
        <h2
          className="text-3xl font-bold mb-8 text-center"
          style={{ fontFamily: 'var(--font-display)', color: 'var(--color-text)' }}
        >
          Frequently asked questions
        </h2>
        <FaqAccordion items={FAQS} />

        <div
          className="mt-20 p-10 rounded-[28px] border text-center relative overflow-hidden gradient-hero-glow"
          style={{ borderColor: 'var(--color-line)', background: 'var(--color-bg-raised)' }}
        >
          <h2
            className="text-3xl sm:text-4xl font-bold mb-4"
            style={{ fontFamily: 'var(--font-display)', color: 'var(--color-text)' }}
          >
            Ready to scan safely?
          </h2>
          <p className="text-sm max-w-md mx-auto mb-8" style={{ color: 'var(--color-muted)' }}>
            Create an account, review our consent statement, and test with fictional demo numbers in under two minutes.
          </p>
          <Link to="/app/register">
            <MagneticButton
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full text-sm font-semibold"
              style={{ background: 'var(--color-signal)', color: '#07080C' }}
            >
              Start free scan <ArrowRight size={16} />
            </MagneticButton>
          </Link>
        </div>
      </section>
    </div>
  );
}
