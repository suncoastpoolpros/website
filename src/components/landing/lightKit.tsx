/**
 * The light page system shared by Contact and How It Works (the look of the
 * Treasure Island and Seminole pages): one source for the shell (the shared
 * light header, footer and phone bottom bar, inside the city pages' quote
 * popup), the light gray canvas with its soft top glow, the blue gradient text,
 * the pill, the icon tile colours and the navy panel.
 *
 * Bands (the site-wide standard, src/lib/designTokens.ts): the canvas is the
 * standard's light gray (bg-surface-alt, #f7f9fc), so the hero and any section
 * without a background of its own sit on it; the sections between set white
 * or bg-surface-alt themselves, so no two neighbours share a background.
 *
 * Breakpoints these pages use: a phone is 640px and below, a tablet 641 to
 * 900px, desktop 901px up. Tailwind's max-[N] means "narrower than N", so a
 * phone is max-[641px] and a tablet min-[641px]:max-[901px].
 */
import React from 'react';
import { LandingHeader } from '@/components/landing/LandingHeader';
import { Footer } from '@/components/Footer';
import { StickyMobileCta } from '@/components/StickyMobileCta';
import { LandingQuoteSheetProvider, useLandingQuoteSheet } from '@/components/landing/LandingQuoteSheet';

/** The Treasure Island H1's blue gradient text. */
export const gradientText =
  'bg-[linear-gradient(90deg,#2676b6,#3f95cc)] box-decoration-clone bg-clip-text text-transparent';

export const lightFocus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sc-blue';

/** Navy with a soft blue glow in the top right corner: the price card, the closing card. */
export const navyPanel =
  'bg-[radial-gradient(280px_200px_at_100%_0%,rgba(63,149,204,0.32),transparent_70%),linear-gradient(135deg,#243a55,#1c3350)] text-white';

/** An icon tile's colours: pale blue behind a mid-blue icon. */
export const iconTileTone = 'bg-[#eaf3fb] text-[#2676b6]';

/** The hero's white pill, optionally with the green "we're here" dot. */
export const LightPill = ({ dot = false, children }: { dot?: boolean; children: React.ReactNode }) => (
  <p
    className={`inline-flex items-center gap-2 rounded-full bg-white py-1.5 pr-3.5 text-[13px] font-medium text-sc-navy/80 ring-1 ring-sc-navy/10 ${
      dot ? 'pl-3' : 'pl-3.5'
    }`}
  >
    {dot && <span aria-hidden="true" className="h-[7px] w-[7px] rounded-full bg-[#22c55e]" />}
    {children}
  </p>
);

// The phone bar's Quote opens the same popup (it needs the provider above it).
const PopupStickyCta = () => <StickyMobileCta quote={useLandingQuoteSheet()} />;

/**
 * The page frame. overflow-x-clip, not -hidden: hidden makes the wrapper a
 * scroll container, and the sticky header would stop sticking.
 */
export const LightShell = ({ children }: { children: React.ReactNode }) => (
  <LandingQuoteSheetProvider>
    <div className="landing-canvas force-static-motion relative min-h-screen overflow-x-clip bg-surface-alt font-sans text-sc-navy antialiased">
      <LandingHeader />
      <main className="bg-[radial-gradient(900px_420px_at_50%_-80px,#e3f0fa_0%,transparent_70%)] bg-no-repeat">
        {children}
      </main>
      <Footer />
      <PopupStickyCta />
    </div>
  </LandingQuoteSheetProvider>
);
