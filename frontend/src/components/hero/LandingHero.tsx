import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import Aurora from '../reactbits/Aurora';

const NAV_LINKS = [
  { label: 'Home', href: '#hero' },
  { label: 'Capabilities', href: '#capabilities' },
  { label: 'Access', href: '#access' },
] as const;

const TRUSTED_PARTNERS = ['Citizens', 'Journalists', 'Reviewers', 'Government', 'NLP Review'] as const;

export const ORB_VIDEO_SRC = 'https://future.co/images/homepage/glassy-orb/orb-purple.webm';

export default function LandingHero() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <section id="hero" className="hero-surface relative min-h-screen overflow-hidden bg-white text-[#101010]">
      <div className="pointer-events-none absolute inset-0 z-0 opacity-40">
        <Aurora
          colorStops={['#3B82F6', '#60A5FA', '#F97316']}
          amplitude={1.2}
          blend={0.6}
          speed={1.0}
        />
      </div>

      <div className="relative z-10 mx-auto flex max-w-[1600px] flex-col px-5 sm:px-8 lg:px-10">
        <div className="flex justify-center pt-6">
          <nav className="liquid-glass-nav sticky top-[30px] z-50 flex w-full max-w-4xl flex-col rounded-[16px] px-4 py-3 sm:w-fit sm:max-w-none sm:px-5">
            <div className="flex w-full items-center justify-between gap-4 sm:gap-8">
              <a href="#hero" className="flex items-center gap-3">
                <span className="liquid-glass-nav-button flex size-10 items-center justify-center rounded-2xl font-mono text-xs font-medium">
                  MR
                </span>
                <span className="hidden sm:block">
                  <span className="font-brand block text-lg font-bold tracking-tight">Misinformation Reviewer</span>
                  <span className="font-sans text-[11px] uppercase tracking-[0.24em] text-[#101010]/55">
                    Telangana &amp; Andhra Pradesh
                  </span>
                </span>
              </a>

              <div className="hidden items-center gap-6 md:flex">
                {NAV_LINKS.map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    className="font-sans text-sm font-medium text-[#101010]/70 transition-colors hover:text-[#101010]"
                  >
                    {link.label}
                  </a>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="liquid-glass-nav-button inline-flex size-10 items-center justify-center rounded-[16px] text-[#101010] md:hidden"
                  aria-expanded={mobileNavOpen}
                  aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
                  onClick={() => setMobileNavOpen((value) => !value)}
                >
                  {mobileNavOpen ? <X className="size-5" /> : <Menu className="size-5" />}
                </button>

                <Link
                  to="/auth"
                  className="liquid-glass-nav-button inline-flex items-center gap-2 rounded-[16px] px-4 py-2 font-sans text-sm font-medium text-[#101010]"
                >
                  Sign in
                  <ArrowUpRight className="size-4" aria-hidden />
                </Link>
              </div>
            </div>

            {mobileNavOpen ? (
              <div className="mt-3 grid gap-2 border-t border-black/10 pt-3 md:hidden">
                {NAV_LINKS.map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    className="rounded-[12px] px-4 py-3 font-sans text-sm font-medium text-[#101010]/70 transition-colors hover:bg-black/5 hover:text-[#101010]"
                    onClick={() => setMobileNavOpen(false)}
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            ) : null}
          </nav>
        </div>

        <div className="grid items-center gap-12 py-12 lg:grid-cols-2 lg:gap-8 lg:py-16">
          <div className="max-w-xl">
            <div className="inline-flex items-center rounded-full border border-black/10 bg-white/70 px-4 py-2 font-sans text-sm font-medium tracking-[-0.01em] text-[#101010]/80 backdrop-blur-sm">
              Independent review platform
            </div>

            <h1 className="font-brand mt-8 text-5xl font-bold leading-[1.05] tracking-[-2px] text-[#101010] sm:text-6xl lg:text-[75px]">
              Verify the signal before it spreads.
            </h1>

            <p className="mt-6 font-sans text-lg leading-relaxed tracking-[-1px] text-[#101010]/70">
              A civic intelligence workspace for reporting suspicious accounts, classifying harmful narratives, and
              publishing transparent review outcomes across Telangana and Andhra Pradesh.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/auth"
                className="hero-primary-cta inline-flex items-center gap-3 rounded-[16px] px-6 py-4 font-sans text-base font-medium text-white transition-transform duration-300 hover:scale-[1.02]"
              >
                Enter workspace
                <span className="flex size-9 items-center justify-center rounded-full bg-white text-[#F97316]">
                  <ArrowUpRight className="size-4" aria-hidden />
                </span>
              </Link>
              <a
                href="#capabilities"
                className="liquid-glass-nav-button inline-flex items-center gap-2 rounded-[16px] px-5 py-4 font-sans text-sm font-medium text-[#101010] transition-transform duration-300 hover:scale-[1.02]"
              >
                Explore capabilities
              </a>
            </div>
          </div>

          <div className="relative flex min-h-[320px] items-center justify-center overflow-visible lg:min-h-[560px]">
            <video autoPlay loop muted playsInline className="hero-orb-video scale-125 mix-blend-screen">
              <source src={ORB_VIDEO_SRC} type="video/webm" />
            </video>
          </div>
        </div>

        <div className="border-t border-black/5 pb-12 pt-10">
          <p className="font-sans text-sm font-medium text-[#101010]/55">
            Trusted by review teams across Telangana &amp; Andhra Pradesh
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-10 sm:gap-16 lg:gap-[100px]">
            {TRUSTED_PARTNERS.map((partner) => (
              <svg
                key={partner}
                viewBox="0 0 180 40"
                aria-label={partner}
                className="h-8 w-auto text-[#101010]/35 grayscale"
              >
                <text x="0" y="28" className="fill-current font-sans text-[20px] font-medium">
                  {partner}
                </text>
              </svg>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

